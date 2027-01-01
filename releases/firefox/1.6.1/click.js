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
  function projectHome() {
    const project=location.pathname?.match(/^\/g\/(g-p-[a-z0-9_-]{1,200})\/c\/[a-z0-9_-]+\/?$/i);
    return project && '/g/'+project[1]+'/project';
  }

  // Keep the control outside ChatGPT's title/menu trigger.
  let home;
  const headers='#page-header,header,[role=banner],[data-testid="page-header"]';
  const titles='[data-testid*="conversation-title"],[data-testid*="chat-title"],[data-testid*="project-title"],h1,button[aria-haspopup=menu],[role=button][aria-haspopup=menu]';
  function mountHome() {
    const path=projectHome();
    if(!path) {
      home?.remove();
      return;
    }
    const header=document.querySelector('#page-header') ||
      [...document.querySelectorAll(headers)].find(h=>!h.closest('aside,article,dialog,[role=dialog],nav') && h.getBoundingClientRect().top<100);
    if(!header) return;
    const trigger='button,a,[role=button],[aria-haspopup]';
    let anchor;
    for(const node of header.querySelectorAll(titles+',button,[role=button],a')) {
      if(!node.matches(titles) && !document.title.includes(node.textContent.trim())) continue;
      if(!node.textContent.trim() || node.closest('aside,[role=menu],dialog,[role=dialog]')) continue;
      const rect=node.getBoundingClientRect();
      if(!rect.width || rect.left>innerWidth*.6) continue;
      anchor=node.closest(trigger) || node;
      break;
    }
    // Some versions expose just the project icon and a plain title.
    anchor ||= header.querySelector('a[href="'+path+'"]');
    if(!anchor && header.id==='page-header') anchor=header.firstElementChild===home ? home.nextElementSibling : header.firstElementChild;
    if(!anchor || !header.contains(anchor) || anchor===header) {
      home?.remove();
      return;
    }
    // A menu trigger may live in a clipped block or column. Attach beside
    // its wrapper in the horizontal toolbar, never below the trigger.
    for(let item=anchor; item!==header; item=item.parentElement) {
      const row=getComputedStyle(item.parentElement);
      if(row.display.endsWith('flex') && row.flexDirection.startsWith('row') &&
         row.flexWrap==='nowrap') {
        anchor=item;
        break;
      }
    }
    if(!home) {
      home=document.createElement('span');
      home.id='pto-project-home';
      home.style.cssText='display:inline-flex;align-self:center;vertical-align:middle;flex:0 1 auto;min-width:35px;margin-inline:6px;pointer-events:auto';
      const root=home.attachShadow({mode:'open'});
      const style=document.createElement('style');
      style.textContent=`
        button{display:inline-flex;box-sizing:border-box;min-width:0;align-items:center;gap:5px;white-space:nowrap;
          color:inherit;font:500 13px/1.2 system-ui;cursor:pointer;height:32px;padding:0 10px;
          background:color-mix(in srgb,currentColor 5%,transparent);
          border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:9px}
        button:hover{background:color-mix(in srgb,currentColor 13%,transparent)}
        button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
        svg{flex:none}
        :host([compact]) span{display:none}
        :host([compact]) button{padding:0 7px}
        @media(max-width:760px){span{display:none}button{padding:0 7px}}
      `;
      const button=document.createElement('button');
      button.type='button';
      button.title=browser.i18n.getMessage('openProjectHome');
      button.setAttribute('aria-label',button.title);
      const label=document.createElement('span');
      label.textContent=browser.i18n.getMessage('projectHome');
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('width','19');
      svg.setAttribute('height','19');
      svg.setAttribute('viewBox','0 0 24 24');
      svg.setAttribute('aria-hidden','true');
      const icon=document.createElementNS(svg.namespaceURI,'path');
      icon.setAttribute('d','M3 12l7-6 3 2.5 M5 11v10h10v-8 M9 21v-5h3v5 M16 3h5v5 M21 3l-6 6');
      icon.setAttribute('fill','none');
      icon.setAttribute('stroke','currentColor');
      icon.setAttribute('stroke-width','1.7');
      icon.setAttribute('stroke-linejoin','round');
      icon.setAttribute('stroke-linecap','round');
      svg.append(icon);
      button.append(label,svg);
      root.append(style,button);
    }
    if(anchor.nextElementSibling!==home) anchor.after(home);
    // A narrow toolbar can coexist with a wide viewport (sidebar, split view).
    // Measure the full label before paint, including after a resize.
    home.removeAttribute('compact');
    const button=home.shadowRoot.querySelector('button');
    const rect=button.getBoundingClientRect();
    const title=anchor.getBoundingClientRect();
    if(button.scrollWidth>button.clientWidth || rect.right>header.getBoundingClientRect().right ||
       rect.top>=title.bottom || title.width<60) home.setAttribute('compact','');
  }
  if(typeof document!=='undefined') {
    let queued=false;
    function schedule() {
      if(queued) return;
      queued=true;
      requestAnimationFrame(()=>{queued=false;mountHome()});
    }
    // SPA navigation and header replacement, without scanning streaming messages.
    let previous='';
    new MutationObserver(records=>{
      if(previous!==location.pathname || (projectHome() && (!home?.isConnected ||
          records.some(r=>r.target.closest?.(headers))))) {
        previous=location.pathname;
        schedule();
      }
    }).observe(document,{childList:true,subtree:true});
    window.addEventListener('resize',schedule);
    window.addEventListener('popstate',schedule);
    window.addEventListener('pageshow',schedule);
    window.navigation?.addEventListener('currententrychange',schedule);
    schedule();
  }

  function titlePath(el,keyboard) {
    const path=projectHome();
    if(!path || el.closest('aside,[role=dialog],[role=menu],[role=menuitem]')) return;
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
    return path;
  }
  function handle(e) {
    const keyboard=e.type==='keydown';
    if(keyboard && (e.key!=='Enter' || e.repeat || e.isComposing || !(e.ctrlKey||e.metaKey))) return;
    const onHome=home && e.target===home;
    if (!e.isTrusted || e.altKey || !keyboard && !(e.type==='click' ? e.button===0 && (onHome||e.ctrlKey||e.metaKey) : e.button===1)) return;
    const el = e.target;
    if (!(el instanceof Element) || el.isContentEditable || el.closest('input,textarea,select,[role=textbox],[contenteditable=true]')) return;
    if (el.closest(dockUi)) return;
    const title=onHome ? projectHome() : titlePath(el,keyboard);
    if(onHome && !title) return;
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
      browser.runtime.sendMessage({path,target,active:e.shiftKey || !!(onHome && e.type==='click' && !e.ctrlKey && !e.metaKey),trace}).then(ok=>{
        if (!ok) globalThis.ptoNotice(browser.i18n.getMessage('openFail'));
      }).catch(()=>globalThis.ptoNotice(browser.i18n.getMessage('updated')));
    } catch { globalThis.ptoNotice(browser.i18n.getMessage('reloadPage')); }
  }
  window.addEventListener('keydown',handle,true);
  window.addEventListener('click',handle,true);
  window.addEventListener('auxclick',handle,true);
})();
