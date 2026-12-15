// Run locally with Node.js: node test.cjs
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const handlers={}, opened=[], side={}, origin='https://chatgpt.com';
const uid='12345678-1111-2222-3333-abcdefabcdef', path='/c/'+uid;
let worker;
class Element {
  constructor(){this.dataset={};this.children=[];this.textContent='会話';this.parentElement=side;this.attrs={};}
  closest(q){return q.startsWith('aside')?side:q==='a[href]'&&this.attrs.href?this:null}
  matches(){return true}
  hasAttribute(k){return k in this.attrs}
  getAttribute(k){return this.attrs[k]}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  dispatchEvent(e){handlers[e.type]({target:this})}
}
const sender={id:'test',origin,frameId:0,tab:{id:3,windowId:9}};
let records={};
const context=vm.createContext({crypto:require('node:crypto'),setTimeout:()=>{},console,Element,URL,location:{origin},window:{addEventListener:(k,h)=>handlers[k]=h},
  CustomEvent:class{constructor(type){this.type=type}},chrome:{storage:{session:{get:async()=>records,set:async o=>{records=o}}},runtime:{id:'test',onMessage:{addListener:h=>worker=h},
  sendMessage:m=>new Promise(r=>worker(m,sender,r))},tabs:{create:async o=>opened.push(o)}}});
for(const file of ['worker.js','resolve.js','click.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),context);
function test(el, options, expected){
 const before=opened.length;
 let stopped=false;
 const e={target:el,isTrusted:true,type:'click',ctrlKey:true,button:0,shiftKey:false,
 preventDefault(){},stopImmediatePropagation(){stopped=true},...options};
 handlers[e.type](e);
 assert.equal(stopped,!!expected);
 assert.equal(opened.length-before,expected?1:0);
 if(expected){assert.equal(opened.at(-1).url,origin+expected);assert.equal(opened.at(-1).active,e.shiftKey)}
}
const row=new Element();
row.__reactFiber$test={return:{memoizedProps:{conversation:{id:uid}}}};
test(row,{},path);
test(row,{ctrlKey:false});
test(row,{shiftKey:true},path);
test(row,{type:'auxclick',button:1,ctrlKey:false},path);
test(row,{type:'auxclick',button:2});
test(row,{isTrusted:false});
const direct=new Element();direct.dataset.conversationId=uid;
test(direct,{},path);
const anchor=new Element();anchor.pathname='/g/g-p-123'+path;anchor.attrs.href=anchor.pathname+'?x=1';
test(anchor,{},anchor.pathname);
for(const value of ['https://example.org'+path,'//example.org'+path,path+'?bad',path+'/other','/settings'])
 worker({path:value},sender,ok=>assert.equal(ok,false));
assert.equal(opened.length,5);
console.log('All simulated events and URL validation tests passed');
const wrapped=new Element();
wrapped.__reactFiber$test={memoizedProps:{item:{data:{conversation:{id:uid}}}}};
test(wrapped,{},path);
const keyed=new Element();
keyed.__reactFiber$test={key:uid,sibling:{}};
test(keyed,{},path);
context.chrome.tabs.sendMessage=async (id,m)=>{assert.equal(m.ptoFind.title,'テスト');return true};
context.chrome.tabs.create=async o=>{opened.push(o);return {id:10}};
worker({target:{title:'テスト',group:'PR'},active:false},{...sender,url:origin+path+'?q=private'},ok=>assert.equal(ok,true));
assert.equal(opened.at(-1).url,origin+'/');
assert.equal(opened.at(-1).active,false);
console.log('Nested, keyed and tab handoff checks passed');

const proj=new Element();
proj.textContent='Demo Project';
proj.__reactFiber$test={memoizedProps:{project:{gizmo:{id:'g-p-123abcd',display:{name:'Demo Project'}}},conversationId:uid}};
test(proj,{},'/g/g-p-123abcd/project');
test(proj,{type:'keydown',key:'Enter'},'/g/g-p-123abcd/project');
test(proj,{type:'keydown',key:'Enter',ctrlKey:false});
test(proj,{ctrlKey:false});
const child=new Element();
child.textContent='Sample chat';
child.__reactFiber$test={memoizedProps:{conversation:{title:child.textContent,id:uid}},return:proj.__reactFiber$test};
test(child,{},path);
context.location.pathname=path;
context.ptoTarget=()=>({title:'テスト',group:''});
const stale=new Element();
stale.textContent='Demo Project';
stale.__reactFiber$test={memoizedProps:{conversationId:uid}};
test(stale,{},'/');
console.log('Project, Ctrl+Enter, child and stale current URL tests passed');

setImmediate(()=>{
 assert.ok(records.logs.length);
 assert.equal(records.logs[0].reason,'CURRENT_REJECTED');
 assert.equal(records.logs[0].path,'/');
 assert.ok(records.logs.some(r=>r.path==='/g/g-p-123abcd/project' && r.source==='React'));
 assert.ok(!JSON.stringify(records).includes('Sample'));
 console.log('Session records and exclusions OK');
});
