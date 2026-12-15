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
  *{box-sizing:border-box}body{background:#f4f4fa;color:#211f40;font:22px system-ui;margin:0;padding:78px 70px}
  h1{font:700 42px system-ui;margin:0 0 20px}h2{font-size:34px;margin:0 0 55px}strong{color:#5245af}aside{width:580px;background:white;padding:24px;border-radius:22px;box-shadow:0 10px 45px #3c326613}
  button,a{display:block;text-decoration:none;text-align:left;font:24px system-ui;padding:18px 26px;border:0;border-radius:12px;background:#eae7ff;color:#453697;width:100%}a{background:white;color:#333052;padding-left:62px}
  p{margin:34px 0}small{font-size:17px;color:#635d79}kbd{border:1px solid #b6b2ce;border-bottom-width:3px;border-radius:8px;background:white;font:600 21px system-ui;padding:4px 12px}
  </style><h1>Project Tab Opener <strong>for ChatGPT</strong></h1><h2>今の会話を残して、別のタブへ。</h2>
  <aside><button data-project-id="g-p-00000000000000000000000000000001">▣　サンプルプロジェクト</button><a href="${chat}">ミーティングの準備</a><a href="${chat}">アイデアノート</a></aside>
  <p><kbd>Ctrl</kbd> ＋ クリック　新しいタブで開く</p>
  <p><kbd>Ctrl</kbd> ＋ <kbd>Shift</kbd> ＋ クリック　開いて移動</p>
  <small>操作例（サンプルデータ）　｜　右は拡張機能の診断画面</small></html>`}));
  const page=await browser.newPage();
  await page.goto('https://chatgpt.com/');
  for(const [locator,url,options] of [[page.getByText('ミーティングの準備'),chat,{button:'middle'}],[page.getByRole('button'),project,{modifiers:['Control']}]]) {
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
  const image=await popup.locator('body').screenshot();
  await page.evaluate(data=>{
    const img=document.createElement('img');
    img.src='data:image/png;base64,'+data;
    img.style='position:absolute;right:55px;top:135px;width:408px;border-radius:12px;box-shadow:0 15px 55px #22194c30';
    document.body.appendChild(img);
    return img.decode();
  },image.toString('base64'));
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
