"""Submit the tested artifact only to the configured existing CWS item."""
import os, time, json, re, urllib.request, zipfile
def submit():
    publisher, item = os.environ['PUBLISHER'], os.environ['ITEM']
    if not re.fullmatch(r'[A-Za-z0-9_-]+',publisher) or not re.fullmatch('[a-p]{32}',item):
        raise ValueError('Check CWS_PUBLISHER and CWS_ITEM')
    def request(op,data=None):
        base='https://chromewebstore.googleapis.com/'
        upload=op=='upload'
        url=base+('upload/' if upload else '')+f'v2/publishers/{publisher}/items/{item}:{op}'
        headers={'Authorization':'Bearer '+os.environ['ACCESS_TOKEN'],'Content-Type':'application/zip' if upload else 'application/json'}
        with urllib.request.urlopen(urllib.request.Request(url,data,headers),timeout=60) as response:
            return json.load(response)
    status=request('fetchStatus')
    published=status.get('publishedItemRevisionStatus',{}).get('state')
    submitted=status.get('submittedItemRevisionStatus',{}).get('state')
    print('Store API connected. Published:',published,'Submitted:',submitted)
    if os.environ.get('CHECK_ONLY','true')!='false':
        return
    if published!='PUBLISHED' or submitted in ('PENDING_REVIEW','STAGED'):
        raise RuntimeError('No active public version or review pending. No upload performed. Run again after publication.')
    package='dist/ProjectTabOpener.zip'
    with zipfile.ZipFile(package) as z:
        version=json.loads(z.read('manifest.json'))['version']
    with open(package,'rb') as f:
        response=request('upload',f.read())
    if response.get('crxVersion',version)!=version:
        raise RuntimeError('Unexpected version')
    state=response.get('uploadState')
    for i in range(48):
        if state not in ('IN_PROGRESS','UPLOAD_IN_PROGRESS'): break
        time.sleep(10)
        state=request('fetchStatus').get('lastAsyncUploadState','IN_PROGRESS')
    if state not in ('SUCCEEDED','UPLOAD_SUCCEEDED'):
        raise RuntimeError('Upload did not succeed: '+str(state))
    result=request('publish',b'{}')
    print('Publication requested for',version,result.get('state','Check dashboard'))
if __name__=='__main__': submit()
