"""Project rows in the ChatGPT sidebar (structure observed 2026-12-22) with Project Dock controls.

Usage: python tests/project-row.py [path/to/resolve.js]
Without a path, PTO_VERSION selects the Chrome release (default 1.5.0.6).
Synthetic names and IDs only; no network.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json, os

root = Path(__file__).resolve().parent.parent
version = os.environ.get('PTO_VERSION', '1.5.0.6')
script = Path(sys.argv[1] if len(sys.argv) > 1 else root / 'releases/chrome' / version / 'resolve.js').read_text(encoding='utf8')
chrome = os.environ.get('CHROME', r'C:\Program Files\Google\Chrome\Application\chrome.exe')

CHAT = '11111111-2222-4333-8444-555555555555'
HTML = '''<!doctype html><nav aria-label="Sidebar"><div role="list" id="list"></div></nav>'''

# Mirrors the observed DOM: listitem > div > div > div > div[project id] (role=group)
#   > div(row) > div > button[aria-expanded] ; Project Dock appends pd-control with two buttons.
BUILD = '''([projects, dock, attr, chat]) => {
  const list = document.getElementById('list');
  const fiber = (type, props, stateNode, ret) => ({type, memoizedProps: props, stateNode: stateNode || null, return: ret || null, key: null});
  for (const [name, pid] of projects) {
    const item = document.createElement('div'); item.setAttribute('role', 'listitem');
    const w1 = document.createElement('div'), w2 = document.createElement('div'), w3 = document.createElement('div');
    const group = document.createElement('div'); group.setAttribute('role', 'group');
    if (attr) group.setAttribute('data-app-action-sidebar-project-id', pid);
    const row = document.createElement('div'), inner = document.createElement('div');
    const button = document.createElement('button');
    button.setAttribute('aria-expanded', 'true'); button.setAttribute('data-interactive-row-button', '');
    const label = document.createElement('div'); label.textContent = name; button.append(label);
    inner.append(button); row.append(inner);
    const menu = document.createElement('button'); menu.setAttribute('aria-haspopup', 'menu'); row.append(menu);
    if (dock) { const c = document.createElement('pd-control'); c.append(document.createElement('button'), document.createElement('button')); row.append(c); }
    const extra = document.createElement('button'); extra.setAttribute('aria-label', 'more');
    group.append(row, extra);
    w3.append(group);
    const chats = document.createElement('div');
    if (chat) {
      const a = document.createElement('a'); a.href = '/g/' + pid + '/c/' + chat; a.textContent = 'Synthetic chat';
      chats.append(a);
    }
    for (let i = 0; i < 22; i++) chats.append(document.createElement('button'));
    w2.append(w3, chats); w1.append(w2); item.append(w1); list.append(item);
    // Fiber chain from the observed log: button, div, div, l, div[data-*], c, g, o{projectId,label}
    const o = fiber('o', {projectId: pid, label: name, isActive: false}, null, fiber('Primitive.span.Slot', {}));
    const g = fiber('g', {'data-app-action-sidebar-project-id': pid, onPress() {}}, null, o);
    const c = fiber('c', {'data-app-action-sidebar-project-id': pid, onPress() {}}, null, g);
    const d4 = fiber('div', {'data-app-action-sidebar-project-id': pid}, group, c);
    const l = fiber('l', {indentLevel: 0}, null, d4);
    const d2 = fiber('div', {className: 'x'}, row, l);
    const d1 = fiber('div', {className: 'x'}, inner, d2);
    const b = fiber('button', {type: 'button', 'aria-expanded': true}, button, d1);
    const t = fiber('div', {children: name}, label, b);
    label.__reactFiber$t = t; button.__reactFiber$t = b; row.__reactFiber$t = d2;
  }
}'''

RESOLVE = '''(name) => {
  const label = [...document.querySelectorAll('button[data-interactive-row-button] div')].find(x => x.textContent === name);
  label.dispatchEvent(new CustomEvent('pto-resolve-v1', {bubbles: true}));
  return {path: label.getAttribute('data-pto-path'), info: JSON.parse(label.getAttribute('data-pto-info') || 'null')};
}'''

CHAT_RESOLVE = '''() => {
  const a = document.querySelector('a[href*="/c/"]');
  a.dispatchEvent(new CustomEvent('pto-resolve-v1', {bubbles: true}));
  return a.getAttribute('data-pto-path');
}'''

CONTROLS = '''() => {
  const owner = document.querySelector('[role=group]');
  const main = owner.querySelector('button');
  const row = main.parentElement.parentElement;
  function resolve(el) {
    el.removeAttribute('data-pto-path');
    el.dispatchEvent(new CustomEvent('pto-resolve-v1', {bubbles: true}));
    return {path: el.getAttribute('data-pto-path'), source: JSON.parse(el.getAttribute('data-pto-info')).source};
  }
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  main.prepend(icon);
  const result = {mainIcon: resolve(icon)};
  main.removeAttribute('aria-expanded');
  result.noExpanded = resolve(main);
  main.setAttribute('aria-expanded', 'true');
  main.removeAttribute('data-interactive-row-button');
  result.noMarker = resolve(main);
  main.setAttribute('data-interactive-row-button', '');
  const before = document.createElement('button');
  before.append(icon.cloneNode());
  row.prepend(before);
  result.iconBefore = resolve(main);
  result.secondaryIcon = resolve(before.firstChild);
  before.remove();
  const roleButton = document.createElement('div');
  roleButton.setAttribute('role', 'button');
  roleButton.textContent = main.textContent;
  roleButton.__reactFiber$t = main.__reactFiber$t;
  main.replaceWith(roleButton);
  result.roleButton = resolve(roleButton);
  roleButton.replaceWith(main);
  result.padding = resolve(row);
  const dock = row.querySelector('pd-control');
  if (dock) {
    row.prepend(dock);
    dock.firstChild.textContent = 'Dock';
    result.dockBefore = resolve(main);
    dock.firstChild.textContent = '';
    row.append(dock);
  }
  const extra = owner.querySelector('button[aria-label=more]');
  extra.textContent = 'More';
  result.secondary = resolve(extra);
  extra.textContent = 'Alpha';
  extra.__reactFiber$t = main.__reactFiber$t;
  extra.setAttribute('data-interactive-row-button', '');
  extra.setAttribute('aria-expanded', 'false');
  result.sameNameSecondary = resolve(extra);
  extra.remove();
  const a = document.querySelector('a[href*="/c/"]');
  owner.append(a);
  result.withChat = resolve(main);
  result.chatLink = resolve(a);
  a.remove();
  main.replaceChildren(icon);
  result.iconOnly = resolve(icon);
  return result;
}'''

projects = [['Alpha', 'g-p-aaaa1111'], ['Beta', 'g-p-bbbb2222']]
results = {}
expected = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome, headless=True)
    for dock in (False, True):
        for attr in (True, False):
            page = browser.new_page()
            page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=HTML))
            page.goto('https://chatgpt.com/')
            page.add_script_tag(content=script)
            page.evaluate(BUILD, [projects, dock, attr, CHAT])
            for name, pid in projects:
                r = page.evaluate(RESOLVE, name)
                results[f'dock={dock} attr={attr} {name}'] = r
            results[f'dock={dock} attr={attr} chat'] = page.evaluate(CHAT_RESOLVE)
            for case, result in page.evaluate(CONTROLS).items():
                key = f'dock={dock} attr={attr} {case}'
                results[key] = result
                if case in ('secondary', 'sameNameSecondary', 'secondaryIcon', 'iconOnly'):
                    expected[key] = None
                elif case == 'chatLink':
                    expected[key] = {'path': f'/g/g-p-aaaa1111/c/{CHAT}', 'source': 'DOM'}
                else:
                    source = 'DOM' if attr and case not in ('padding', 'withChat') else 'React'
                    expected[key] = {'path': '/g/g-p-aaaa1111/project', 'source': source}
            page.close()
    browser.close()

failed = 0
for key, r in results.items():
    if key in expected:
        ok = r['path'] is None if expected[key] is None else r == expected[key]
    elif key.endswith('chat'):
        ok = r == f'/g/g-p-aaaa1111/c/{CHAT}'
    else:
        pid = dict(projects)[key.split()[-1]]
        source = 'DOM' if 'attr=True' in key else 'React'
        ok = r['path'] == f'/g/{pid}/project' and (r['info'] or {}).get('source') == source
    failed += not ok
    print('PASS' if ok else 'FAIL', key, json.dumps(r))
print(f'{len(results)-failed} passed, {failed} failed')
sys.exit(1 if failed else 0)
