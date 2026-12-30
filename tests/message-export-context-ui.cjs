'use strict';
// Real message row renderer/menu and export controllers, with disposable mailbox data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const source = fs.readFileSync(path.join(__dirname, '../index.php'), 'utf8');
function block(start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a + start.length);
  assert(a >= 0 && b > a, 'Missing production block: ' + start);
  return source.slice(a,b);
}
const code = [
  block('      function renderMessages()', '      function setBulkSelected('),
  block('      function messageExportMenuItems(', '      function normalizeAttachmentFilename('),
  block('      async function serverExportBlob(', '      function buildEmailExportFrame('),
  block('      async function exportCurrent(', '      function setConnection('),
  block('      function portablePseFilename(', "      $('#openLocalPse').addEventListener(")
].join('\n');
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  const dom = new JSDOM('<!doctype html><body><div id="messagesList"></div><div id="toolbar"></div><button id="outside">Outside</button></body>', {
    url: 'https://pse.example/index.php', runScripts:'outside-only'
  });
  const w = dom.window, d=w.document;
  const a={uid:'1',subject:'Selected email',fromName:'Alice',seen:true,date:'today',html:'<p>Selected</p>',attachments:[]};
  const b={uid:'2',subject:'Clicked email',fromName:'Bob',seen:false,date:'today',html:'<p>Clicked</p>',text:'Clicked',attachments:[]};
  const c={uid:'3',subject:'Draft email',fromName:'Chris',seen:false,date:'today',draftId:'DRAFT_3',html:'<p>Draft</p>',attachments:[]};
  const events=[], errors=[], writes=[];
  let confirmSave, cancel=false, pending=false, renderFail=false;
  Object.assign(w, {
    $: (selector, node=d) => node.querySelector(selector),
    $$: (selector, node=d) => Array.from(node.querySelectorAll(selector)),
    initialSettings:{account_id:'account-1',account_type:'gmail',version:'2.18.16'},
    state:{folder:'INBOX',messages:[a,b,c],currentMessage:a,selectedUid:'1',multiSelect:true,selectedUids:new Set(['1']),messageDetailsCache:new Map()},
    currentFolderIsSent:()=>false,currentFolderIsTrash:()=>false,
    escapeHtml:value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
    formatCompactBytes:()=>'', updateBulkUI:()=>{}, activeSwalTarget:()=>null,
    openMessage:()=>{throw Error('Must not open or mark the message read');},
    openGmailDraft:()=>{throw Error('Must not open the draft editor');},
    setBulkSelected:()=>{throw Error('Must not change selection');},
    handleError:error=>errors.push(error),
    showSpinner:()=>{},hideSpinner:()=>{},updateImageProgress:()=>{},toast:()=>{},
    messageDetailsCacheKey:(folder,uid,remote)=>folder+'|'+uid+'|'+remote,
    normalizeLocalPseRecord:record=>record,
    downloadForwardAttachments:async items=>{events.push(['attachments',items.length]);return []},
    api:async (action,payload)=>{events.push(['api', action, JSON.parse(JSON.stringify(payload))]);
      assert.equal(payload.accountId,'account-1');
      if(action==='message') return {message:[a,b,c].find(m=>m.uid===payload.uid)};
      return new w.Blob([payload.uid],{type:'application/octet-stream'});
    },
    renderedExportBlob:async (type,message)=>{events.push(['render',type,message.uid]);if(renderFail)throw Error('No canvas');return new w.Blob([message.subject]);},
    localPseMaxFileBytes:24*1024*1024,
    downloadBlob:()=>{throw Error('Unexpected fallback');}
  });
  Object.defineProperty(w,'isSecureContext',{value:true});
  w.showSaveFilePicker=config=>{
    events.push(['picker',config.suggestedName]);
    if(cancel) return Promise.reject(new w.DOMException('Cancelled','AbortError'));
    const handle={name:config.suggestedName,createWritable:async()=>({write:async blob=>writes.push(blob),close:async()=>{}})};
    if(pending) return new Promise(resolve=>{confirmSave=()=>resolve(handle)});
    return Promise.resolve(handle);
  };
  w.eval(code);
  w.renderMessages();
  d.getElementById('toolbar').innerHTML=w.messageExportMenuItems();
  const menu=()=>d.getElementById('messageExportContextMenu');
  const row=uid=>d.querySelector('[data-uid="'+uid+'"]');
  function rightClick(uid) {
    const event=new w.MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:9999,clientY:9999});
    row(uid).querySelector('.pse-message-subject').dispatchEvent(event);
    assert(event.defaultPrevented); assert(menu());
    assert.equal(w.state.currentMessage,a);assert.equal(w.state.selectedUid,'1');
    assert.deepEqual([...w.state.selectedUids],['1']);assert.equal(b.seen,false);
    return menu();
  }
  return {dom,w,d,a,b,c,events,errors,writes,row,menu,rightClick,cancel:()=>{cancel=true},pause:()=>{pending=true},resume:()=>confirmSave(),failRender:()=>{renderFail=true}};
}

