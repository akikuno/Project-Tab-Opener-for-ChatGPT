const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const get=p=>fs.readFileSync(__dirname+'/'+p,'utf8');
let handler,store={},tab=0,fail=false;
const origin='https://chatgpt.com',path='/g/g-p-secret/project';
const sender={id:'x',origin,tab:{id:10},frameId:0};
const ctx={URL,console,crypto:require('node:crypto'),setTimeout:fn=>setImmediate(fn),
 chrome:{storage:{session:{get:async()=>store,set:async v=>store=v}},runtime:{id:'x',getURL:n=>'chrome-extension://x/'+n,onMessage:{addListener:h=>handler=h}},
 tabs:{create:async()=>{if(fail)throw Error('test');return {id:++tab}},get:async id=>({url:origin+(id===1?path:'/')+'?private=1',status:'complete'})}}};
vm.runInNewContext(get('worker.js'),ctx);
const send=(m,s=sender)=>new Promise(resolve=>handler(m,s,resolve));
const flush=async()=>{for(let i=0;i<9;i++)await new Promise(setImmediate)};
(async()=>{
 for(let i=0;i<2;i++)await send({path,trace:{event:'CLICK',info:{source:'DOM'}}});
 await flush();
 assert.equal(store.logs[1].actual,path);
 assert.equal(store.logs[0].actual,'/');
 assert.equal(store.logs[0].time,20);
 assert.ok(!JSON.stringify(store).includes('private'));
 const popup=get('popup.js').match(/const kind=[^]*?(?=const url=)/)[0];
 for(const [i,r] of store.logs.entries()){
   const out=vm.runInNewContext(popup+';share(r)',{r,chrome:{runtime:{getManifest:()=>({version:'1.5.0'})}}});
   assert.equal(JSON.parse(out).samePath,i===1);
   assert.ok(!out.includes('secret')&&!out.includes('https:')&&!out.includes(r.id));
 }
 fail=true;
 for(let i=0;i<21;i++)await send({path});
 await flush();
 assert.equal(store.logs.length,20);
 assert.equal(store.logs[0].error,'CREATE_FAILED');
 await send({clear:true},{id:'x',url:'chrome-extension://x/popup.html'});
 assert.equal(store.logs.length,0);
 console.log('Navigation, redaction, failure, retention and deletion passed');
})().catch(e=>{console.error(e);process.exitCode=1});
