const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const dir=path.resolve('unpacked');
 const browser=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:1280,height:800},args:['--disable-extensions-except='+dir,'--load-extension='+dir]});
 try{
  const worker=browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker',{timeout:15000});
  const id=new URL(worker.url()).hostname;
  const project='/g/g-p-00000000000000000000000000000001/project';
  const chat='/c/11111111-1111-4111-8111-111111111111';
  // This fixture intercepts all requests. No account or real conversation is used.
  await browser.route('https://chatgpt.com/**',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><html lang="ja"><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{min-height:100vh;margin:0;background:linear-gradient(115deg,#f5f4ff,#dedbff);font:22px Arial,"Noto Sans CJK JP",sans-serif;color:#19172f}
  header{text-align:center;padding:40px 0 36px;color:#5345bc;font:bold 24px Arial}
  h1{font:700 56px "Noto Sans CJK JP";margin:10px 0 0;color:#19172f;letter-spacing:-2px}strong{color:#5542cc}
  section{margin:auto;width:1136px;height:494px;border-radius:23px;background:white;box-shadow:0 18px 38px #38277a22;overflow:hidden;position:relative}
  nav{display:flex;align-items:center;gap:9px;background:#e1e2ee;padding:12px 20px 0;height:76px;font-size:29px}
  nav div{display:flex;align-items:center;gap:13px;width:319px;padding:0 21px;height:64px;background:white;border-radius:16px 16px 0 0;font-size:23px}
  nav div+div{background:#5742ca;color:white;border-radius:14px;height:56px;margin:0 12px 6px 0;font-weight:bold}
  nav span{margin-left:auto;font-size:24px;font-weight:400}i{width:18px;height:18px;border:3px solid;border-radius:6px;transform:rotate(45deg)}
  aside{float:left;width:355px;background:#f7f7fa;padding:35px 18px;height:418px;border-right:1px solid #eee}
  button,a{display:block;color:#292637;text-decoration:none;background:none;border:none;font:inherit;line-height:58px;border-radius:12px;padding:0 20px;width:100%;text-align:left}
  button:before{content:'';display:inline-block;width:24px;height:19px;border:2px solid;border-radius:4px;margin-right:14px;vertical-align:middle;box-shadow:-3px -7px 0 -4px}button{font-weight:bold;margin-bottom:8px}a{padding-left:46px}a:first-of-type{background:#e7e7ed}a:last-of-type{background:#e9e4ff;box-shadow:inset 0 0 0 3px #5742ca;color:#4932be;font-weight:bold;margin-top:7px}
  main{margin-left:355px;padding:32px 48px;font-size:21px}h2{font-size:26px;margin:15px 0 14px}
  p{width:fit-content;margin:0 0 26px auto;background:#f1f1f4;border-radius:24px;padding:14px 23px}
  article{line-height:1.8;margin-left:36px}footer{margin-top:30px;padding:16px 21px;border-radius:35px;box-shadow:0 2px 8px #17173312;border:1px solid #ddd;color:#767681}
  svg{position:absolute;inset:0;pointer-events:none}
  label{position:absolute;left:105px;top:326px;background:#231c49;color:white;padding:11px 22px;border-radius:13px;font-weight:bold}
  address{text-align:center;margin-top:33px;font:22px "Noto Sans CJK JP";color:#383259}kbd{font:bold 21px Arial;background:white;border:1px solid #bcb7dc;border-bottom-width:3px;padding:4px 10px;border-radius:7px}
  </style><header>Project Tab Opener for ChatGPT<h1>今の会話を残して、<strong>新しいタブで開く</strong></h1></header>
  <section><nav><div><i></i>ミーティングの準備<span>×</span></div><div><i></i>アイデアノート<span>×</span></div>＋</nav>
  <aside><button data-project-id="g-p-00000000000000000000000000000001">企画プロジェクト</button><a href="${chat}">ミーティングの準備</a><a href="/c/22222222-2222-4222-8222-222222222222">アイデアノート</a></aside>
  <main><h2>ミーティングの準備</h2><p>明日の会議の議題を整理して。</p><article>次の順番で進めるのはどうでしょうか。<br>1.　前回の振り返り<br>2.　新しい企画の検討</article><footer>＋　 メッセージを入力</footer></main>
  <svg width="1136" height="494" viewBox="0 0 1136 494"><path d="M323 265 C420 260 318 115 440 88 M412 81 L440 88 L424 112" fill="none" stroke="#5943d5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M258 273 l8 51 12 -14 13 21 10 -6 -13 -21 19 -3Z" fill="#141129" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>
  <label>Ctrl ＋ クリック</label></section>
  <address><kbd>Ctrl</kbd> ＋ <kbd>Shift</kbd> ＋ クリックで、新しいタブに切り替え　｜　MacはCtrlの代わりに⌘</address></html>`}));
  const page=await browser.newPage();
  await page.goto('https://chatgpt.com/');
  for(const [locator,url,options] of [[page.locator('aside a').first(),chat,{button:'middle'}],[page.locator('aside a').last(),'/c/22222222-2222-4222-8222-222222222222',{modifiers:['Control']}],[page.getByRole('button'),project,{modifiers:['Control']}]]) {
    const pending=browser.waitForEvent('page',{timeout:10000});
    await locator.click(options);
    const tab=await pending;
    await tab.waitForURL('https://chatgpt.com'+url,{timeout:10000});
    assert.equal(page.url(),'https://chatgpt.com/');
  }
  const popup=await browser.newPage();
  await popup.goto('chrome-extension://'+id+'/popup.html');
  await popup.getByText('プロジェクトID取得成功').waitFor({timeout:8000});
  await popup.getByText('要求と移動先のURLが一致しました。',{exact:false}).waitFor({timeout:15000});
  await page.bringToFront();
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'dist/screenshot.png'});
  const source='https://chatgpt.com'+project.replace('/project','-sample')+chat;
  await page.route(source,route=>route.fulfill({contentType:'text/html',body:'<title>Sample title</title><main><header><button aria-haspopup="menu">Sample title</button><button>Share</button></header><textarea></textarea></main>'}));
  await page.goto(source);
  const title=page.getByText('Sample title',{exact:true}).filter({visible:true});
  for(const act of [()=>title.press('Control+Enter'),()=>title.click({modifiers:['Control']}),async()=>{await title.evaluate(el=>el.blur());await title.hover();await page.keyboard.press('Control+Enter')}]) {
    const next=browser.waitForEvent('page',{timeout:8000});
    await act();
    const tab=await next;
    await tab.waitForURL('https://chatgpt.com'+project.replace('/project','-sample/project'),{timeout:8000});
    assert.equal(page.url(),source);
  }
  const count=browser.pages().length;
  await page.locator('textarea').press('Control+Enter');
  await page.getByText('Share').press('Control+Enter');
  await title.click();
  assert.equal(browser.pages().length,count);
  console.log('Header URL, Ctrl+Enter, hover and Ctrl+click passed; composer and normal click preserved.');
  console.log('Chromium fixture passed: middle-click, Ctrl+click, source tab preserved, matching project URL in popup.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
