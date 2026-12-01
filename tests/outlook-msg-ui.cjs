'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.php'), 'utf8');
assert.match(source, /id="foldersPanel"[\s\S]*?id="importMsg"[^>]*>[\s\S]*?Import MSG\s*<\/button>/);
const start = source.indexOf("      $('#importMsg').addEventListener");
const end = source.indexOf('\n      });', start);
assert(start > 0 && end > start);
const handlers = {}, calls = [];
let clicks = 0, confirmed = false, shown = 0;
const button = {addEventListener: (type, cb) => { handlers[type] = cb; }};
const input = {addEventListener: button.addEventListener, click: () => clicks++};
const code = source.slice(start, end + '\n      });'.length)
  .replace(/<\?= PSE_MAX_ATTACHMENT_BYTES \?>/g, '15728640')
  .replace(/<\?= PSE_ATTACHMENT_CHUNK_BYTES \?>/g, '524288');
const inbox = {id: 'INBOX', name: 'Inbox', special: 'inbox'};
let returnedIds = ['imported-29'];
const context = {
  $: id => id === '#importMsg' ? button : input, crypto, Uint8Array, FormData, window: {crypto},
  initialSettings: {account_id: 'one', account_name: 'Test account'}, state: {mailboxStarted: true, folders: [inbox]}, mailboxStartupPromise: null,
  Swal: {fire: async options => { shown++; assert.match(options.text, /Inbox of Test account/); return {isConfirmed: confirmed}; }},
  uploadComposeAttachments: async () => [{uploadId: 'large-file'}],
  api: async (action, form) => { calls.push([action, form]); return {uid: returnedIds.shift()}; },
  selectFolder: async (folder, uid) => calls.push(['open', folder, uid]),
  startApplicationMailbox: async (...args) => calls.push(['start', ...args]),
  setTimeout: cb => cb(),
  toast: () => {}, updateImageProgress: () => {}, handleError: assert.fail
};
vm.runInNewContext(code, context);
async function choose(file) { await handlers.change({target: {files: file ? [file] : [], value: ''}}); }
(async () => {
  handlers.click();
  assert.equal(clicks, 1);
  await choose();
  await choose(new File(['abc'], 'document.txt'));
  assert.equal(shown, 0);
  const file = new File(['abc'], 'mail.MSG');
  await choose(file);
  assert.equal(calls.length, 0);
  confirmed = true;
  await choose(file);
  assert.equal(calls[0][0], 'import_msg');
  assert.equal(calls[0][1].get('msg').name, 'mail.MSG');
  assert.equal(calls[0][1].get('accountId'), 'one');
  assert.match(calls[0][1].get('operation'), /^[a-f0-9]{32}$/);
  assert.deepEqual(calls[1], ['open', inbox, 'imported-29']);
  returnedIds = ['', '44'];
  context.state.mailboxStarted = false;
  await choose(new File([new Uint8Array(524289)], 'large.msg'));
  assert.equal(calls[2][1].get('uploadId'), 'large-file');
  assert.equal(calls[2][1].has('msg'), false);
  assert.equal(calls[3][1].operation, calls[2][1].get('operation'));
  assert.equal(calls[3][1].uploadId, undefined);
  assert.deepEqual(calls[4], ['start', false, false]);
  assert.deepEqual(calls[5], ['open', inbox, '44']);
  assert.equal(button.disabled, false);
  returnedIds = ['', '', '', ''];
  calls.length = 0;
  await choose(file);
  assert.equal(calls.length, 4);
  assert(calls.every(([action]) => action === 'import_msg'));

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
