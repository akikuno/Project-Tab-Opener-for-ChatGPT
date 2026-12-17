const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
for(const count of [0,1,2]){
 let now=0, handler, timer, clicks=0, notices=0;
 const root={closest:()=>null};
 const nodes=Array.from({length:count},()=>({
   parentElement:root,children:[],matches:()=>false,closest:q=>q.startsWith('aside')?root:null,
   scrollIntoView(){},getAttribute:()=>null,getClientRects:()=>[1],click:()=>clicks++
 }));
 const title='Sample chat';
 const document={readyState:'complete',querySelectorAll:()=>[root],createTreeWalker:()=>{
   let i=0;return {nextNode:()=>i<count?{data:title,parentElement:nodes[i++]}:null};
 }};
 const ctx={document,location:{href:'https://chatgpt.com/c/123'},Date:{now:()=>now},NodeFilter:{SHOW_TEXT:4},
  getComputedStyle:()=>({visibility:'visible'}),window:{addEventListener(){}},ptoNotice:()=>notices++,
  setInterval:f=>timer=f,clearInterval:()=>timer=null,setTimeout:()=>{},
  chrome:{i18n:{getMessage:key=>key},runtime:{id:'x',onMessage:{addListener:f=>handler=f}}}};
 vm.runInNewContext(fs.readFileSync(__dirname+'/fallback.js','utf8'),ctx);
 if(count)assert.equal(ctx.ptoTarget(nodes[0],root).title,title);
 handler({ptoFind:{title,group:''}},{id:'x'},ok=>assert.ok(ok));
 while(timer && now<20000){now+=300;timer()}
 assert.equal(clicks,count===1?1:0);
 assert.equal(notices,count===1?0:1);
}
console.log('Fallback 0/1/2 matches OK');
