from pathlib import Path
from base64 import b64encode
html = Path('pocket.html').read_text(encoding='utf-8')
for script in ('cars.js', 'pocket.js'):
    html = html.replace(f'<script src="{script}"></script>', '<script>\n'+Path(script).read_text(encoding='utf-8')+'\n</script>')
for file, mime in [('barlow-condensed.woff2','font/woff2'), ('press-start-2p.woff2','font/woff2'), ('Derniere-Sortie.mp3','audio/mpeg')]:
    html = html.replace(file, f'data:{mime};base64,'+b64encode(Path(file).read_bytes()).decode())
Path('Pocket-GP.html').write_bytes(html.encode('utf-8'))
