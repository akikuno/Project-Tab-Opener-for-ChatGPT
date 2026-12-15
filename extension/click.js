(() => {
  globalThis.ptoNotice = function notice(message) {
    const box = document.createElement('div');
    box.setAttribute('role','status');
    box.textContent = message;
    box.style.cssText='position:fixed;bottom:32px;left:20px;z-index:2147483647;background:#292438;color:white;font:14px/1.6 system-ui;padding:12px 18px;border-radius:12px;max-width:85vw;box-shadow:0 4px 18px #0004;pointer-events:none';
    document.body.append(box);
    setTimeout(()=>box.remove(),4500);
  }
  function handle(e) {
    const keyboard=e.type==='keydown';
    if(keyboard && (e.key!=='Enter' || e.repeat || e.isComposing || !(e.ctrlKey||e.metaKey))) return;
    if (!e.isTrusted || e.altKey || !keyboard && !(e.type==='click' ? e.button===0 && (e.ctrlKey||e.metaKey) : e.button===1)) return;
    const el = e.target;
    if (!(el instanceof Element) || el.closest('main,textarea,input,[contenteditable="true"],[role="menu"],[role="menuitem"],[aria-haspopup="menu"],[role="dialog"]')) return;
    const side = el.closest('aside,nav,#stage-slideover-sidebar,[data-sidebar="sidebar"],[data-testid="sidebar"],[role="navigation"],[role="tree"],[class*="sidebar-container" i],[class*="sidebar-content" i],#sidebar');
    if (!side && !el.closest('[data-conversation-id],a[href*="/c/"]')) return;
    const event=keyboard?'ENTER':e.button===1?'MIDDLE':'CLICK';
    const trace={event,shift:e.shiftKey};
    function skip(reason) {
      try {chrome.runtime.sendMessage({skip:reason,trace}).catch(()=>{})}catch{}
    }
    const anchor = el.closest('a[href]');
    if (anchor && !anchor.pathname?.includes('/c/') && !/^\/g\/g-p-[\w-]+\/project\/?$/i.test(anchor.pathname)) return skip('OTHER_LINK');
    el.removeAttribute('data-pto-path');
    el.removeAttribute('data-pto-info');
    el.dispatchEvent(new CustomEvent('pto-resolve-v1',{bubbles:true}));
    const path = el.getAttribute('data-pto-path');
    el.removeAttribute('data-pto-path');
    try {trace.info=JSON.parse(el.getAttribute('data-pto-info')||'null')} catch {}
    el.removeAttribute('data-pto-info');
    let target;
    if (!path) {
      if (anchor || !el.textContent.trim()) return skip('NO_TARGET');
      try {target = globalThis.ptoTarget(el,side)} catch {return skip('TARGET_ERROR')}
      if (!target) return skip('NO_TARGET');
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      chrome.runtime.sendMessage({path,target,active:e.shiftKey,trace}).then(ok=>{
        if (!ok) globalThis.ptoNotice('タブを開けませんでした。ページを再読み込みしてください。');
      }).catch(()=>globalThis.ptoNotice('拡張機能の更新後はページを再読み込みしてください。'));
    } catch { globalThis.ptoNotice('ページを再読み込みしてください。'); }
  }
  window.addEventListener('keydown',handle,true);
  window.addEventListener('click',handle,true);
  window.addEventListener('auxclick',handle,true);
})();