(async()=>{
  const formats=['pse','eml','txt','raw_txt','pdf','word','png','jpg'];
  const server={eml:'export_eml',txt:'export_txt',raw_txt:'export_raw_txt',word:'export_word'};
  const suffix={pse:'.pse',eml:'.eml',txt:'.txt',raw_txt:'.raw.txt',pdf:'.pdf',word:'.doc',png:'.png',jpg:'.jpg'};
  for(const format of formats) {
    const f=fixture(), menu=f.rightClick('2');
    const toolbar=[...f.d.querySelectorAll('#toolbar [data-message-export]')];
    const buttons=[...menu.querySelectorAll('[data-message-export]')];
    assert.deepEqual(buttons.map(x=>x.dataset.messageExport),formats);
    assert.deepEqual(buttons.map(x=>x.textContent),toolbar.map(x=>x.textContent));
    assert(buttons.every(x=>!x.id),'No duplicate toolbar IDs');
    assert.equal(f.events.length,0,'Opening the menu does not request data');
    menu.querySelector('[data-message-export="'+format+'"]').click();
    assert.equal(f.menu(),null);
    assert.deepEqual(f.events[0],['picker','Clicked_email'+suffix[format]],'Save As must precede network work');
    await tick();
    assert.equal(f.errors.length,0);
    assert.equal(f.writes.length,1);
    const api=f.events.find(e=>e[0]==='api');
    assert.equal(api[1],server[format]||'message');
    assert.equal(api[2].folder,'INBOX'); assert.equal(api[2].uid,'2');
    assert(!f.events.some(e=>e[1]==='set_flag'));
    if(['pdf','png','jpg'].includes(format)) assert.deepEqual(f.events.find(e=>e[0]==='render'),['render',format,'2']);
    assert.equal(f.w.state.currentMessage,f.a); assert.equal(f.b.seen,false);
    f.dom.window.close();
  }
  const cancelled=fixture(); cancelled.cancel();cancelled.rightClick('2').querySelector('[data-message-export="pse"]').click();await tick();
  assert.deepEqual(cancelled.events,[['picker','Clicked_email.pse']]);assert.equal(cancelled.writes.length,0);cancelled.dom.window.close();

  // An IMAP UID may be reused in another folder. A picker must not retarget it.
  const race=fixture();race.pause();
  race.rightClick('2').querySelector('[data-message-export="eml"]').click();
  race.w.state.folder='SENT';race.w.state.currentMessage=race.c;race.w.state.selectedUid='3';
  race.resume();await tick();
  assert.equal(race.events[1][2].folder,'INBOX');assert.equal(race.events[1][2].uid,'2');race.dom.window.close();
  const changed=fixture();changed.pause();
  changed.rightClick('2').querySelector('[data-message-export="word"]').click();
  changed.w.initialSettings.account_id='account-2';changed.resume();await tick();
  assert.equal(changed.writes.length,0);assert.equal(changed.events.length,1);assert.equal(changed.errors.length,1);changed.dom.window.close();
  const fallback=fixture();fallback.failRender();
  fallback.rightClick('2').querySelector('[data-message-export="pdf"]').click();await tick();
  assert.equal(fallback.events.at(-1)[1],'export_pdf');assert.equal(fallback.events.at(-1)[2].uid,'2');assert.equal(fallback.writes.length,1);fallback.dom.window.close();

  const ui=fixture();ui.rightClick('2');assert.equal(ui.d.activeElement.dataset.messageExport,'pse');
  ui.d.activeElement.dispatchEvent(new ui.w.KeyboardEvent('keydown',{key:'End',bubbles:true}));
  assert.equal(ui.d.activeElement.dataset.messageExport,'jpg');
  ui.d.activeElement.dispatchEvent(new ui.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  assert.equal(ui.menu(),null);assert.equal(ui.d.activeElement,ui.row('2'));
  ui.row('3').dispatchEvent(new ui.w.KeyboardEvent('keydown',{key:'F10',shiftKey:true,bubbles:true,cancelable:true}));
  assert(ui.menu());ui.d.getElementById('outside').dispatchEvent(new ui.w.Event('pointerdown',{bubbles:true}));assert.equal(ui.menu(),null);
  ui.rightClick('3');ui.w.renderMessages();assert.equal(ui.menu(),null);
  ui.rightClick('3').querySelector('[data-message-export="txt"]').click();await tick();
  assert.equal(ui.events[1][2].uid,'3');assert.equal(ui.events[0][1],'Draft_email.txt');ui.dom.window.close();
  console.log('PASS: eight shared email export formats, correct row/account/folder, native picker before fetch, PDF fallback, cancellation, draft, keyboard and dismissal.');
})().catch(error=>{console.error(error);process.exitCode=1;});
