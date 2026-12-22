(() => {
  // Controls that Project Dock adds to the page are not ChatGPT rows.
  const dockUi='pd-control,pd-folder,pd-create,pd-extra,pd-preview,pd-undo-toast,[data-pd-menu],[data-pd-tree]';
  let last={path:'',at:-Infinity};
  globalThis.ptoNotice = function notice(message) {
    const box = document.createElement('div');
    box.setAttribute('role','status');
    box.textContent = message;
    box.style.cssText='position:fixed;bottom:32px;left:20px;z-index:2147483647;background:#292438;color:white;font:14px/1.6 system-ui;padding:12px 18px;border-radius:12px;max-width:85vw;box-shadow:0 4px 18px #0004;pointer-events:none';
    document.body.append(box);
    setTimeout(()=>box.remove(),4500);
  }
  function titlePath(el,keyboard) {
    const project=location.pathname?.match(/^\/g\/(g-p-[a-z0-9_-]{1,200})\/c\/[a-z0-9_-]+\/?$/i);
    if(!project || el.closest('aside,[role=dialog],[role=menu],[role=menuitem]')) return;
    if(keyboard && (el===document.body || el===document.documentElement)) {
      el=document.querySelector('header :hover:is(button,[role=button],a,h1), #page-header :hover:is(button,[role=button],a,h1), [data-testid*="title"]:hover');
      if(!el) return;
    }
    const label=el.closest('button,a,[role=button],[aria-haspopup],h1,[data-testid*="title"],[tabindex]') || el;
    const rect=label.getBoundingClientRect();
    if(rect.top< -8 || rect.top>100 || rect.height>100 || !rect.width) return;
    const text=(label.textContent||'').trim();
    const match=text && document.title.includes(text);
    const named=label.closest('[data-testid*="conversation-title"],[data-testid*="chat-title"],[data-testid*="project-title"]');
    const header=label.closest('header,#page-header,[role=banner],[data-testid*="header"]');
    if(!named && !match && !(header && text && label.matches('h1,[aria-haspopup=menu]') && rect.left<innerWidth*.6)) return;
    return '/g/'+project[1]+'/project';
  }
  function handle(e) {
    const keyboard=e.type==='keydown';
    if(keyboard && (e.key!=='Enter' || e.repeat || e.isComposing || !(e.ctrlKey||e.metaKey))) return;
    if (!e.isTrusted || e.altKey || !keyboard && !(e.type==='click' ? e.button===0 && (e.ctrlKey||e.metaKey) : e.button===1)) return;
    const el = e.target;
    if (!(el instanceof Element) || el.isContentEditable || el.closest('input,textarea,select,[role=textbox],[contenteditable=true]')) return;
    if (el.closest(dockUi)) return;
    const title=titlePath(el,keyboard);
    if (!title && el.closest('main,textarea,input,[contenteditable="true"],[role="menu"],[role="menuitem"],[aria-haspopup="menu"],[role="dialog"]')) return;
    const side = el.closest('aside,nav,#stage-slideover-sidebar,[data-sidebar="sidebar"],[data-testid="sidebar"],[role="navigation"],[role="tree"],[class*="sidebar-container" i],[class*="sidebar-content" i],#sidebar');
    if (!title && !side && !el.closest('[data-conversation-id],a[href*="/c/"]')) return;
    const event=keyboard?'ENTER':e.button===1?'MIDDLE':'CLICK';
    const trace={event,shift:e.shiftKey};
    function skip(reason) {
      try {browser.runtime.sendMessage({skip:reason,trace}).catch(()=>{})}catch{}
    }
    let target,path=title;
    if(title) trace.info={source:'HEADER_URL',hint:true};
    else {
      const anchor = el.closest('a[href]');
      if (anchor && anchor.origin !== location.origin) return;
      if (anchor && !anchor.pathname?.includes('/c/') && !/^\/g\/g-p-[a-z0-9_-]{1,200}\/project\/?$/i.test(anchor.pathname)) return skip('OTHER_LINK');
      el.removeAttribute('data-pto-path');
      el.removeAttribute('data-pto-info');
      el.dispatchEvent(new CustomEvent('pto-resolve-v1',{bubbles:true}));
      path = el.getAttribute('data-pto-path');
      el.removeAttribute('data-pto-path');
      try {trace.info=JSON.parse(el.getAttribute('data-pto-info')||'null')} catch {}
      el.removeAttribute('data-pto-info');
      if (!path) {
        if (anchor || !el.textContent.trim()) return skip('NO_TARGET');
        try {target = globalThis.ptoTarget(el,side)} catch {return skip('TARGET_ERROR')}
        if (!target) return skip('NO_TARGET');
      }
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    // A fast double click (or key bounce) on the same item is one request.
    const same=path || JSON.stringify(target);
    if (same===last.path && e.timeStamp-last.at<600) {last.at=e.timeStamp;return}
    last={path:same,at:e.timeStamp};
    try {
      browser.runtime.sendMessage({path,target,active:e.shiftKey,trace}).then(ok=>{
        if (!ok) globalThis.ptoNotice(browser.i18n.getMessage('openFail'));
      }).catch(()=>globalThis.ptoNotice(browser.i18n.getMessage('updated')));
    } catch { globalThis.ptoNotice(browser.i18n.getMessage('reloadPage')); }
  }
  window.addEventListener('keydown',handle,true);
  window.addEventListener('click',handle,true);
  window.addEventListener('auxclick',handle,true);
})();
