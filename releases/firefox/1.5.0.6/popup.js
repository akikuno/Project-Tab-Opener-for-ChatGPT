const getText=key=>browser.i18n.getMessage(key);
document.documentElement.lang=browser.i18n.getUILanguage();
document.title=getText('log');
document.querySelector('header span').textContent=getText('log')+' '+browser.runtime.getManifest().version;
document.querySelectorAll('[data-msg]').forEach(node=>node.textContent=getText(node.dataset.msg));
document.getElementById('list').setAttribute('aria-label',getText('history'));
const $=k=>document.getElementById(k);
const labels={NO_TARGET:browser.i18n.getMessage('NO_TARGET'),OTHER_LINK:browser.i18n.getMessage('OTHER_LINK'),TARGET_ERROR:browser.i18n.getMessage('TARGET_ERROR'),INVALID_PATH:browser.i18n.getMessage('INVALID_PATH'),CREATE_FAILED:browser.i18n.getMessage('CREATE_FAILED'),NO_BRIDGE:browser.i18n.getMessage('NO_BRIDGE'),CURRENT_REJECTED:browser.i18n.getMessage('CURRENT_REJECTED'),NO_NAME_ID_MATCH:browser.i18n.getMessage('NO_NAME_ID_MATCH'),NO_ID:browser.i18n.getMessage('NO_ID'),NO_REACT:browser.i18n.getMessage('NO_REACT'),RESOLVER_ERROR:browser.i18n.getMessage('RESOLVER_ERROR'),INTERRUPTED:browser.i18n.getMessage('INTERRUPTED'),DUPLICATE:browser.i18n.getMessage('DUPLICATE'),GROUP_MISMATCH:browser.i18n.getMessage('GROUP_MISMATCH'),NOT_FOUND:browser.i18n.getMessage('NOT_FOUND'),EXPANDED:browser.i18n.getMessage('EXPANDED'),ROW_CLICKED:browser.i18n.getMessage('ROW_CLICKED'),PROJECT_REQUESTED:getText('PROJECT_REQUESTED'),NO_RECEIVER:browser.i18n.getMessage('NO_RECEIVER')};
const kind=p=>['HOME','CHAT','PROJECT','UNKNOWN'].includes(p)?p:'PENDING';
const equal=r=>r.samePath===true;
function share(r){
  const {event,active,source,depth,hint,reason,error,fallback,time,complete,closed}=r;
  return JSON.stringify({version:browser.runtime.getManifest().version,event,active,source,depth,hint,reason,error,fallback,request:kind(r.path),observed:kind(r.actual),samePath:equal(r),seconds:time,complete,closed},null,2);
}
const url=p=>p?getText('type'+kind(p)):'—';
let logs=[],selected;
function show(){
  const r=selected=logs.find(x=>x.id===$('list').value);
  $('copy').disabled=$('clear').disabled=!r;
  for(const k of ['pid','details','request','actual','meta'])$(k).textContent='';
  $('result').className='';
  $('when').textContent=browser.i18n.getMessage('actualUrl');
  if(!r){$('result').textContent=browser.i18n.getMessage('emptyLog');$('details').textContent=browser.i18n.getMessage('howTo');return}
  const k=kind(r.path);
  $('result').textContent=k==='PROJECT'?browser.i18n.getMessage('foundProject'):k==='CHAT'?browser.i18n.getMessage('foundChat'):r.error?browser.i18n.getMessage('failed'):browser.i18n.getMessage('searchTitle');
  if(k==='PROJECT'){
    $('result').className='ok';
  }
  const msg=[labels[r.error],labels[r.reason],labels[r.fallback]];
  if(r.closed)msg.push(browser.i18n.getMessage('closedTab'));
  else if(r.actual && k!=='HOME' && r.complete)msg.push(kind(r.actual)==='UNKNOWN'?browser.i18n.getMessage('unknownDest'):equal(r)?browser.i18n.getMessage('matched'):browser.i18n.getMessage('mismatch'));
  else if(!r.error && !r.complete)msg.push(browser.i18n.getMessage('loading'));
  $('details').textContent=msg.filter(Boolean).join(' ');
  $('request').textContent=url(r.path);
  $('actual').textContent=url(r.actual);
  if(r.time)$('when').textContent=browser.i18n.getMessage('elapsed',String(r.time));
  $('meta').textContent=[r.source,browser.i18n.getMessage('depth')+r.depth,r.hint?browser.i18n.getMessage('hint'):'',r.reason,r.error,r.fallback].filter(Boolean).join(' · ');
}
async function refresh(){
  const old=$('list').value,follow=!old||old===logs[0]?.id;
  logs=(await browser.storage.session.get('logsV2')).logsV2||[];
  $('list').replaceChildren(...logs.map((r,i)=>new Option((i===0?browser.i18n.getMessage('latest'):'')+new Date(r.at).toLocaleTimeString(browser.i18n.getUILanguage())+'　'+r.event+'　'+kind(r.path),r.id)));
  if(!follow && logs.some(x=>x.id===old))$('list').value=old;
  show();
}
$('list').onchange=()=>{show();$('manual').hidden=true;$('status').textContent=''};
$('clear').onclick=async()=>{await browser.runtime.sendMessage({clear:true});$('manual').value='';$('manual').hidden=true;$('status').textContent='';refresh()};
$('copy').onclick=async()=>{
  const value=share(selected);
  try{await navigator.clipboard.writeText(value);$('status').textContent=browser.i18n.getMessage('copied')}
  catch{$('manual').hidden=false;$('manual').value=value;$('manual').select();$('status').textContent=browser.i18n.getMessage('copyHint')}
};
browser.storage.onChanged.addListener((changes,area)=>{if(area==='session' && changes.logsV2)refresh()});
refresh();
