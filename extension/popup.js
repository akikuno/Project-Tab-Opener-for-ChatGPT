const getText=key=>chrome.i18n.getMessage(key);
document.documentElement.lang=chrome.i18n.getUILanguage();
document.title=getText('productName');
document.querySelector('header span').textContent=getText('log')+' '+chrome.runtime.getManifest().version;
document.querySelectorAll('[data-msg]').forEach(node=>node.textContent=getText(node.dataset.msg));
document.getElementById('list').setAttribute('aria-label',getText('history'));
const $=k=>document.getElementById(k);
const labels={NO_TARGET:chrome.i18n.getMessage('NO_TARGET'),OTHER_LINK:chrome.i18n.getMessage('OTHER_LINK'),TARGET_ERROR:chrome.i18n.getMessage('TARGET_ERROR'),INVALID_PATH:chrome.i18n.getMessage('INVALID_PATH'),CREATE_FAILED:chrome.i18n.getMessage('CREATE_FAILED'),NO_BRIDGE:chrome.i18n.getMessage('NO_BRIDGE'),CURRENT_REJECTED:chrome.i18n.getMessage('CURRENT_REJECTED'),NO_NAME_ID_MATCH:chrome.i18n.getMessage('NO_NAME_ID_MATCH'),NO_ID:chrome.i18n.getMessage('NO_ID'),NO_REACT:chrome.i18n.getMessage('NO_REACT'),RESOLVER_ERROR:chrome.i18n.getMessage('RESOLVER_ERROR'),INTERRUPTED:chrome.i18n.getMessage('INTERRUPTED'),DUPLICATE:chrome.i18n.getMessage('DUPLICATE'),GROUP_MISMATCH:chrome.i18n.getMessage('GROUP_MISMATCH'),NOT_FOUND:chrome.i18n.getMessage('NOT_FOUND'),EXPANDED:chrome.i18n.getMessage('EXPANDED'),ROW_CLICKED:chrome.i18n.getMessage('ROW_CLICKED'),NO_RECEIVER:chrome.i18n.getMessage('NO_RECEIVER')};
const kind=p=>!p?'PENDING':p==='/'?'HOME':p.includes('/c/')?'CHAT':p.endsWith('/project')||p.endsWith('/project/')?'PROJECT':'UNKNOWN';
const equal=r=>!!r.path && r.path.replace(/\/$/,'')===r.actual?.replace(/\/$/,'');
function share(r){
  const {event,active,source,depth,hint,reason,error,fallback,time,complete,closed}=r;
  return JSON.stringify({version:chrome.runtime.getManifest().version,event,active,source,depth,hint,reason,error,fallback,request:kind(r.path),observed:kind(r.actual),samePath:equal(r),seconds:time,complete,closed},null,2);
}
const url=p=>p?.startsWith('/')?'https://chatgpt.com'+p:p?chrome.i18n.getMessage('unknownUrl'):'—';
let logs=[],selected;
function show(){
  const r=selected=logs.find(x=>x.id===$('list').value);
  $('copy').disabled=$('clear').disabled=!r;
  for(const k of ['pid','details','request','actual','meta'])$(k).textContent='';
  $('result').className='';
  $('when').textContent=chrome.i18n.getMessage('actualUrl');
  if(!r){$('result').textContent=chrome.i18n.getMessage('emptyLog');$('details').textContent=chrome.i18n.getMessage('howTo');return}
  const k=kind(r.path);
  $('result').textContent=k==='PROJECT'?chrome.i18n.getMessage('foundProject'):k==='CHAT'?chrome.i18n.getMessage('foundChat'):r.error?chrome.i18n.getMessage('failed'):chrome.i18n.getMessage('searchTitle');
  if(k==='PROJECT'){
    $('pid').textContent=r.path.split('/')[2];
    $('result').className='ok';
  }
  const msg=[labels[r.error],labels[r.reason],labels[r.fallback]];
  if(r.closed)msg.push(chrome.i18n.getMessage('closedTab'));
  else if(r.actual && k!=='HOME' && r.complete)msg.push(kind(r.actual)==='UNKNOWN'?chrome.i18n.getMessage('unknownDest'):equal(r)?chrome.i18n.getMessage('matched'):chrome.i18n.getMessage('mismatch'));
  else if(!r.error && !r.complete)msg.push(chrome.i18n.getMessage('loading'));
  $('details').textContent=msg.filter(Boolean).join(' ');
  $('request').textContent=url(r.path);
  $('actual').textContent=url(r.actual);
  if(r.time)$('when').textContent=chrome.i18n.getMessage('elapsed',String(r.time));
  $('meta').textContent=[r.source,chrome.i18n.getMessage('depth')+r.depth,r.hint?chrome.i18n.getMessage('hint'):'',r.reason,r.error,r.fallback].filter(Boolean).join(' · ');
}
async function refresh(){
  const old=$('list').value,follow=!old||old===logs[0]?.id;
  logs=(await chrome.storage.session.get('logs')).logs||[];
  $('list').replaceChildren(...logs.map((r,i)=>new Option((i===0?chrome.i18n.getMessage('latest'):'')+new Date(r.at).toLocaleTimeString(chrome.i18n.getUILanguage())+'　'+r.event+'　'+kind(r.path),r.id)));
  if(!follow && logs.some(x=>x.id===old))$('list').value=old;
  show();
}
$('list').onchange=()=>{show();$('manual').hidden=true;$('status').textContent=''};
$('clear').onclick=async()=>{await chrome.runtime.sendMessage({clear:true});$('manual').value='';$('manual').hidden=true;$('status').textContent='';refresh()};
$('copy').onclick=async()=>{
  const value=share(selected);
  try{await navigator.clipboard.writeText(value);$('status').textContent=chrome.i18n.getMessage('copied')}
  catch{$('manual').hidden=false;$('manual').value=value;$('manual').select();$('status').textContent=chrome.i18n.getMessage('copyHint')}
};
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='session' && changes.logs)refresh()});
refresh();
