"""Exercise both release scripts against a synthetic project chat in Chromium."""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / "releases"
version = os.environ.get("PTO_VERSION", "1.6.1")
chrome = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
fixture = """<!doctype html><meta charset="utf-8"><title>FigS2 STRING, GENEMANIA</title>
<style>body{background:black;color:white;font:600 18px system-ui}
header{display:flex;align-items:center;gap:10px}header button{background:none;
color:inherit;border:none;font:inherit;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
</style><header id="page-header"><span style="color:#00baff"><svg width="23" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 7l11-5 11 5-11 5zM6 10v5q6 5 12 0v-5M22 7v6"/></svg></span> ›
<button aria-haspopup="menu" onclick="window.menu=true">FigS2 STRING, GENEMANIA ⌄</button>
</header>"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=chrome)
    for platform in ("chrome", "firefox"):
        folder = root / platform / version
        assets = folder if platform == "chrome" else folder / "Firefox"
        messages = json.loads((assets / "_locales/ja/messages.json").read_text(encoding="utf8"))
        page = browser.new_page()
        page.route("**/*", lambda r: r.fulfill(content_type="text/html", body=fixture))
        page.goto("https://chatgpt.com/g/g-p-first/c/abc")
        page.evaluate("""messages=>{
          window.requests=[];
          window.chrome=window.browser={i18n:{getMessage:k=>messages[k].message},
            runtime:{sendMessage:async m=>{requests.push(m);return true}}};
        }""", messages)
        page.add_script_tag(path=folder / "click.js")
        home = page.get_by_role("button", name=messages["openProjectHome"]["message"])
        home.wait_for(timeout=3000)
        assert page.locator("#page-header > button").evaluate("b=>b.nextElementSibling.id") == "pto-project-home"
        if os.getenv("PTO_PREVIEW") and platform == "chrome":
            page.screenshot(path=os.environ["PTO_PREVIEW"], clip=dict(x=0,y=0,width=560,height=52))
        home.click()
        assert page.evaluate("requests.length===1 && requests[0].active && requests[0].path==='/g/g-p-first/project' && !window.menu")
        title = page.locator("#page-header > button")
        title.click()
        assert page.evaluate("window.menu && requests.length===1")
        page.evaluate("""()=>{history.pushState({},'','/g/g-p-next/c/xyz');
          document.querySelector('header').outerHTML='<header id="page-header"><h1>Next</h1></header>'}""")
        home.press("Enter")
        assert page.evaluate("requests.length===2 && requests[1].path==='/g/g-p-next/project'")
        page.set_viewport_size(dict(width=390,height=600))
        assert home.locator("span").is_hidden() and home.is_visible()
        page.evaluate("history.pushState({},'','/c/xyz')")
        home.wait_for(state="detached", timeout=2000)
        page.evaluate("history.pushState({},'','/g/g-p-third/c/xyz')")
        page.locator("h1").click(modifiers=["Control"])
        assert page.evaluate("requests.length===3 && !requests[2].active && requests[2].path==='/g/g-p-third/project'")
        # A title menu can be block-level inside a narrow, vertically stacked wrapper.
        page.set_viewport_size(dict(width=1200,height=600))
        page.evaluate("""()=>{
          history.pushState({},'','/g/g-p-fourth/c/xyz');
          document.body.style.zoom='1.3';
          document.querySelector('header').innerHTML=`
            <div style="display:flex;align-items:center;overflow:hidden;height:52px;min-width:0">
              <span style="margin:0 12px;color:deepskyblue">◇</span> ›
              <div style="display:flex;flex-direction:column;min-width:0;max-width:220px">
                <div><button style="display:block;height:36px;max-width:100%" aria-haspopup="menu">文章推敲と構成改善 ⌄</button></div>
              </div>
            </div><div style="margin-left:auto;flex:none">⋯</div>`;
        }""")
        home.wait_for(timeout=3000)
        for width in (1200,390,1200):
            page.set_viewport_size(dict(width=width,height=600))
            page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            if os.getenv("PTO_NESTED") and width==1200 and platform=="chrome":
                page.screenshot(path=os.environ["PTO_NESTED"],clip=dict(x=0,y=0,width=610,height=90))
            assert home.evaluate("""b=>{
              const rect=b.getBoundingClientRect(), title=document.querySelector('header button').getBoundingClientRect();
              const bounds=document.querySelector('header').getBoundingClientRect();
              return Math.abs((rect.top+rect.bottom-title.top-title.bottom)/2)<2 &&
                rect.left>=title.right && rect.right<=bounds.right && rect.top>=bounds.top && rect.bottom<=bounds.bottom &&
                [rect.left+4,rect.right-4].every(x=>[rect.top+5,rect.bottom-5].every(y=>
                  document.elementFromPoint(x,y)===b.getRootNode().host));
            }"""), f"Home clipped or wrapped at {width}px"
        home.click()
        assert page.evaluate("requests.length===4 && requests[3].path==='/g/g-p-fourth/project'")
        page.close()
        print(platform, "PASS project home")
    browser.close()
