/**
 * ChatGPT sidebar — host side.
 *
 * The browser bundle cannot read a session on its own: the Client only holds
 * projected view nodes, and the documented way to derive text from a session is
 * the Host's own history reader. So this file does the reading and hands the
 * plugin a plain string, once, on demand.
 *
 * Nothing here persists, caches or logs conversation text. A request reads the
 * session page, folds the two message kinds into [user] / [assistant] blocks,
 * and answers. The result lives in the HTTP response and nowhere else.
 */

const ROUTE = '/plugins/dsh-gpt-sidebar/transcript';
const DEFAULT_TURNS = 5;
const MAX_TURNS = 40;
const MAX_CHARS = 120000;
const TEXT_LIMIT = 8000;

/** @param {unknown} value */
function asRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value : null;
}

/** Read a string field, tolerating absent or non-string values. */
function readString(record, key) {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

/**
 * Flatten one message payload's content into text.
 *
 * Content arrives either as a string or as an array of typed parts; text parts
 * are the only ones that belong in a transcript handed to another assistant.
 */
function contentText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const part of content) {
    const record = asRecord(part);
    if (record === null) continue;
    const type = readString(record, 'type');
    // Reasoning is the model's scratchpad, not its answer; leaving it out keeps
    // the carried transcript to what a reader would call the conversation.
    if (type === 'text' || type === 'input_text' || type === 'output_text') {
      const text = readString(record, 'text');
      if (text !== '') parts.push(text);
    }
  }
  return parts.join('\n');
}

/** Fold one raw wire event into { role, text }, or null when it is not a message. */
function messageOf(event) {
  const record = asRecord(event);
  if (record === null) return null;
  const type = readString(record, 'type');
  if (type !== 'user/message' && type !== 'assistant/message') return null;
  const data = asRecord(record.data);
  if (data === null) return null;
  const source = asRecord(data.source);
  // Harness injects its own turns (working directory, time, skill catalogue,
  // agent instructions). Those are `kind`-tagged; a real reader turn carries
  // `kind: 'user'`, so only the other tags are filtered out.
  if (source !== null) {
    const kind = readString(source, 'kind');
    if (kind !== '' && kind !== 'user') return null;
  }
  // The two kinds do not share a shape: a user turn carries content directly,
  // while an assistant turn nests it under `message`. Reading only the first
  // would silently drop every answer, leaving a transcript of questions.
  const payload = asRecord(data.message) ?? data;
  const text = contentText(payload.content).trim();
  if (text === '') return null;
  return { role: type === 'user/message' ? 'user' : 'assistant', text: text };
}

/**
 * Keep the tail of a transcript. A user block anchors the cut, so the result
 * never opens with an assistant turn answering a question that was trimmed off.
 */
function tailOf(messages, turns) {
  if (messages.length === 0) return [];
  const wanted = [];
  let seen = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    wanted.unshift(message);
    if (message.role === 'user') {
      seen += 1;
      if (seen >= turns) break;
    }
  }
  while (wanted.length > 0 && wanted[0].role !== 'user') wanted.shift();
  return wanted;
}

/** Render the transcript as the prompt the plugin pastes into ChatGPT. */
function render(messages) {
  const lines = [];
  for (const message of messages) {
    const label = message.role === 'user' ? '用户' : '助手';
    const text = message.text.length > TEXT_LIMIT
      ? message.text.slice(0, TEXT_LIMIT) + '\n…（此处截断，原文 ' + message.text.length + ' 字）'
      : message.text;
    lines.push('[' + label + '] ' + text);
  }
  return lines.join('\n\n');
}

/**
 * Read one session's raw event log and answer the folded transcript.
 *
 * `sessionQuery.readSession` is the host service that reads a log without
 * making the session live, so this never disturbs the conversation it copies.
 */
async function readTranscript(scope, sessionId, turns) {
  const result = await scope.sessionQuery.readSession(sessionId);
  const events = Array.isArray(result)
    ? result
    : Array.isArray(result?.events)
      ? result.events
      : Array.isArray(result?.value?.events)
        ? result.value.events
        : null;
  if (events === null) throw new Error('session events unavailable');
  const messages = [];
  for (const event of events) {
    const message = messageOf(event);
    if (message !== null) messages.push(message);
  }
  const kept = tailOf(messages, turns);
  if (kept.length === 0) throw new Error('no messages in this session');
  let text = render(kept);
  if (text.length > MAX_CHARS) {
    // Drop whole leading blocks so the newest exchange always survives intact.
    const blocks = text.split('\n\n');
    while (blocks.length > 1 && blocks.join('\n\n').length > MAX_CHARS) blocks.shift();
    text = blocks.join('\n\n');
  }
  return { text: text, count: kept.length };
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

/** @param {import('cordis').Context} ctx */
export function apply(ctx) {
  // Host-side service names. 'remote' is a Client-side name; the Host reader
  // is 'sessionQuery' (backed by dsh-session-query-sqlite in the shipped
  // composition). Naming a service that does not exist here would leave the
  // callback unrun and the route unregistered.
  ctx.inject(['webServer', 'sessionQuery', 'connection'], (scope) => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: ROUTE,
      handler: async (req, res) => {
        // The same fence the host's own plugin routes use: a loopback Host and
        // an authenticated browser or API peer. `authorizeIndex` is the wrong
        // tool here — it only exchanges the launch token at `GET /` and answers
        // 401 to any sub-route, which would lock out the real page.
        const rejection = scope.connection.requestRejection(req);
        if (rejection !== undefined) {
          res.writeHead(rejection).end();
          return;
        }
        if (req.method !== 'POST') {
          res.writeHead(405, { allow: 'POST' }).end();
          return;
        }
        let body = '';
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 65536) {
            sendJson(res, 413, { error: 'request too large' });
            return;
          }
        }
        let input;
        try {
          input = JSON.parse(body === '' ? '{}' : body);
        } catch {
          sendJson(res, 400, { error: 'invalid JSON' });
          return;
        }
        const record = asRecord(input) ?? {};
        const sessionId = readString(record, 'sessionId');
        if (sessionId === '') {
          sendJson(res, 400, { error: 'sessionId is required' });
          return;
        }
        const rawTurns = record.turns;
        const turns = Number.isSafeInteger(rawTurns) && rawTurns > 0
          ? Math.min(rawTurns, MAX_TURNS)
          : DEFAULT_TURNS;
        try {
          const result = await readTranscript(scope, sessionId, turns);
          sendJson(res, 200, result);
        } catch (error) {
          sendJson(res, 502, { error: error instanceof Error ? error.message : String(error) });
        }
      },
    }), 'chatgpt-sidebar: transcript route');
  });
}
