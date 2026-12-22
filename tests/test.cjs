const version=process.env.PTO_VERSION || '1.5.0.6';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
async function run(platform){
  let listener,logs={},opens=[],events={};
  const origin='https://chatgpt.com',path='/g/g-p-private/project';
  const sender={id:'x',tab:{id:7,windowId:2},frameId:0,url:origin+'/'};
  if(platform==='Chrome')sender.origin=origin;
  const api={storage:{session:{get:async()=>logs,set:async d=>logs=d}},runtime:{id:'x',onMessage:{addListener:f=>listener=f},
    sendMessage:m=>new Promise(resolve=>listener(m,sender,resolve))},
    tabs:{create:async o=>{opens.push(o);return {id:20}},get:async()=>({url:origin+path+'?q=private',status:'complete'})}};
  class Element{
    constructor(control){this.control=control;this.origin=origin;this.pathname=path}
    closest(q){if(q.includes('pd-control'))return this.control?this:null;return q.startsWith('aside')||q==='a[href]'?this:null}
    removeAttribute(){}
    dispatchEvent(){}
    getAttribute(k){return k==='data-pto-path'?path:null}
  }
  const ctx=vm.createContext({console,URL,location:{origin,pathname:'/'},Element,CustomEvent:class{},crypto:require('node:crypto'),
    setTimeout:fn=>setImmediate(fn),window:{addEventListener:(k,h)=>events[k]=h},[platform==='Chrome'?'chrome':'browser']:api});
  for(const f of ['worker.js','click.js'])vm.runInContext(fs.readFileSync(__dirname+'/../releases/'+platform.toLowerCase()+'/'+version+'/'+f,'utf8'),ctx);
  const click=(t,control=false)=>events.click({type:'click',button:0,ctrlKey:true,isTrusted:true,timeStamp:t,target:new Element(control),preventDefault(){},stopImmediatePropagation(){}});
  click(50,true);assert.equal(opens.length,0);
  click(100);click(200);assert.equal(opens.length,1);
  click(1200);assert.equal(opens.length,2);
  assert.equal(opens[0].url,origin+path);
  for(let i=0;i<16;i++)await new Promise(setImmediate);
  assert.equal(logs.logsV2.length,2);
  assert.ok(logs.logsV2.every(x=>x.path==='PROJECT'&&x.actual==='PROJECT'&&x.samePath));
  assert.ok(!JSON.stringify(logs).includes('private'));
  listener({path},{...sender,url:'https://example.org/',origin:'https://example.org'},ok=>assert.equal(ok,false));
  assert.equal(opens.length,2);
  api.tabs.sendMessage=async()=>true;
  assert.equal(await api.runtime.sendMessage({target:{title:'private',group:''}}),true);
  assert.equal(opens[2].url,origin+'/');
  listener({report:'PROJECT_REQUESTED'},{...sender,tab:{id:20}},ok=>assert.equal(ok,true));
  for(let i=0;i<16;i++)await new Promise(setImmediate);
  assert.equal(logs.logsV2[0].fallback,'PROJECT_REQUESTED');
  assert.equal(logs.logsV2[0].actual,'PROJECT');
  assert.ok(!JSON.stringify(logs).includes('private'));
  console.log(platform,'PASS double click, Dock control, redaction, sender, fallback report');
}
(async()=>{for(const platform of ['Chrome','Firefox'])await run(platform)})().catch(e=>{console.error(e);process.exitCode=1});
