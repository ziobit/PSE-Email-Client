'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.php'), 'utf8');
assert.match(source, /id="foldersPanel"[\s\S]*?id="importMsg"[^>]*>[\s\S]*?Import MSG\s*<\/button>/);
function block(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first + start.length);
  assert(first >= 0 && last > first);
  return source.slice(first, last);
}

const handlers = {}, calls = [], confirmations = [], errors = [], portable = [];
let clicks = 0, confirmed = false, launch, gate, nextUid = 'imported-29';
const button = {addEventListener: (type, cb) => { handlers[type] = cb; }};
const input = {addEventListener: button.addEventListener, click: () => clicks++};
const code = block('      let incomingEmailFiles', "      $('#downloadComposePse').addEventListener")
  .replace(/<\?= PSE_MAX_ATTACHMENT_BYTES \?>/g, '15728640')
  .replace(/<\?= PSE_ATTACHMENT_CHUNK_BYTES \?>/g, '524288');
const inbox = {id: 'INBOX', name: 'Inbox', special: 'inbox'};
const receipts = new Map();
let delayedIds = [];
const context = {
  $: id => ({'#importMsg': button, '#importMsgInput': input})[id] || null,
  crypto, Uint8Array, FormData, window: {crypto, pseFileLaunch: {handled() {}, connect: receiver => { launch = receiver; }}},
  initialSettings: {account_id: 'one', account_name: 'Test account'}, state: {mailboxStarted: true, folders: [inbox]}, mailboxStartupPromise: null,
  Swal: {
    isVisible: () => false,
    fire: async options => {
      confirmations.push(options.text);
      assert.match(options.text, /Inbox of Test account/);
      assert.equal(options.showCancelButton, true);
      if (gate) await gate;
      return {isConfirmed: confirmed};
    }
  },
  uploadComposeAttachments: async () => [{uploadId: 'large-file'}],
  api: async (action, data) => {
    assert.equal(action, 'import_msg');
    const operation = data instanceof FormData ? data.get('operation') : data.operation;
    const key = context.initialSettings.account_id + ':' + operation;
    if (data.lookupOnly) {
      calls.push(['lookup', operation]);
      return {uid: receipts.get(key) ?? null};
    }
    if (data instanceof FormData) {
      calls.push(['write', data]);
      receipts.set(key, nextUid);
      return {uid: nextUid};
    }
    calls.push(['retry', operation]);
    const uid = delayedIds.shift() ?? '';
    receipts.set(key, uid);
    return {uid};
  },
  selectFolder: async (folder, uid) => calls.push(['open', folder, uid]),
  startApplicationMailbox: async (...args) => { calls.push(['start', ...args]); context.state.mailboxStarted = true; },
  queueLocalPseFiles: async files => portable.push(Array.from(files, f => f.name)),
  setTimeout: cb => cb(),
  toast: () => {}, updateImageProgress: () => {}, handleError: error => errors.push(error.message)
};
vm.createContext(context);
vm.runInContext(block('      async function sha256Blob(', '      async function uploadChunkWithRetry'), context);
vm.runInContext(code + block('      const fileLaunchReady =', '      function applyPseRecord'), context);
async function choose(file) { await handlers.change({target: {files: file ? [file] : [], value: ''}}); }
const handle = (file) => ({name: file.name, getFile: async () => file});
const writes = () => calls.filter(([kind]) => kind === 'write').map(call => call[1]);
const opened = () => calls.filter(([kind]) => kind === 'open').map(call => call[2]);
(async () => {
  handlers.click();
  assert.equal(clicks, 1);
  await choose();
  await choose(new File(['abc'], 'document.txt'));
  await launch([handle(new File([], 'empty.MSG')), handle(new File([new Uint8Array(15728641)], 'oversized.msg'))]);
  assert.equal(confirmations.length, 0);
  const file = new File(['abc'], 'mail.MSG');
  await choose(file);
  assert.equal(calls.length, 0, 'Cancel before any receipt lookup, upload or mailbox access');
  confirmed = true;

  let release;
  gate = new Promise(resolve => { release = resolve; });
  const first = launch([handle(file)]);
  const second = choose(new File(['abc'], 'renamed.msg'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(confirmations.length, 2, 'A simultaneous picker event waits for the OS confirmation');
  assert.equal(calls.length, 0);
  release();
  await Promise.all([first, second]);
  gate = null;
  assert.equal(writes().length, 1);
  assert.equal(writes()[0].get('msg').name, 'mail.MSG');
  assert.equal(writes()[0].get('accountId'), 'one');
  assert.match(writes()[0].get('operation'), /^[a-f0-9]{64}$/);
  assert.deepEqual(opened(), ['imported-29', 'imported-29']);

  calls.length = 0;
  nextUid = '';
  delayedIds = ['44'];
  context.state.mailboxStarted = false;
  const bad = {name: 'unreadable.msg', getFile: async () => { throw new Error('Permission denied'); }};
  await launch([handle(new File([], 'a.pSe')), bad, handle(new File(['x'], 'unknown.eml')),
    handle(new File([new Uint8Array(524289)], 'large.msg')), handle(new File([], 'b.PSE'))]);
  assert.deepEqual(errors.splice(0), ['Permission denied']);
  assert.deepEqual(portable, [['a.pSe', 'b.PSE']]);
  assert.equal(writes()[0].get('uploadId'), 'large-file');
  assert.equal(writes()[0].has('msg'), false);
  assert.deepEqual(calls.map(call => call[0]), ['lookup', 'write', 'retry', 'start', 'open']);
  assert.equal(calls[2][1], writes()[0].get('operation'));
  assert.deepEqual(calls[3], ['start', false, false]);
  assert.deepEqual(calls[4], ['open', inbox, '44']);
  assert.equal(button.disabled, false);

  calls.length = 0;
  await choose(new File(['changed contents'], 'mail.MSG'));
  assert.deepEqual(calls.map(call => call[0]), ['lookup', 'write', 'retry', 'retry', 'retry']);
  assert.equal(errors.length, 0);

  calls.length = 0;
  context.window.crypto = {};
  nextUid = 'legacy-31';
  await choose(file);
  assert.match(writes()[0].get('operation'), /^[a-f0-9]{32}$/, 'Manual HTTP picker keeps its existing operation format');
  assert.deepEqual(opened(), ['legacy-31']);

  // Cancel only the first of two messages, and leave a later launch usable after a bad handle.
  calls.length = 0;
  context.window.crypto = crypto;
  context.Swal.fire = async options => ({isConfirmed: !options.text.includes('skip.msg')});
  await launch([handle(new File(['reject'], 'skip.msg')), handle(new File(['accept'], 'continue.MSG'))]);
  assert.deepEqual(writes().map(form => form.get('msg').name), ['continue.MSG']);
  assert.equal(errors.length, 0);

  // Exercise the production folder switch with a slow first-page refresh.
  const folderCode = source.slice(source.indexOf('      async function selectFolder('), source.indexOf('      function folderStatusIds()'));
  const order = [];
  Object.assign(context, {
    searchTimer: null, clearTimeout, resumePrefetch() {}, folderCacheTooOld: () => false,
    updateMailboxViewControls() {}, renderFolders() {}, clearPreview() {}, isSinglePaneMobileActive: () => false,
    invalidateMessageListCacheForFolder() {}, openMessage: async uid => {
      assert.equal(context.state.folder, 'INBOX');
      assert.equal(context.state.messages.length, 0);
      context.state.selectedUid = uid;
      order.push(['preview', uid]);
    }, loadMessages: async (page, spinner, force) => order.push(['list', page, force]),
    $: () => ({classList: {add() {}}})
  });
  Object.assign(context.state, {folder: 'Sent', messages: [{uid: '44'}], messageRequestSerial: 7,
    newMailFolders: new Set(), staleFolders: new Set(), selectedUids: new Set()});
  vm.runInNewContext(folderCode, context);
  await context.selectFolder(inbox, '44');
  assert.deepEqual(order, [['preview', '44'], ['list', 1, true]]);
  console.log('Sidebar MSG selection, cancellation, direct and chunked imports passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
