/* 更新时间：2026-11-29 02:58:22 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const MARKER = '/* dsh-gpt-sidebar persistence v1 */';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
export function stamp() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false });
}
export function prepareSource(original) {
  if (original.includes(MARKER)) {
    if (!original.includes('persist:dsh-gpt-sidebar-v1')) throw new Error('Incomplete persistence adapter.');
    return original;
  }
  const pattern = /\t\/\*\*\r?\n\t\* Reserve one guest in a workspace's process-lifetime partition\.[\s\S]*?(?=\t\tconst lease = randomUUID\(\);)/g;
  const matches = [...original.matchAll(pattern)];
  if (matches.length !== 1 || !matches[0][0].includes('acquire(owner, workspace)') || !matches[0][0].includes('partition = `dsh-sidebar-browser-${randomUUID()}`;')) {
    throw new Error('Unsupported Harness desktop source. No files changed.');
  }
  const replacement = `${MARKER}
\tacquire(owner, workspace) {
\t\tif (typeof workspace !== "string" || workspace.length === 0 || workspace.length > 4096) throw new Error("desktop browser: a workspace storage identity is required");
\t\tlet partition = this.partitions.get(workspace);
\t\tif (partition === void 0) {
\t\t\tpartition = workspace === "dsh-gpt-sidebar:v1" ? "persist:dsh-gpt-sidebar-v1" : \`dsh-sidebar-browser-\${randomUUID()}\`;
\t\t\tthis.configureSession(session.fromPartition(partition));
\t\t\tthis.partitions.set(workspace, partition);
\t\t}
`;
  const changed = '/* 更新时间：' + stamp() + ' */\n' + original.replace(pattern, () => replacement);
  const padding = Buffer.byteLength(original) - Buffer.byteLength(changed);
  if (padding < 0) throw new Error('Insufficient reserved source space. No files changed.');
  return changed + ' '.repeat(padding);
}
export function prepareArchive(archive) {
  if (archive.readUInt32LE(0) !== 4) throw new Error('Unsupported ASAR prefix.');
  const headerSize = archive.readUInt32LE(4);
  const jsonSize = archive.readUInt32LE(12);
  if (jsonSize > headerSize || 16 + jsonSize > archive.length) throw new Error('Invalid ASAR header.');
  const header = JSON.parse(archive.subarray(16, 16 + jsonSize).toString());
  const entry = header.files?.lib?.files?.['main.js'];
  if (!entry || entry.unpacked || !/^\d+$/.test(entry.offset)) throw new Error('Packed desktop main.js not found.');
  const start = 8 + headerSize + Number(entry.offset);
  if (start + entry.size > archive.length) throw new Error('Invalid main.js bounds.');
  const original = archive.subarray(start, start + entry.size);
  const integrity = entry.integrity;
  if (!integrity || integrity.algorithm !== 'SHA256' || integrity.hash !== sha(original)) throw new Error('Desktop source integrity mismatch. No files changed.');
  const patched = Buffer.from(prepareSource(original.toString()));
  if (patched.equals(original)) return { archive, source: original.toString(), changed: false };
  if (patched.length !== entry.size) throw new Error('Source length changed unexpectedly.');
  integrity.hash = sha(patched);
  integrity.blocks = [];
  if (!Number.isSafeInteger(integrity.blockSize) || integrity.blockSize <= 0) throw new Error('Unsupported integrity block size.');
  for (let index = 0; index < patched.length; index += integrity.blockSize) integrity.blocks.push(sha(patched.subarray(index, index + integrity.blockSize)));
  const json = Buffer.from(JSON.stringify(header));
  if (json.length !== jsonSize) throw new Error('Header layout changed unexpectedly.');
  const result = Buffer.from(archive);
  json.copy(result, 16);
  patched.copy(result, start);
  return { archive: result, source: patched.toString(), changed: true };
}
function main() {
  const action = process.argv[2];
  const target = path.resolve(process.argv[3] || 'D:/A/deepseek/resources/app.asar');
  if (!['--check', '--apply', '--restore'].includes(action)) throw new Error('Usage: node desktop-adapter.mjs --check|--apply <app.asar> OR --restore <app.asar> <backup.asar>');
  if (action === '--restore') {
    const backup = process.argv[4];
    if (!backup) throw new Error('An exact backup path is required.');
    JSON.parse(fs.readFileSync(backup).subarray(16, 16 + fs.readFileSync(backup).readUInt32LE(12)).toString());
    const temporary = target + '.gpt-' + randomUUID() + '.tmp';
    fs.copyFileSync(backup, temporary, fs.constants.COPYFILE_EXCL);
    fs.renameSync(temporary, target);
    console.log('[' + stamp() + '] Original archive restored. Restart Harness.');
    return;
  }
  const original = fs.readFileSync(target);
  const result = prepareArchive(original);
  if (action === '--check' || !result.changed) {
    console.log('[' + stamp() + '] ' + (result.changed ? 'Compatible: only the GPT-specific partition will persist.' : 'Adapter already installed.'));
    return;
  }
  const backupDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '.desktop-backups');
  fs.mkdirSync(backupDirectory, { recursive: true });
  const backup = path.join(backupDirectory, 'app-' + new Date().toISOString().replace(/[:.]/g, '-') + '.asar');
  fs.writeFileSync(backup, original, { flag: 'wx' });
  const temporary = target + '.gpt-' + randomUUID() + '.tmp';
  fs.writeFileSync(temporary, result.archive, { flag: 'wx' });
  fs.renameSync(temporary, target);
  if (!fs.readFileSync(target).equals(result.archive)) throw new Error('Archive readback failed; restore the backup: ' + backup);
  console.log('[' + stamp() + '] Adapter installed. Backup: ' + backup);
  console.log('[' + stamp() + '] Fully quit and reopen Harness, then sign in once in the new GPT tab.');
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error('[' + stamp() + '] ' + error.message); process.exitCode = 1; }
}
