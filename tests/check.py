"""Contrôle hors ligne des sorties sans écraser les fichiers de travail."""
import base64
import hashlib
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def verify(html):
    for screen in ['arcade', 'sky', 'foot', 'club', 'pocket']:
        require(html.count(f'<template id="tpl-{screen}">') == 1, screen)
    for marker in ('/*BANK*/{}', '<!-- BUILD_CSP -->', '<script src=', 'Derniere-Sortie.mp3'):
        require(marker not in html, f'Ressource non assemblée : {marker}')
    policy = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html)
    require(policy and "connect-src 'none'" in policy[1], 'CSP absente ou connexions ouvertes')
    for tag in ('script', 'style'):
        blocks = re.findall(f'<{tag}>(.*?)</{tag}>', html, re.S)
        require(blocks, f'Aucun bloc {tag}')
        for block in blocks:
            digest = base64.b64encode(hashlib.sha256(block.encode()).digest()).decode()
            require(f"'sha256-{digest}'" in policy[1], f'Empreinte {tag} incorrecte')


with tempfile.TemporaryDirectory() as temp:
    target = Path(temp)
    for pattern in ('*.js', '*.woff2', '*LICENSE.txt', '*.mp3', 'build*.py',
                    'shell.html', 'arcade.html', 'foot.html', 'sky.html', 'pocket.html'):
        for file in ROOT.glob(pattern):
            shutil.copyfile(file, target / file.name)
    for folder in ('vendor', 'sounds'):
        shutil.copytree(ROOT / folder, target / folder)
    for script in ('build.py', 'build-pocket.py'):
        subprocess.run([sys.executable, script], cwd=target, check=True)
    data = (target / 'index.html').read_bytes()
    require(data == (ROOT / 'index.html').read_bytes(), 'Relancer python3 build.py')
    require(data == (target / 'Pixel-Club.html').read_bytes(), 'Copie hors ligne différente')
    verify(data.decode())
    verify((target / 'inline.html').read_text(encoding='utf-8'))
    pocket = (target / 'Pocket-GP.html').read_text(encoding='utf-8')
    require('<script src=' not in pocket and 'data:audio/mpeg;base64,' in pocket, 'Pocket GP incomplet')
print('OK — assemblage reproductible, variantes hors ligne et empreintes CSP')
