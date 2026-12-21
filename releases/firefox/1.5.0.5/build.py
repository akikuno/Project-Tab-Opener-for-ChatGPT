"""Build unsigned Chrome and Firefox archives using audited distribution assets."""
from pathlib import Path
import json, zipfile, hashlib
root=Path(__file__).resolve().parent
out=root/'dist'
out.mkdir(exist_ok=True)
keys='requestUrl actualUrl elapsed note typePROJECT typeCHAT typeHOME typeUNKNOWN typePENDING'.split()
translations={
 'en':['Requested type','Observed type','Observed type (~$value$ s)','Last 20 actions this session. No titles, messages, paths or project IDs.','Project','Chat','Home','Unknown','Pending'],
 'ja':['要求の種類','移動先の種類','移動先の種類（約$value$秒後）','このセッションの直近20件のみ保存します。タイトル、本文、URL、プロジェクトIDは記録しません。','プロジェクト','チャット','ホーム','不明','確認中'],
 'ko':['요청 유형','대상 유형','대상 유형 (약 $value$초 후)','현재 세션에서 최근 20건만 저장합니다. 제목, 본문, URL 및 프로젝트 ID는 기록하지 않습니다.','프로젝트','채팅','홈','알 수 없음','확인 중'],
 'zh_CN':['请求类型','目标类型','目标类型（约 $value$ 秒后）','仅保存本次会话的最近20次操作。不记录标题、正文、网址或项目 ID。','项目','聊天','首页','未知','检查中'],
 'zh_TW':['請求類型','目標類型','目標類型（約 $value$ 秒後）','僅保留此工作階段最近20次操作。不記錄標題、內文、網址或專案 ID。','專案','聊天','首頁','未知','檢查中']}
for platform in ['Firefox']:
    folder=root/platform
    def write(path,data):
        (folder/path).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
    m=json.loads((folder/'manifest.json').read_text(encoding='utf8'))
    m.pop('update_url',None)
    m['version']='1.5.0.4' if platform=='Chrome' else '1.5.0.5'
    m['content_security_policy']={'extension_pages':"default-src 'self'; script-src 'self'; object-src 'none'; style-src 'self' 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"}
    write('manifest.json',m)
    files=['manifest.json','popup.html','icon.png']
    if platform=='Firefox':files.extend(['install.js','guide.html','access-guide.js'])
    for locale,values in translations.items():
        path=f'_locales/{locale}/messages.json'
        messages=json.loads((folder/path).read_text(encoding='utf8'))
        for k,v in zip(keys,values,strict=True):messages.setdefault(k,{})['message']=v
        write(path,messages)
        files.append(path)
    for name in ['worker.js','click.js','fallback.js','popup.js','resolve.js']:
        src=(root/name).read_text(encoding='utf8')
        if platform=='Chrome':src=src.replace('browser.','chrome.')
        (folder/name).write_text(src,encoding='utf8',newline='\n')
        files.append(name)
    target=out/f'Project-Tab-Opener-{m["version"]}-{platform}-unsigned.zip'
    with zipfile.ZipFile(target,'w') as z:
        for file in sorted(files):
            z.writestr(zipfile.ZipInfo(file),(folder/file).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    print(target.name,hashlib.sha256(target.read_bytes()).hexdigest())
