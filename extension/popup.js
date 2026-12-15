const $=k=>document.getElementById(k);
const labels={NO_TARGET:'行のタイトルを取得できませんでした。',OTHER_LINK:'対象外のリンクです。',TARGET_ERROR:'行の読み取りでエラーが発生しました。',INVALID_PATH:'未対応のURLです。',CREATE_FAILED:'Chromeがタブを作成できませんでした。',NO_BRIDGE:'画面の解析処理が応答しません。F5で再読み込みしてください。',CURRENT_REJECTED:'元の会話IDと同じため採用しませんでした。',NO_NAME_ID_MATCH:'プロジェクト情報はありますが、名前とIDの対応を確認できません。',NO_ID:'クリックした行に対象のIDが見つかりません。',NO_REACT:'リンクもReactの情報も見つかりません。',RESOLVER_ERROR:'画面の解析に失敗しました。',INTERRUPTED:'操作により検索を中止しました。',DUPLICATE:'同名の候補が複数あります。',GROUP_MISMATCH:'対象の行を確定できません。',NOT_FOUND:'サイドバーに対象がありません。',EXPANDED:'一覧は展開済みです。',ROW_CLICKED:'一致した行をクリックしました。',NO_RECEIVER:'新しいタブの拡張機能が応答しません。'};
const kind=p=>!p?'PENDING':p==='/'?'HOME':p.includes('/c/')?'CHAT':p.endsWith('/project')||p.endsWith('/project/')?'PROJECT':'UNKNOWN';
const equal=r=>!!r.path && r.path.replace(/\/$/,'')===r.actual?.replace(/\/$/,'');
function share(r){
  const {event,active,source,depth,hint,reason,error,fallback,time,complete,closed}=r;
  return JSON.stringify({version:'1.3.1',event,active,source,depth,hint,reason,error,fallback,request:kind(r.path),observed:kind(r.actual),samePath:equal(r),seconds:time,complete,closed},null,2);
}
const url=p=>p?.startsWith('/')?'https://chatgpt.com'+p:p?'対象外または確認不可':'—';
let logs=[],selected;
function show(){
  const r=selected=logs.find(x=>x.id===$('list').value);
  $('copy').disabled=$('clear').disabled=!r;
  for(const k of ['pid','details','request','actual','meta'])$(k).textContent='';
  $('result').className='';
  $('when').textContent='確認したURL';
  if(!r){$('result').textContent='記録がありません';$('details').textContent='ChatGPTを再読み込みし、サイドバーの文字をCtrl＋クリックしてください。';return}
  const k=kind(r.path);
  $('result').textContent=k==='PROJECT'?'プロジェクトID取得成功':k==='CHAT'?'会話IDを取得（会話への移動）':r.error?'操作を処理できませんでした':'ID未取得・タイトル検索';
  if(k==='PROJECT'){
    $('pid').textContent=r.path.split('/')[2];
    $('result').className='ok';
  }
  const msg=[labels[r.error],labels[r.reason],labels[r.fallback]];
  if(r.closed)msg.push('タブの追跡を終了しました。');
  else if(r.actual && k!=='HOME' && r.complete)msg.push(kind(r.actual)==='UNKNOWN'?'移動先を確認できません。':equal(r)?'要求と移動先のURLが一致しました。':'要求と移動先のURLが異なります。');
  else if(!r.error && !r.complete)msg.push('読み込み確認中…');
  $('details').textContent=msg.filter(Boolean).join(' ');
  $('request').textContent=url(r.path);
  $('actual').textContent=url(r.actual);
  if(r.time)$('when').textContent='確認したURL（約'+r.time+'秒後）';
  $('meta').textContent=[r.source,'React階層 '+r.depth,r.hint?'プロジェクト情報あり':'',r.reason,r.error,r.fallback].filter(Boolean).join(' · ');
}
async function refresh(){
  const old=$('list').value,follow=!old||old===logs[0]?.id;
  logs=(await chrome.storage.session.get('logs')).logs||[];
  $('list').replaceChildren(...logs.map((r,i)=>new Option((i===0?'最新　':'')+new Date(r.at).toLocaleTimeString('ja-JP')+'　'+r.event+'　'+kind(r.path),r.id)));
  if(!follow && logs.some(x=>x.id===old))$('list').value=old;
  show();
}
$('list').onchange=()=>{show();$('manual').hidden=true;$('status').textContent=''};
$('clear').onclick=async()=>{await chrome.runtime.sendMessage({clear:true});$('manual').value='';$('manual').hidden=true;$('status').textContent='';refresh()};
$('copy').onclick=async()=>{
  const value=share(selected);
  try{await navigator.clipboard.writeText(value);$('status').textContent='IDとURLを除いた診断情報をコピーしました。'}
  catch{$('manual').hidden=false;$('manual').value=value;$('manual').select();$('status').textContent='Ctrl＋Cでコピーしてください。'}
};
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='session' && changes.logs)refresh()});
refresh();
