// Isolated content script. Title and project hints live only during the handoff.
(() => {
  const roots='aside,nav,#stage-slideover-sidebar,[data-sidebar="sidebar"],[data-testid="sidebar"],[role="navigation"],[role="tree"],[class*="sidebar-container" i],[class*="sidebar-content" i],#sidebar';
  const exclude='main,form,textarea,input,[contenteditable=true],[role=menu],[role=menuitem],[role=dialog],a[href]:not([href*="/c/"]),[aria-haspopup=menu]';
  const dockUi='pd-control,pd-folder,pd-create,pd-extra,pd-preview,pd-undo-toast,[data-pd-menu],[data-pd-tree]';
  const clean=s=>s?.replace(/\s+/g,' ').trim() || '';
  const label=n=>clean(n?.textContent);
  function leaf(n) {
    if (!n) return '';
    const w=document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    for(let t;(t=w.nextNode());) {
      if(clean(t.data) && !t.parentElement.closest('svg,script,style,[aria-hidden=true]')) return clean(t.data);
    }
    return '';
  }
  // Find the header immediately before the group of conversation rows.
  function header(el,side) {
    for(let n=el;n && n!==side;n=n.parentElement) {
      if(n.getAttribute('role')==='group' || n.matches('ul,ol') ||
          (n.children.length>=2 && n.children[0].contains(el) && n.children[1].querySelector('[role=button],button,a'))) {
        const h=n.previousElementSibling;
        if(h && h.querySelectorAll('button,a,[role=button]').length<=4 && leaf(h)) return leaf(h);
      }
      const prev=n.previousElementSibling;
      if(prev && n.children.length>1 && label(n)!==label(el) &&
         prev.querySelectorAll('button,[role=button],a').length<=4 &&
         (prev.querySelector('svg') || prev.matches('button,[role=button]')) && leaf(prev)) return leaf(prev);
      if(prev && (prev.matches('[aria-expanded=true]') || prev.querySelector('[aria-expanded=true]'))) return leaf(prev);
    }
    return '';
  }
  function mainButton(owner) {
    return [...owner.querySelectorAll('button,[role=button]')].find(b=>!b.closest(dockUi) && b.textContent.trim());
  }
  globalThis.ptoTarget=(el,side)=>{
    if (!side || el.closest(exclude)) return;
    const owner=el.closest('[data-app-action-sidebar-project-id]');
    const control=el.closest('button,[role=button]');
    if(owner && side.contains(owner) && control && owner.contains(control) &&
       !owner.querySelector('a[href*="/c/"]') && control!==mainButton(owner)) return;
    const title=leaf(el)||label(el);
    if (!title || title.length>512) return;
    const group=el.closest('[aria-expanded]') ? '' : header(el,side);
    // Same-named rows here: the new tab must never pick one of them on its own.
    const under=group.length<=512 && group!==title?group:'';
    const twin=!under && find(title).length>1;
    return {title,group:under,twin};
  };
  // Fallback matches are page-controlled. Validate the actual click target.
  function allowed(node) {
    if (!node.isConnected || node.closest('form,[aria-disabled=true],button:disabled,button[type=submit],a[download],'+dockUi)) return false;
    const a=node.closest('a');
    if (!a) return true;
    try {
      const u=new URL(a.href);
      return u.origin==='https://chatgpt.com' && !u.username && !u.password &&
        !u.search && !u.hash && /^(?:\/g\/[a-z0-9_-]+)?\/c\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/?$/i.test(u.pathname);
    } catch {return false}
  }
  function find(title) {
    const result=new Set();
    for(const root of document.querySelectorAll(roots)) {
      if(root.closest(exclude)) continue;
      const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      for(let t;(t=w.nextNode());) {
        if(clean(t.data)!==title) continue;
        const n=t.parentElement;
        if(!n || !allowed(n) || n.closest(exclude+',svg,script,style,[hidden],[aria-hidden=true]') ||
           !n.getClientRects().length || getComputedStyle(n).visibility==='hidden') continue;
        result.add(n);
      }
    }
    return [...result];
  }
  let running=false;
  browser.runtime.onMessage.addListener((m,sender,reply)=>{
    if(sender.id!==browser.runtime.id || !m?.ptoFind || running) return;
    running=true;
    reply(true);
    const {title,group,twin}=m.ptoFind;
    const report=status=>{try{browser.runtime.sendMessage({report:status}).catch(()=>{})}catch{}};
    const interrupted=()=>{
      report('INTERRUPTED');
      globalThis.ptoNotice(browser.i18n.getMessage('manualOpen'));
    };
    const start=Date.now(), initial=location.href;
    let expanded=false, stable, since;
    const stop=()=>{running=false;clearInterval(timer)};
    const abort=ev=>{if(ev.isTrusted && running){stop();report('INTERRUPTED')}};
    for(const type of ['pointerdown','keydown']) window.addEventListener(type,abort,{once:true,capture:true});
    const timer=setInterval(()=>{
      if(location.href!==initial) return stop();
      const elapsed=Date.now()-start;
      const matches=find(title);
      if(elapsed>15000) {
        stop();
        report(matches.length>1?'DUPLICATE':matches.length?'GROUP_MISMATCH':'NOT_FOUND');
        globalThis.ptoNotice(matches.length>1?browser.i18n.getMessage('duplicates'):browser.i18n.getMessage('manualOpen'));
        return;
      }
      if(!matches.length && group && !expanded && elapsed>1200) {
        const heads=find(group);
        if(heads.length===1 && heads[0].closest('[aria-expanded=false]')) {
          expanded=true;
          heads[0].click();
        }
      }
      if(twin && matches.length && elapsed>1200) {
        stop();
        report('DUPLICATE');
        globalThis.ptoNotice(browser.i18n.getMessage('duplicates'));
        return;
      }
      if(twin || matches.length!==1 || document.readyState!=='complete') {stable=null;return}
      const node=matches[0];
      if(node!==stable){stable=node;since=Date.now();return}
      if(Date.now()-since<550) return;
      const actual=header(node,node.closest(roots));
      if(group && actual!==group) return;
      if(node.closest('button[type=submit]')) return;
      node.scrollIntoView({block:'center'});
      // A project button only toggles its list, even when already expanded.
      const owner=node.closest('[data-app-action-sidebar-project-id]');
      const id=owner?.getAttribute('data-app-action-sidebar-project-id');
      if(/^g-p-[a-z0-9_-]{1,200}$/i.test(id) && node.closest(roots)?.contains(owner) &&
         node.closest('button,[role=button]')===mainButton(owner) && !node.closest('a') && !owner.querySelector('a[href*="/c/"]')) {
        stop();
        if(!allowed(node) || location.href!==initial || location.origin!=='https://chatgpt.com') return interrupted();
        report('PROJECT_REQUESTED');
        return location.replace('https://chatgpt.com/g/'+id+'/project');
      }
      if(node.closest('[aria-expanded=true]')) {
        stop();
        report('EXPANDED');
        globalThis.ptoNotice(browser.i18n.getMessage('chooseChat',title));
        return;
      }
      stop();
      const dest=node.closest('button,[role=button],[role=treeitem],a,[tabindex]') || node;
      dest.focus?.({preventScroll:true});
      if(!allowed(node) || location.href!==initial) return interrupted();
      node.click();
      report('ROW_CLICKED');
      setTimeout(()=>{if(location.href===initial && !/\/c\//.test(initial)) globalThis.ptoNotice(browser.i18n.getMessage('missingChat',title))},3000);
    },300);
  });
})();
