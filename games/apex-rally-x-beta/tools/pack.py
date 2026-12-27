#!/usr/bin/env python3
# Writes src/files.js: the program files the loading bar counts, and what each graphics level downloads before the first stage.
# The level sizes come from tools/sizes.json, which is measured in a browser (see REMASTER.md). Run after changing any file:  python3 tools/pack.py
# Produced by Jack Orville Rose Jr
import os, json, glob
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(here)
skip = {'src/files.js', 'src/chooser.js'}
files = [f for f in sorted(glob.glob('src/*.js')) + sorted(glob.glob('vendor/**/*.js', recursive=True)) if f not in skip]
try: size = json.load(open('tools/sizes.json'))
except FileNotFoundError: size = dict(q=0, m=0, h=0, u=0, a=0)
open('src/files.js', 'w').write('// Written by tools/pack.py. Produced by Jack Orville Rose Jr\nexport const FILES = ' + json.dumps([[f, os.path.getsize(f)] for f in files], separators=(',', ':')) + ';\nexport const SIZE = ' + json.dumps(size, separators=(',', ':')) + ';\n')
print('files.js:', len(files), 'files', size)
