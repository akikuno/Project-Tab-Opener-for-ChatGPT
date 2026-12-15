const origin='https://chatgpt.com';
const project=/^\/g\/(g-p-[a-z0-9_-]+)\/project\/?$/i;
const chat=/^(?:\/g\/[a-z0-9_-]+)?\/c\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/?$/i;
const safe=p=>typeof p==='string' && p.length<300 && (project.test(p)||chat.test(p));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let queue=Promise.resolve();
function update(fn){
  queue=queue.then(async()=>{
    const {logs=[]}=await chrome.storage.session.get('logs');
    await chrome.storage.session.set({logs:fn(logs).slice(0,20)});
  }).catch(()=>console.warn('PTO: SESSION_WRITE_FAILED'));
  return queue;
}
function patch(id,fields) {
  return update(logs=>logs.map(l=>l.id===id?{...l,...fields}:l));
}
function observed(url){
  if(!url)return 'UNKNOWN';
  try{
    const u=new URL(url);
    if(u.origin!==origin)return 'UNKNOWN';
    if(u.pathname==='/')return '/';
    return safe(u.pathname)?u.pathname:'OTHER';
  }catch{return 'UNKNOWN'}
}
async function monitor(id,tabId){
  for(const [delay,time] of [[1200,1],[2800,4],[6000,10],[10000,20]]){
    await wait(delay);
    try{
      const tab=await chrome.tabs.get(tabId);
      const actual=observed(tab.url);
      await patch(id,{actual,time,complete:tab.status==='complete'});
    }catch{await patch(id,{closed:true});return}
  }
}
async function handoff(id,tabId,target){
  for(let i=0;i<40;i++){
    try{if(await chrome.tabs.sendMessage(tabId,{ptoFind:target},{frameId:0}))return}catch{}
    await wait(250);
  }
  await patch(id,{fallback:'NO_RECEIVER'});
}
function pick(v,allowed,other=''){return allowed.includes(v)?v:other}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(sender.id!==chrome.runtime.id){reply(false);return}
  if(msg?.clear && !sender.tab && sender.url===chrome.runtime.getURL('popup.html')){
    update(()=>[]).then(()=>reply(true));return true;
  }
  if(!sender.tab || sender.frameId!==0 || sender.origin!==origin){reply(false);return}
  if(msg?.report){
    const fallback=pick(msg.report,['INTERRUPTED','DUPLICATE','GROUP_MISMATCH','NOT_FOUND','EXPANDED','ROW_CLICKED']);
    if(fallback)update(logs=>logs.map(l=>l.tab===sender.tab.id && l.path==='/' && Date.now()-l.at<60000?{...l,fallback}:l));
    reply(true);return;
  }
  const {path,target,trace={},active}=msg||{};
  const info=trace.info||{};
  const id=crypto.randomUUID();
  const fallback=!path && typeof target?.title==='string' && target.title.trim().length>0 && target.title.length<=512 && typeof target.group==='string' && target.group.length<=512;
  const dest=safe(path)?path:fallback?'/':null;
  const row={id,at:Date.now(),event:pick(trace.event,['ENTER','CLICK','MIDDLE'],'CLICK'),active:active===true,
    path:dest,source:pick(info.source,['React','DOM','HEADER_URL','none'],'none'),depth:Number.isInteger(info.depth)?Math.max(0,Math.min(24,info.depth)):0,hint:info.hint===true,
    reason:pick(info.reason,['CURRENT_REJECTED','NO_NAME_ID_MATCH','NO_ID','NO_REACT','RESOLVER_ERROR'],trace.info?'':'NO_BRIDGE'),
    error:pick(msg?.skip,['NO_TARGET','OTHER_LINK','TARGET_ERROR'],dest?'':'INVALID_PATH')};
  update(logs=>[row,...logs]);
  if(!dest||row.error){reply(false);return}
  chrome.tabs.create({url:origin+dest,active:row.active,windowId:sender.tab.windowId,openerTabId:sender.tab.id}).then(tab=>{
    reply(true);
    patch(id,{tab:tab.id});
    monitor(id,tab.id);
    if(fallback)handoff(id,tab.id,{title:target.title,group:target.group});
  },()=>{patch(id,{error:'CREATE_FAILED'});reply(false)});
  return true;
});
