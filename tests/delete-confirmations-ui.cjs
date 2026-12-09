'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../index.php'), 'utf8');
const start = source.indexOf('      async function requestDeleteConfirmation(');
const end = source.indexOf('      async function runBulkOperation(', start);
assert(start >= 0 && end > start);
const many = Array.from({length: 11}, (_, i) => String(i + 1));

async function attempt(method, uids, settings = {}, confirmed = true, folder = 'TRASH') {
  const calls = [];
  const context = vm.createContext({
    initialSettings: settings,
    swalConfirm: async (title) => { calls.push(['prompt', title]); return confirmed; },
    swalTypedConfirmation: async (title, text, button, required = 'YES I AM SURE') => {
      calls.push(['typed', required]); return confirmed ? required : null;
    },
    Swal: {fire: async ({title}) => { calls.push(['prompt', title]); return {isConfirmed: confirmed}; }},
    activeSwalTarget: () => null,
    queueDeleteMessages: async (uids, token) => calls.push(['queue', token]),
    api: async (action, data) => { calls.push([data.operation, data.confirmation]); return {affected: data.uids.length}; },
    state: {folder, currentMessage: null},
    currentFolderIsTrash: () => folder === 'TRASH',
    chunkUids: list => [list],
    toast: () => {}, showSpinner: () => {}, hideSpinner: () => {},
    applyKnownBulkOperation: () => {}, loadFolders: async () => {},
    handleError: error => { throw error; }
  });
  vm.runInContext(source.slice(start, end), context);
  await context[method](uids);
  return calls;
}

(async () => {
  const move = 'deleteMessagesWithConfirmation';
  const forever = 'deleteMessagesForever';
  const settings = {confirm_delete_single: false, confirm_delete_multiple: false};
  assert.deepEqual(await attempt(move, ['1']), [['prompt', 'Move email to Trash?'], ['queue', '']]);
  assert.deepEqual(await attempt(move, ['1', '1'], {}, false), [['prompt', 'Move email to Trash?']]);
  assert.deepEqual(await attempt(move, ['1', '2']), [['prompt', 'Delete selected messages?'], ['queue', '']]);
  assert.deepEqual(await attempt(move, ['1', '2'], {}, false), [['prompt', 'Delete selected messages?']]);
  assert.deepEqual(await attempt(move, many), [['typed', 'YES I AM SURE'], ['queue', 'YES I AM SURE']]);
  assert.deepEqual(await attempt(move, ['1'], {confirm_delete_single: false}), [['queue', '']]);
  assert.deepEqual(await attempt(move, ['1', '2'], {confirm_delete_single: false}, false), [['prompt', 'Delete selected messages?']]);
  assert.deepEqual(await attempt(move, many, {confirm_delete_multiple: false}), [['queue', '']]);
  assert.deepEqual(await attempt(move, ['1'], {confirm_delete_multiple: false}, false), [['prompt', 'Move email to Trash?']]);
  assert.deepEqual(await attempt(forever, ['1'], settings, false), [['prompt', 'Delete email forever?']]);
  assert.deepEqual(await attempt(forever, ['1', '2'], settings), [['prompt', 'Delete selected emails forever?'], ['delete_forever', 'DELETE FOREVER']]);
  assert.deepEqual(await attempt(forever, many, settings), [['typed', 'DELETE FOREVER'], ['delete_forever', 'DELETE FOREVER']]);
  assert.deepEqual(await attempt(forever, many, {confirm_delete_forever: false}), [['delete_forever', '']]);
  assert.deepEqual(await attempt(forever, ['1'], {confirm_delete_forever: false}, true, 'INBOX'), []);
  assert.deepEqual(await attempt(move, [], settings), []);
  assert.deepEqual(await attempt(forever, [], {confirm_delete_forever: false}), []);
  console.log('PASS: independent default-on deletion prompts, safe cancellation and Trash-only permanent deletion.');
})().catch(error => { console.error(error); process.exitCode = 1; });
