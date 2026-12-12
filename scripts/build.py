#!/usr/bin/env python3
"""Maak website en eenvoudige download uit dezelfde gecontroleerde publieksbron."""
from pathlib import Path
import shutil, zipfile, hashlib, subprocess, json
from release_metadata import VERSION_FIELDS, release_bytes
ROOT=Path(__file__).resolve().parents[1]
source=ROOT/'app';web=ROOT/'docs';dist=ROOT/'dist'
subprocess.run(['node',str(source/'App-iconen/controleer.cjs')],check=True)
# The imported Master contains the checked extension ZIP. Do not replace it
# with a separately developed extension or alter the app storage namespace.
if web.exists():shutil.rmtree(web)
shutil.copytree(source,web,ignore=shutil.ignore_patterns('.DS_Store'))
for name in VERSION_FIELDS:
 (web/name).write_bytes(release_bytes(name, (source/name).read_bytes()))
shutil.copyfile(web/'Begin hier.html',web/'index.html')
(web/'.nojekyll').touch()
dist.mkdir(exist_ok=True)
with zipfile.ZipFile(dist/'Werkplaats.zip','w',zipfile.ZIP_DEFLATED) as archive:
 def add(name,content):
  info=zipfile.ZipInfo(name,date_time=(2026,10,8,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;archive.writestr(info,content)
 add('Werkplaats/Begin hier.html',(ROOT/'release/launcher.html').read_bytes())
 add('Werkplaats/AGENTS.md',(ROOT/'release/AGENTS-download.md').read_bytes())
 add('Werkplaats/lees-dit-eerst.txt',(ROOT/'lees-dit-eerst.txt').read_bytes())
 add('Werkplaats/START-HIER.txt',(ROOT/'START-HIER.txt').read_bytes())
 appmaker=zipfile.ZipInfo('Werkplaats/Maak Werkplaats-app.command',date_time=(2026,10,8,0,0,0))
 appmaker.compress_type=zipfile.ZIP_DEFLATED;appmaker.external_attr=0o100755<<16
 archive.writestr(appmaker,(source/'App-iconen/Maak Werkplaats-app.command').read_bytes())
 for file in sorted((p for p in source.rglob('*') if p.is_file() and p.name!='.DS_Store'),
                    key=lambda p:p.relative_to(source).as_posix()):
  name=file.relative_to(source).as_posix()
  add('Werkplaats/Bestanden/'+name,(web/name).read_bytes())
with zipfile.ZipFile(dist/'Werkplaats.zip') as archive:assert archive.testzip() is None
sums=hashlib.sha256((dist/'Werkplaats.zip').read_bytes()).hexdigest()+'  Werkplaats.zip\n'
agenda=source/'Uitbreidingen/agenda-export'
if agenda.is_dir():
 version=json.loads((agenda/'uitbreiding.json').read_text())['version']
 agenda_name='Agenda-export-'+version+'.zip'
 with zipfile.ZipFile(dist/agenda_name,'w',zipfile.ZIP_DEFLATED) as archive:
  for file in sorted(agenda.iterdir()):
   if file.is_file():add('agenda-export/'+file.name,file.read_bytes())
 with zipfile.ZipFile(dist/agenda_name) as archive:assert archive.testzip() is None
 sums+=hashlib.sha256((dist/agenda_name).read_bytes()).hexdigest()+'  '+agenda_name+'\n'
(dist/'SHA256SUMS.txt').write_bytes(sums.encode('ascii'))
print('Gebouwd: docs/ en dist/Werkplaats.zip; één startbestand en Bestanden/.')
