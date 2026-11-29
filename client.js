/* 更新时间：2026-11-29 02:57:34 */
window.__ModuleLoader__.load({
  id: 'dsh-gpt-sidebar',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ID = 'dsh-gpt-sidebar';
    const KIND = 'gpt-sidebar';
    const HOME = 'https://chatgpt.com/';
    const WORKSPACE = 'dsh-gpt-sidebar:v1';
    const PARTITION = 'persist:dsh-gpt-sidebar-v1';
    const NS = 'gptSidebar';
    const copy = {
      zh: {
        title: 'ChatGPT', open: '打开 ChatGPT 侧边聊天', description: '与 GPT 聊天，保留本机登录状态',
        loading: '正在加载…', failed: '网页加载失败，请重试。', retry: '重试', reload: '刷新', newChat: '新对话',
        desktop: '持久化聊天需要 DeepSeek Harness 桌面版。',
        adapter: '请先安装插件目录中的桌面持久化适配，然后彻底退出并重新打开 Harness。',
        carry: '带上当前对话', carrying: '正在读取对话…', turns: '轮',
        carryEmpty: '当前会话还没有可用的对话内容。',
        carryFailed: '读取对话失败：', carryTooBig: '对话太长，已截到能放下的部分。',
        injectFailed: '没能自动写入 ChatGPT 输入框，请手动复制下面的内容粘贴进去：',
        injectPartial: '已写入 ChatGPT 输入框，请检查后按回车发送。',
        copyManual: '全选并复制', close: '关闭',
        prefix: '以下是我和另一个助手在 DeepSeek Harness 里的对话记录，请基于这些内容回答我接下来的问题。',
        suffix: '我的问题：',
      },
      en: {
        title: 'ChatGPT', open: 'Open ChatGPT sidebar chat', description: 'Chat with GPT with local sign-in persistence',
        loading: 'Loading…', failed: 'Page failed to load. Please retry.', retry: 'Retry', reload: 'Reload', newChat: 'New chat',
        desktop: 'Persistent chat requires DeepSeek Harness Desktop.',
        adapter: 'Install the desktop persistence adapter from the plugin directory, then fully quit and reopen Harness.',
        carry: 'Carry conversation', carrying: 'Reading conversation…', turns: 'turns',
        carryEmpty: 'This session has no messages to carry yet.',
        carryFailed: 'Could not read the conversation: ', carryTooBig: 'The conversation was truncated to fit.',
        injectFailed: 'Could not write into the ChatGPT composer. Copy the text below and paste it in:',
        injectPartial: 'Written into the ChatGPT composer — review it, then press Enter.',
        copyManual: 'Select all and copy', close: 'Close',
        prefix: 'Below is a conversation I had with another assistant in DeepSeek Harness. Please answer my next question using it.',
        suffix: 'My question:',
      },
    };
    function log(event) {
      const now = new Date();
      console.info('[' + now.toLocaleString() + '.' + String(now.getMilliseconds()).padStart(3, '0') + ']', ID, event);
    }
    function Icon(props) {
      return h('svg', { ...props, width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M5 3.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Z', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'M8 8h8M8 12h5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }));
    }
    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, copy));
        const t = ctx.locale.bind(NS);
        const buttonStyle = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '5px 9px', borderRadius: 'var(--dsw-radius-md, 8px)', cursor: 'pointer', border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)', font: 'inherit', fontSize: 13 };
        function HeaderButton() {
          return h('button', { type: 'button', title: t('open'), 'aria-label': t('open'), style: buttonStyle, onClick: () => ctx.sidebarRight.openTab(KIND) }, h(Icon), t('title'));
        }
        // ---- Carry the current conversation into ChatGPT ----------------
        // Reads the transcript through the plugin's own host route, composes the
        // prompt, and writes it into the ChatGPT composer WITHOUT submitting.
        // The user reviews it and presses Enter themselves.
        const DEFAULT_TURNS = 5;

        function composePrompt(transcript) {
          return t('prefix') + '\n\n--- 对话开始 ---\n' + transcript + '\n--- 对话结束 ---\n\n' + t('suffix') + '\n';
        }

        async function readTranscript(sessionId, turns) {
          const response = await fetch('/plugins/dsh-gpt-sidebar/transcript', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId: sessionId, turns: turns }),
          });
          const payload = await response.json().catch(() => null);
          if (!response.ok) throw new Error(payload && payload.error ? payload.error : 'HTTP ' + response.status);
          if (!payload || typeof payload.text !== 'string' || payload.text === '') throw new Error('empty transcript');
          return payload.text;
        }

        // Runs inside the ChatGPT page. React owns the composer, so assigning
        // textContent does nothing: the value has to arrive through what the
        // editor actually listens to. A paste-like insert is tried first, then
        // an execCommand fallback, and the outcome is reported back so the
        // caller knows whether the manual-copy panel is needed.
        function writeIntoComposer(text) {
          return new Promise(resolve => {
            const done = value => resolve(value);
            const findComposer = () => document.querySelector('#prompt-textarea')
              || document.querySelector('div[contenteditable="true"][data-lexical-editor]')
              || document.querySelector('div[contenteditable="true"]')
              || document.querySelector('textarea');
            let attempts = 0;
            const tick = () => {
              const composer = findComposer();
              if (!composer) {
                attempts += 1;
                if (attempts > 40) { done('no-composer'); return; }
                setTimeout(tick, 250);
                return;
              }
              composer.focus();
              if (composer.tagName === 'TEXTAREA' || composer.tagName === 'INPUT') {
                const proto = composer.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
                const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                if (setter) setter.call(composer, text); else composer.value = text;
                composer.dispatchEvent(new Event('input', { bubbles: true }));
                done(composer.value === text ? 'written' : 'mismatch');
                return;
              }
              try {
                const data = new DataTransfer();
                data.setData('text/plain', text);
                composer.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
                if ((composer.innerText || '').trim().length > 0) { done('written'); return; }
              } catch { /* fall through to execCommand */ }
              try {
                const selection = window.getSelection();
                const range = document.createRange();
                range.selectNodeContents(composer);
                selection.removeAllRanges();
                selection.addRange(range);
                document.execCommand('insertText', false, text);
                if ((composer.innerText || '').trim().length > 0) { done('written'); return; }
              } catch { /* fall through */ }
              done('failed');
            };
            tick();
          });
        }

        function CarryPanel({ text, note, onClose }) {
          const area = React.useRef(null);
          React.useEffect(() => {
            if (area.current) { area.current.focus(); area.current.select(); }
          }, []);
          return h('div', {
            style: {
              position: 'absolute', inset: 0, zIndex: 20, background: 'var(--dsw-alias-bg-base)',
              padding: 12, display: 'flex', flexDirection: 'column', gap: 8,
            },
          },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('strong', { style: { flex: 1, fontSize: 13 } }, note),
            h('button', { type: 'button', style: buttonStyle, onClick: () => {
              if (area.current) { area.current.focus(); area.current.select(); document.execCommand('copy'); }
            } }, t('copyManual')),
            h('button', { type: 'button', style: buttonStyle, onClick: onClose }, t('close'))),
          h('textarea', {
            ref: area,
            readOnly: true,
            spellCheck: false,
            style: {
              flex: '1 1 auto', minHeight: 0, resize: 'none', width: '100%', boxSizing: 'border-box',
              font: 'inherit', fontSize: 12, padding: 8, borderRadius: 8,
              border: '1px solid var(--dsw-alias-border-l1)',
              background: 'var(--dsw-alias-bg-base)', color: 'var(--dsw-alias-label-primary)',
            },
            value: text,
          }));
        }

        function ChatPage({ useTabInfo, sessionId }) {
          const { tab } = useTabInfo();
          const host = React.useRef(null);
          const frame = React.useRef(null);
          const ready = React.useRef(false);
          const [generation, setGeneration] = React.useState(0);
          const [loading, setLoading] = React.useState(true);
          const [error, setError] = React.useState('');
          const [carrying, setCarrying] = React.useState(false);
          const [fallback, setFallback] = React.useState(null);
          const [turns, setTurns] = React.useState(DEFAULT_TURNS);
          const navigate = url => {
            if (!frame.current || !ready.current) return;
            setError('');
            setLoading(true);
            frame.current.loadURL(url).catch(() => {}); // did-fail-load reports actual failures.
          };
          // Read the transcript, compose the prompt, hand it to the page. The
          // panel only appears when the page could not take the text itself.
          const carry = async () => {
            if (carrying) return;
            setCarrying(true);
            setFallback(null);
            try {
              const transcript = await readTranscript(sessionId, turns);
              const prompt = composePrompt(transcript);
              let outcome = 'no-frame';
              if (frame.current && ready.current) {
                try { outcome = await frame.current.executeJavaScript('(' + writeIntoComposer.toString() + ')(' + JSON.stringify(prompt) + ')'); }
                catch { outcome = 'error'; }
              }
              if (outcome === 'written') { log('transcript written into composer'); return; }
              log('transcript fallback: ' + outcome);
              setFallback({ text: prompt, note: t('injectFailed') });
            } catch (failure) {
              log('transcript read failed: ' + (failure && failure.message ? failure.message : failure));
              setFallback({ text: '', note: t('carryFailed') + (failure && failure.message ? failure.message : '') });
            } finally {
              setCarrying(false);
            }
          };
          React.useEffect(() => {
            const bridge = globalThis.dshDesktop?.protocolVersion === 1 ? globalThis.dshDesktop.browser : undefined;
            if (!bridge) { setError(t('desktop')); setLoading(false); return; }
            let disposed = false;
            let lease;
            let element;
            let unsubscribe;
            const listeners = [];
            const on = (name, handler) => { element.addEventListener(name, handler); listeners.push([name, handler]); };
            const report = message => { if (!disposed) { setLoading(false); setError(message); } };
            const release = async id => {
              try { await bridge.release(id); log('guest released'); }
              catch { log('guest release failed'); }
            };
            setError('');
            setLoading(true);
            log('guest acquire requested');
            bridge.acquire(WORKSPACE).then(async reservation => {
              if (disposed) { await release(reservation.lease); return; }
              lease = reservation.lease;
              if (reservation.partition !== PARTITION) {
                await release(lease);
                lease = undefined;
                report(t('adapter'));
                return;
              }
              log('persistent guest acquired');
              element = document.createElement('webview');
              element.dataset.sidebarBrowserFrame = 'webview';
              element.setAttribute('name', lease);
              element.setAttribute('partition', reservation.partition);
              element.setAttribute('allowpopups', '');
              element.setAttribute('src', 'about:blank#' + lease);
              element.setAttribute('aria-label', 'ChatGPT');
              Object.assign(element.style, { display: 'flex', width: '100%', height: '100%', flex: '1 1 auto' });
              let initial = true;
              on('dom-ready', () => {
                if (disposed) return;
                ready.current = true;
                if (initial) { initial = false; navigate(HOME); }
              });
              on('did-start-loading', () => { log('page load started'); if (!disposed) setLoading(true); });
              on('did-stop-loading', () => { log('page load stopped'); if (!disposed) setLoading(false); });
              on('did-fail-load', event => {
                if (event.isMainFrame && event.errorCode !== -3) { log('page load failed: ' + event.errorCode); report(t('failed')); }
              });
              on('render-process-gone', () => { log('page process stopped'); ready.current = false; report(t('failed')); });
              unsubscribe = bridge.onOpenRequested(lease, url => {
                try {
                  const target = new URL(url);
                  if (target.protocol === 'https:' && !target.username && !target.password) navigate(target.href);
                } catch { /* Ignore malformed popup targets. */ }
              });
              frame.current = element;
              host.current.append(element);
            }).catch(() => { log('guest acquire failed'); report(t('failed')); });
            return () => {
              disposed = true;
              ready.current = false;
              frame.current = null;
              unsubscribe?.();
              if (element) { for (const [name, handler] of listeners) element.removeEventListener(name, handler); element.remove(); }
              if (lease) void release(lease);
            };
          }, [tab.id, generation]);
          React.useEffect(() => tab.actions.bindCommands({ refresh: () => {
            if (frame.current && ready.current) frame.current.reload();
          } }), [tab.id, generation]);
          const turnOptions = [1, 3, 5, 10, 20];
          return h('section', { style: { position: 'relative', height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-base)' } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderBottom: '1px solid var(--dsw-alias-border-l1)', flexWrap: 'wrap' } },
              h(Icon), h('strong', { style: { flex: 1 } }, t('title')),
              h('button', {
                type: 'button', style: buttonStyle, disabled: carrying,
                title: t('carry') + ' · ' + turns + t('turns'),
                onClick: carry,
              }, carrying ? t('carrying') : t('carry')),
              h('select', {
                value: String(turns), 'aria-label': t('turns'),
                style: { ...buttonStyle, paddingRight: 6 },
                onChange: event => setTurns(Number(event.target.value)),
              }, turnOptions.map(count => h('option', { key: count, value: String(count) }, count + t('turns')))),
              h('button', { type: 'button', style: buttonStyle, onClick: () => { if (frame.current && ready.current) frame.current.reload(); else setGeneration(value => value + 1); } }, t('reload')),
              h('button', { type: 'button', style: buttonStyle, onClick: () => navigate(HOME) }, t('newChat'))),
            error && h('div', { role: 'alert', style: { padding: 16 } }, error, h('button', { type: 'button', style: { ...buttonStyle, marginLeft: 8 }, onClick: () => setGeneration(value => value + 1) }, t('retry'))),
            loading && !error && h('div', { role: 'status', style: { padding: 8, fontSize: 12 } }, t('loading')),
            h('div', { ref: host, style: { minHeight: 0, flex: '1 1 auto', display: 'flex' } }),
            fallback && h(CarryPanel, { text: fallback.text, note: fallback.note, onClose: () => setFallback(null) }));
        }
        ctx.effect(() => ctx.sidebarRightTabs.register({ id: ID, kind: KIND, keepMounted: true, title: () => t('title'), guide: [{ id: 'chat', order: 5, title: () => t('title'), description: () => t('description'), icon: Icon }] }));
        // The pane seat is per session, and the carry feature needs that id to
        // ask the host for the right transcript.
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: ID, inject: sessionId => ({ sessionId }) }, ChatPage));
        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({ name: 'conversation.session.header.actions', id: ID, order: 5 }, HeaderButton));
      },
    };
  },
});
