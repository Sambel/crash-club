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
    for screen in ['arcade', 'slide', 'sky', 'sea', 'foot', 'club', 'pocket', 'raid', 'monster']:
        require(html.count(f'<template id="tpl-{screen}">') == 1, screen)
    for marker in ('/*BANK*/{}', '/*SEA_BANK*/{}', '<!-- BUILD_CSP -->', '<script src=', 'Derniere-Sortie.mp3'):
        require(marker not in html, f'Ressource non assemblée : {marker}')
    policy = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html)
    require(policy and "connect-src 'none'" in policy[1], 'CSP absente ou connexions ouvertes')
    for tag in ('script', 'style'):
        blocks = re.findall(f'<{tag}>(.*?)</{tag}>', html, re.S)
        require(blocks, f'Aucun bloc {tag}')
        for block in blocks:
            digest = base64.b64encode(hashlib.sha256(block.encode()).digest()).decode()
            require(f"'sha256-{digest}'" in policy[1], f'Empreinte {tag} incorrecte')


def raid_levels():
    """Chaque étage de Robo Raid doit être jouable de bout en bout.

    Le joueur part de P, doit pouvoir ramasser la carte (posée, ou lâchée par le gardien)
    sans franchir la porte à carte K, puis atteindre l'ascenseur E en passant par K.
    Les portes doivent être encadrées par deux murs, et toute entité doit être accessible.
    """
    source = (ROOT / 'raid.js').read_text(encoding='utf-8')
    # X (mur fissuré) encadre les portes comme un mur, mais une explosion l'ouvre : il ne
    # coupe pas l'accès à ce qu'il cache.
    walls = set('#=%&@|CQBX')
    levels = re.findall(r"\{name:'([^']+)',par:(\d+),map:\[(.*?)\]\}", source, re.S)
    require(len(levels) == 6, 'Robo Raid : six étages attendus')
    for name, par, block in levels:
        rows = re.findall(r"'([^']*)'", block)
        width = len(rows[0])
        require(all(len(r) == width for r in rows), f'{name} : lignes de longueurs différentes')
        require(all(c in walls for c in rows[0] + rows[-1]) and all(r[0] in walls and r[-1] in walls for r in rows),
                f'{name} : la carte doit être fermée par des murs')
        cells = {(x, y): ch for y, r in enumerate(rows) for x, ch in enumerate(r)}
        require(sum(ch == 'P' for ch in cells.values()) == 1, f'{name} : un seul départ')
        require(sum(ch == 'K' for ch in cells.values()) == 1, f'{name} : une seule porte à carte')
        require('E' in cells.values(), f'{name} : ascenseur absent')
        holder = 'c' if 'c' in cells.values() else next((b for b in 'FTSHG' if b in cells.values()), 'c')
        require(sum(ch == holder for ch in cells.values()) == 1, f'{name} : une seule carte')
        for (x, y), ch in cells.items():
            if ch in 'DK':
                horizontal = cells[(x - 1, y)] in walls and cells[(x + 1, y)] in walls
                vertical = cells[(x, y - 1)] in walls and cells[(x, y + 1)] in walls
                require(horizontal or vertical, f'{name} : porte {x},{y} mal encadrée')

        def reach(through_key):
            start = next(k for k, ch in cells.items() if ch == 'P')
            seen, todo = {start}, [start]
            while todo:
                x, y = todo.pop()
                for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    ch = cells.get(n, '#')
                    if n in seen or (ch in walls and ch != 'X') or ch in 'bx' or (ch == 'K' and not through_key):
                        continue
                    seen.add(n)
                    todo.append(n)
            return seen

        before, after = reach(False), reach(True)
        require(any(cells[k] == holder for k in before), f'{name} : carte inaccessible avant la porte K')
        require(not any(cells[k] == 'E' for k in before), f'{name} : ascenseur atteignable sans carte')
        require(any(cells[k] == 'E' for k in after), f'{name} : ascenseur inaccessible')
        for k, ch in cells.items():
            # Lettres et chiffres d'armes (lots suivants inclus), bonus, coffres et mini-boss.
            if ch in 'dwmGFTSHkuhcsvfrzogjtqiey*p3nla$!?WJNU0124567891AILMORVYZ+-':
                require(k in after, f'{name} : {ch} en {k} inaccessible')
            if ch in 'bx':
                require(any(n in after for n in ((k[0] + 1, k[1]), (k[0] - 1, k[1]), (k[0], k[1] + 1), (k[0], k[1] - 1))),
                        f'{name} : obstacle {k} isolé')


raid_levels()

with tempfile.TemporaryDirectory() as temp:
    target = Path(temp)
    for pattern in ('*.js', '*.woff2', '*LICENSE.txt', '*.mp3', 'build*.py',
                    'shell.html', 'slide.html', 'arcade.html', 'foot.html', 'sky.html', 'sea.html', 'pocket.html', 'raid.html', 'monster.html'):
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
print('OK — assemblage reproductible, variantes hors ligne, empreintes CSP et étages de Robo Raid')
