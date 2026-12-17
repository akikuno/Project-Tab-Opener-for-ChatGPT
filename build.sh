set -euo pipefail
mkdir -p dist
for file in extension/*.js; do node --check "$file"; done
for test in extension/*.cjs; do node "$test"; done
python3 - <<'PY'
import json, os, zipfile, pathlib
root=pathlib.Path('extension')
m=json.loads((root/'manifest.json').read_text())
n=int(os.getenv('GITHUB_RUN_NUMBER',1))
assert 0<n<65536
m['version']+='.'+str(n)
with zipfile.ZipFile('dist/ProjectTabOpener.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.writestr('manifest.json',json.dumps(m,ensure_ascii=False,indent=2))
    for name in ('icon.png','popup.html','popup.js','worker.js','resolve.js','fallback.js','click.js'):
        z.write(root/name,name)
    for file in sorted(root.glob('_locales/*/messages.json')):
        z.write(file,file.relative_to(root))
print('Chrome package',m['version'])
PY
cp extension/icon.png store/tile.png store/listing.md dist/
cp -r store/listings dist/

