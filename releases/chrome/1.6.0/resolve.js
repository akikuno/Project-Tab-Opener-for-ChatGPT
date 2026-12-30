// Read only the clicked row and its nearest React owners. No network requests.
(() => {
  const uuid = '[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}';
  const id = new RegExp('^' + uuid + '$','i');
  const path = new RegExp('^(?:/g/[a-z0-9_-]+)?/c/(' + uuid + ')/?$','i');
  const marked = new RegExp('(?:conversation|chat|thread)[-_:](' + uuid + ')$','i');
  // Project Dock adds its own controls inside native rows. They must not change row boundaries.
  const dockUi = 'pd-control,pd-folder,pd-create,pd-extra,pd-preview,pd-undo-toast,[data-pd-menu],[data-pd-tree]';
  const native = (box, selector) => [...box.querySelectorAll(selector)].filter(x=>!x.closest(dockUi));
  function link(value) {
    if (typeof value !== 'string') return;
    try {
      const u = new URL(value, location.origin);
      if (u.origin === location.origin && (path.test(u.pathname) || /^\/g\/g-p-[a-z0-9_-]{1,200}\/project\/?$/i.test(u.pathname))) return u.pathname;
    } catch {}
  }
  function byId(value) {
    if (typeof value === 'string' && id.test(value)) return '/c/' + value;
  }
  function project(v) {
    if(typeof v==='string' && /^g-p-[a-z0-9_-]{1,200}$/i.test(v)) return '/g/'+v+'/project';
  }
  function projectRow(p,title) {
    for(const v of [p,p?.project,p?.gizmo,p?.item,p?.data,p?.node,p?.project?.gizmo]) {
      if(!v || typeof v!=='object') continue;
      if(![v.name,v.title,v.label,v.display?.name,v.gizmo?.display?.name].some(x=>typeof x==='string' && x.trim()===title)) continue;
      const result=project(v.id)||project(v.projectId)||project(v.gizmoId)||project(v.project_id)||project(v.gizmo_id)||project(v.gizmo?.id)||project(v.project?.id);
      if(result) return result;
    }
  }
  function props(p, title) {
    if (!p) return;
    const folder = projectRow(p,title);
    if(folder) return folder;
    if (p.title && typeof p.title==='string' && p.title.trim()!==title) return;
    const direct = link(p.href) || link(p.to) || link(p.to?.pathname) ||
      byId(p.conversationId) || byId(p.conversation_id) || byId(p.chatId) || byId(p.threadId);
    if (direct) return direct;
    for (const c of [p.conversation,p.chat,p.thread,p.item,p.node,p.data,p]) {
      if (!c || typeof c !== 'object') continue;
      if(typeof c.title==='string' && c.title.trim()!==title) continue;
      const explicit = byId(c.conversationId) || byId(c.conversation_id) || byId(c.chatId);
      if (explicit) return explicit;
      if (c === p.conversation || c === p.chat || c === p.thread ||
          (title && [c.title,c.label].some(t => typeof t === 'string' && t.trim() === title))) {
        const result = byId(c.id);
        if (result) return result;
      }
    }
  }
  function resolve(el, side, info) {
    const nodes = [];
    for (let n=el; n && n!==side && nodes.length<12; n=n.parentElement) {
      if (n.children.length>5 && n!==el) break;
      nodes.push(n);
      if (n.matches('a,button,li,[role="button"],[role="link"],[role="treeitem"],[data-sidebar="menu-button"]')) break;
    }
    for (const n of nodes) {
      const url = link(n.getAttribute('href')) || link(n.dataset.href) ||
        byId(n.dataset.conversationId) || byId(n.dataset.chatId) || byId(n.dataset.threadId) ||
        project(n.dataset.projectId) || project(n.dataset.gizmoId) || byId(marked.exec(n.dataset.testid)?.[1]) || byId(marked.exec(n.id)?.[1]);
      if (url) {info.source='DOM';return url;}
      if (n.hasAttribute('href')) return;
    }
    const owner = el.closest('[data-app-action-sidebar-project-id]');
    const button = el.closest('button,[role=button]');
    // Padding and containers with chat links still need React's row information.
    if (owner && side?.contains(owner) && button && owner.contains(button) && !owner.querySelector('a[href*="/c/"]')) {
      const main = native(owner,'button,[role=button]').find(b=>b.textContent.trim());
      // A secondary control must not inherit a project from its React owners.
      if (button!==main) return;
      const url = project(owner.getAttribute('data-app-action-sidebar-project-id'));
      if (url) {info.source='DOM';return url;}
    }
    info.source='React';
    // Data owned by a container that also holds another row with this name does not identify the clicked row.
    const ambiguous = box => native(box,'*').filter(x=>!x.childElementCount && x.textContent.trim()===title).length>1;
    const outside = n => n instanceof Element && !nodes.includes(n);
    const row = nodes.at(-1);
    if (!row || row.getAttribute('aria-haspopup') === 'menu' && !row.textContent.trim()) return;
    const title = el.textContent.trim() || button?.textContent.trim() || '';
    // Resolve a named project before consulting any conversation props.
    for(const node of nodes){
      let f=node[Object.keys(node).find(k=>k.startsWith('__reactFiber$'))];
      for(let i=0; f && i<24 && f.stateNode!==side; i++,f=f.return) {
        const p=f.memoizedProps;
        info.depth=Math.max(info.depth,i+1);
        if(p?.project || p?.gizmo || p?.projectId || p?.gizmoId || project(f.key)) info.hint=true;
        const match=projectRow(p,title);
        if(match) return match;
        if(project(f.key) && (p?.title===title || p?.name===title || p?.label===title)) return project(f.key);
        if(outside(f.stateNode) && (native(f.stateNode,'button,a,[role=button]').length>4 || ambiguous(f.stateNode))) break;
      }
    }
    let candidate;
    // A keyed row can be wrapped in several components. Stop at the list boundary.
    function nested(v, depth=0) {
      if (!v || typeof v !== 'object' || depth>3 || Array.isArray(v)) return;
      for (const key of ['entry','value','record','item','data','node','conversation','chat','thread','model','metadata','payload']) {
        const sub=v[key];
        if (!sub || typeof sub !== 'object') continue;
        const hit=props(sub,title) || nested(sub,depth+1);
        if (hit) return hit;
      }
    }
    for (const n of nodes) {
      const keys = Object.keys(n);
      const own = props(n[keys.find(k=>k.startsWith('__reactProps$'))],title);
      if (own) return own;
      let f = n[keys.find(k=>k.startsWith('__reactFiber$'))];
      if (!f) continue;
      for (let i=0; f && i<24; i++, f=f.return) {
        if (f.stateNode === side) break;
        const list=f.memoizedProps?.conversations;
        if (Array.isArray(list) && title) {
          const matches=list.filter(c=>c?.title?.trim?.()===title);
          if (matches.length===1) return byId(matches[0].id);
          break;
        }
        if (f.memoizedProps?.items?.length>1) break;
        if (outside(f.stateNode) &&
            (native(f.stateNode,'button,[role="button"],a').length>3 || ambiguous(f.stateNode))) break;
        const result = props(f.memoizedProps,title) || nested(f.memoizedProps) || byId(marked.exec(f.key)?.[1]);
        if (result) return result;
        if (byId(f.key) && title && !candidate && (f.sibling || f.return?.child !== f)) candidate=byId(f.key);
      }
      break;
    }
    return candidate;
  }
  window.addEventListener('pto-resolve-v1', e=>{
    const side = e.target.closest('aside,nav,#stage-slideover-sidebar,[data-sidebar="sidebar"],[data-testid="sidebar"],[role="navigation"],[role="tree"],[class*="sidebar-container" i],[class*="sidebar-content" i],#sidebar');
    if (!side && !e.target.closest('[data-conversation-id],a[href*="/c/"]')) return;
    const info={source:'none',depth:0,hint:false};
    try {
    const result = resolve(e.target,side,info);
    // An inherited active conversation is not evidence for the clicked row.
    if (result && result.includes('/c/') && location.pathname?.split('/c/')[1]?.split('/')[0]===result.split('/c/')[1].split('/')[0] && !e.target.closest('a[href*="/c/"],[data-conversation-id]')) {info.reason='CURRENT_REJECTED';return;}
    if (result) e.target.setAttribute('data-pto-path',result);
    else info.reason=info.hint?'NO_NAME_ID_MATCH':info.depth?'NO_ID':'NO_REACT';
    } catch {info.reason='RESOLVER_ERROR'}
    finally {e.target.setAttribute('data-pto-info',JSON.stringify(info))}
  },true);
})();
