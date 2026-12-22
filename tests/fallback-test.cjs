const version=process.env.PTO_VERSION || '1.5.0.6';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const origin='https://chatgpt.com', id='g-p-Test_1', project=origin+'/g/'+id+'/project';
const cases=[
  [{count:0}, ['NOT_FOUND'], 1],
  [{}, ['click','ROW_CLICKED']],
  [{count:2,id}, ['DUPLICATE'], 1],
  [{id,twin:true}, ['DUPLICATE'], 1],
  [{id,group:'Other'}, ['GROUP_MISMATCH'], 1],
  [{id}, ['PROJECT_REQUESTED',project]],
  [{id,expanded:true}, ['PROJECT_REQUESTED',project]],
  [{id,noExpanded:true}, ['PROJECT_REQUESTED',project]],
  [{id,iconBefore:true}, ['PROJECT_REQUESTED',project]],
  [{id,dockBefore:true}, ['PROJECT_REQUESTED',project]],
  [{id,padding:true}, ['click','ROW_CLICKED']],
  [{id,secondary:true,ownerChat:true}, ['click','ROW_CLICKED']],
  [{id,anchor:true}, ['click','ROW_CLICKED']],
  [{id,ownerChat:true}, ['click','ROW_CLICKED']],
  [{id,outside:true}, ['click','ROW_CLICKED']],
  [{id,secondary:true,expanded:true}, ['EXPANDED'], 1],
  [{id:'g-p-'+'a'.repeat(200)}, ['PROJECT_REQUESTED',origin+'/g/g-p-'+'a'.repeat(200)+'/project']],
  [{id:'g-p-'+'a'.repeat(201),expanded:true}, ['EXPANDED'], 1],
  [{id:'g-p-x/../../evil',expanded:true}, ['EXPANDED'], 1],
  [{id,origin:'https://example.org'}, ['INTERRUPTED'], 1],
  [{id,detachOnScroll:true}, ['INTERRUPTED'], 1],
  [{disableOnFocus:true}, ['INTERRUPTED'], 1],
  [{id,abort:'pointerdown'}, ['INTERRUPTED']],
  [{id,abort:'keydown'}, ['INTERRUPTED']]
];
for(const platform of ['chrome','firefox']){
  const script=fs.readFileSync(__dirname+'/../releases/'+platform+'/'+version+'/fallback.js','utf8');
  for(const [opts,expected,expectedNotices=0] of cases){
    let now=0, handler, timer;
    const actions=[], notices=[], events={}, title='Sample row';
    const button={textContent:title,closest:()=>null};
    const secondary={textContent:'More',closest:()=>null};
    const controls=[button,secondary];
    if(opts.iconBefore)controls.unshift({textContent:'  ',closest:()=>null});
    if(opts.dockBefore)controls.unshift({textContent:'Dock',closest:q=>q.includes('[data-pd-tree]')?root:null});
    const owner={getAttribute:()=>opts.id,contains:n=>controls.includes(n),
      querySelector:q=>q==='a[href*="/c/"]' && opts.ownerChat,
      querySelectorAll:q=>q==='button,[role=button]'?controls:[]};
    const root={closest:()=>null,contains:n=>!opts.outside && n===owner};
    const anchor={href:origin+'/c/11111111-2222-4333-8444-555555555555'};
    const nodes=Array.from({length:opts.count??1},()=>({
      isConnected:true,parentElement:root,children:[],matches:()=>false,
      closest(q){
        if(q.startsWith('aside'))return root;
        if(q==='[data-app-action-sidebar-project-id]' && opts.id)return owner;
        if(q==='[aria-expanded=true]' && opts.expanded)return this;
        if(q==='[aria-expanded]' && !opts.noExpanded)return this;
        if(q==='button,[role=button]' && !opts.padding)return opts.secondary?secondary:button;
        if(q==='a' && opts.anchor)return anchor;
        if(q.startsWith('form,') && this.disabled)return this;
        return null;
      },
      scrollIntoView(){if(opts.detachOnScroll)this.isConnected=false},
      focus(){if(opts.disableOnFocus)this.disabled=true},
      getAttribute:()=>null,getClientRects:()=>[1],click:()=>actions.push('click')
    }));
    const document={readyState:'complete',querySelectorAll:()=>[root],createTreeWalker:()=>{
      let i=0;return {nextNode:()=>i<nodes.length?{data:title,parentElement:nodes[i++]}:null};
    }};
    const api={i18n:{getMessage:key=>key},runtime:{id:'x',onMessage:{addListener:f=>handler=f},
      sendMessage:async m=>actions.push(m.report)}};
    const site=opts.origin||origin;
    const ctx={document,URL,location:{origin:site,href:site+'/',replace:url=>actions.push(url)},
      Date:{now:()=>now},NodeFilter:{SHOW_TEXT:4},getComputedStyle:()=>({visibility:'visible'}),
      window:{addEventListener:(type,fn)=>events[type]=fn},ptoNotice:m=>notices.push(m),setInterval:f=>timer=f,
      clearInterval:()=>timer=null,setTimeout:()=>{},[platform==='chrome'?'chrome':'browser']:api};
    vm.runInNewContext(script,ctx);
    if(nodes.length)assert.equal(ctx.ptoTarget(nodes[0],root)?.title,opts.secondary && !opts.ownerChat?undefined:title);
    handler({ptoFind:{title,group:opts.group||'',twin:opts.twin}},{id:'x'},ok=>assert.ok(ok));
    if(opts.abort)events[opts.abort]({isTrusted:true});
    while(timer && now<20000){now+=300;timer()}
    assert.deepEqual(actions,expected,JSON.stringify(opts));
    assert.equal(notices.length,expectedNotices);
    if(expected[0]==='INTERRUPTED' && !opts.abort)assert.deepEqual(notices,['manualOpen']);
  }
  console.log(platform,'PASS fallback',cases.length,'cases');
}
