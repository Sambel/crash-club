from pathlib import Path
import base64
import hashlib
import json
import re

def encode(path):
    return base64.b64encode(Path(path).read_bytes()).decode()

def secure(html):
    # Compute hashes after embedding the fonts, sounds and variant-specific CSS.
    def hashes(tag):
        blocks = re.findall(f'<{tag}>(.*?)</{tag}>', html, re.DOTALL)
        if not blocks:
            raise ValueError(f'No {tag} blocks')
        return ' '.join("'sha256-" + base64.b64encode(hashlib.sha256(
            block.encode('utf-8')).digest()).decode() + "'" for block in blocks)
    policy = (
        "default-src 'none'; base-uri 'none'; form-action 'none'; "
        "object-src 'none'; frame-src 'none'; connect-src 'none'; "
        "img-src data:; font-src data:; media-src data: blob:; "
        "script-src " + hashes('script') + "; style-src " + hashes('style')
    )
    marker = '<!-- BUILD_CSP -->'
    if html.count(marker) != 1 or '<script src=' in html:
        raise ValueError('Incomplete offline bundle')
    return html.replace(marker, f'<meta http-equiv="Content-Security-Policy" content="{policy}">')

def template(name, markup):
    return '<template id="tpl-'+name+'">'+markup+'</template>'

def script(name, screen=None):
    code = Path(name+'.js').read_text(encoding='utf-8')
    if name == 'pocket':
        code = code.replace("'Derniere-Sortie.mp3'", "'data:audio/mpeg;base64,'+samples.midnight")
    if screen:
        screens = (screen,) if isinstance(screen, str) else screen
        condition = "||".join("screenId==='" + item + "'" for item in screens)
        code = "if(" + condition + "){\n" + code + '\n}'
    return '<script>\n'+code+'\n</script>'

def ply_renderer():
    # ply2d 0.1.1 (MIT). Inline the four dependency-free ES modules in dependency order.
    base = Path('vendor/ply2d')
    files = [base / (name+'.js') for name in ['math','stage','volume','raster']]
    src = '\n'.join(f.read_text(encoding='utf-8') for f in files)
    src = re.sub(r'^import .*?;$', '', src, flags=re.MULTILINE)
    src = re.sub(r'^export ', '', src, flags=re.MULTILINE)
    return '<script>const Ply=(()=>{\n'+src+'\nreturn {createVolume,rotZXY,createStage,drawVolumeInverse,applyOutlines,makeLight}\n})()</script>'

shell = Path('shell.html').read_text(encoding='utf-8')
head, club = shell.split('<style>',1)
pocket = Path('pocket.html').read_text(encoding='utf-8').split('<style>',1)[1].split('<script src=',1)[0]
pocket = pocket.replace('<aside>', '<aside><a href="#arcade">‹ ARCADE</a>').replace('</style>', 'aside a{color:white;background:#211e39;padding:7px;border-radius:6px;text-decoration:none}</style>')
s = head+'<body>'+template('club','<style>'+club.split('<script src=',1)[0])
s += template('arcade',Path('arcade.html').read_text(encoding='utf-8'))+template('foot',Path('foot.html').read_text(encoding='utf-8'))
s += template('sky',Path('sky.html').read_text(encoding='utf-8'))
s += template('sea',Path('sea.html').read_text(encoding='utf-8'))
s += template('slide',Path('slide.html').read_text(encoding='utf-8'))
s += template('monster',Path('monster.html').read_text(encoding='utf-8'))
s += template('raid',Path('raid.html').read_text(encoding='utf-8'))
s += template('pocket','<style>'+pocket)
for f in ['press-start-2p', 'barlow-condensed']:
    name = f + '.woff2'
    s = s.replace(name, 'data:font/woff2;base64,' + encode(name))
s += script('vendor/cuelume/cuelume')+script('menu-sound')
s += script('router')+script('cars')+script('audio')
for f in ['city','pursuit','damage','physics','fx','salon','crew','heat','heat-radio','play']:
    s += script(f,('club','monster') if f == 'physics' else 'club')
s += ply_renderer()+script('aircraft')+script('lagoon')+script('cumulus')+script('shore-sharks')+script('shore')+script('dolphins')+script('glide')
s += script('sea-physics')+script('sea-fleet')+script('sea-water')+script('sea-sound','sea')
s += script('atlas')+script('orbit')+script('rocket')+script('robots')
s += script('sky-cola')+script('sky-tour')+script('sky-flume')+script('slide-rider')+script('slide-decor')+script('slide-house','slide')+script('slide-room','slide')+script('slide-sound','slide')+script('slide','slide')
for f in ['arcade','foot','pocket','sky','sea','raid','monster']:
    s += script(f,f)
s += '</body></html>'
# Keep unrelated files from the workspace out of the public release.
sounds = ['bong1','crash','glass_breaking','mechanical_explosion','midnight','neon','skid','thud2','yell']
s = s.replace('/*BANK*/{}',json.dumps({name:encode('sounds/'+name+'.mp3') for name in sounds}))
sea_sounds = ['bois','canon','coque','corail','embruns','fer','gerbe','recul']
s = s.replace('/*SEA_BANK*/{}',json.dumps({name:encode('sounds/sea/'+name+'.mp3') for name in sea_sounds}))
for license in ['vendor/cuelume/LICENSE','vendor/ply2d/LICENSE','press-start-2p-LICENSE.txt','barlow-condensed-LICENSE.txt']:
    s += '\n<!-- '+Path(license).read_text(encoding='utf-8')+' -->'
bundle = secure(s)
Path('index.html').write_bytes(bundle.encode('utf-8'))
Path('Pixel-Club.html').write_bytes(bundle.encode('utf-8'))
Path('inline.html').write_bytes(secure(s.replace('100dvh','460px').replace('background:#202337','background:transparent')).encode('utf-8'))
