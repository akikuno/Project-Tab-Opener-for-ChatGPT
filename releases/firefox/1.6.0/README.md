# Project-Tab-Opener-1.6.0-Firefox-unsigned | Mozilla review
1. Use Windows x64 with CPython 3.12.16 (tested). Install Python 3.12 from python.org with the Python launcher and standard library including zlib. No pip packages, Node, network access during build or browser login are required.
2. Extract the source ZIP to an empty writable directory. Open PowerShell in the directory containing build.py.
3. Run `py -3.12 build.py` (or `python build.py` with Python 3.12 on PATH).
4. Output: dist/Project-Tab-Opener-1.6.0-Firefox-unsigned.zip
5. Run `Get-FileHash dist/Project-Tab-Opener-1.6.0-Firefox-unsigned.zip -Algorithm SHA256`. Expected unsigned SHA256: d65e85355614104e5c7607e292281fe62fafeec0bbc5f41589f48d11957389e2. Compare extracted files if compression differs. Mozilla signatures are not included.

The Firefox-only build reads the five plain JavaScript files at the root and Firefox assets. It updates locale strings and the manifest, then copies the scripts without bundling or minification.
