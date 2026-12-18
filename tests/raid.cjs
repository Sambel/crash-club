// Comportement de Robo Raid dans Chrome, jugé uniquement sur ce que voit le joueur
// (HUD, bilans, stockage local). Le jeu n'expose aucun état de test : on lui fournit
// des étages d'essai en remplaçant les cartes dans une copie temporaire d'index.html.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const built = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8')
const names = ['L’ATELIER', 'LA COUR', 'LA FONDERIE', 'LES SERVEURS', 'LE TOIT', 'LE CŒUR']
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'robo-raid-'))

// Copie d'index.html dont les premiers étages sont remplacés. La politique CSP de la copie est
// retirée : ses empreintes ne correspondraient plus au script modifié.
function fixture(file, maps) {
  let html = built.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '')
  maps.forEach((rows, i) => {
    const start = html.indexOf(`{name:'${names[i]}'`)
    const end = html.indexOf(']},', start) + 3
    assert.ok(start > 0 && end > start, 'étage introuvable dans index.html')
    html = html.slice(0, start) + `{name:'${names[i]}',par:100,map:[${rows.map(r => `'${r}'`).join(',')}]},` + html.slice(end)
  })
  const target = path.join(temp, file)
  fs.writeFileSync(target, html)
  return pathToFileURL(target).href + '#raid'
}

// Le départ P est entouré de murs à l'est, au sud et à l'ouest : le joueur regarde au nord.
const duel = fixture('duel.html', [['#####', '#.w.#', '#...#', '#...#', '##P##', '#####']])
// Couloir d'une case : le robot reste caché derrière la caisse, puis derrière le baril.
const cover = fixture('cover.html', [['###', '#w#', '#.#', '#x#', '#.#', '#.#', '#P#', '###']])
const barrel = fixture('barrel.html', [['###', '#w#', '#b#', '#.#', '#.#', '#P#', '###']])
// Armes posées juste devant le départ (f confettis, r pétards, z zappeur).
const confetti = fixture('confetti.html', [['###', '#w#', '#.#', '#x#', '#.#', '#f#', '#P#', '###']])
const petard = fixture('petard.html', [['###', '#w#', '#.#', '#.#', '#r#', '#P#', '###']])
const zappeur = fixture('zappeur.html', [['#######', '#.....#', '#.www.#', '#.....#', '#.....#', '###z###', '###P###', '#######']])
// Ennemis de renfort et armes du deuxième bloc.
const kamikazeMap = [['#####', '#.k.#', '#...#', '#...#', '#...#', '##P##', '#####']]
// Deux copies : revenir à la même adresse ne recharge pas la page.
const kamikaze = fixture('kamikaze.html', kamikazeMap), kamikaze2 = fixture('kamikaze2.html', kamikazeMap)
const shield = fixture('shield.html', [['###', '#u#', '#.#', '#.#', '#.#', '#P#', '###']])
const saws = fixture('saws.html', [['###', '#w#', '#w#', '#.#', '#.#', '#o#', '#P#', '###']])
const frost = fixture('frost.html', [['#######', '#..G..#', '#.....#', '#.....#', '#.....#', '###g###', '###P###', '#######']])
// Robot à sept cases devant, décalé d'une case : hors du viseur sans aide à la visée.
const offset = fixture('offset.html', [['#####', '#..w#', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '##P##', '#####']])
// Arène de boss : le boss est à cinq cases devant le départ ; « s » (surcharge) juste devant.
const arena = (boss, pick = '.') => [['#########', '#.......#', '#...' + boss + '...#', '#.......#', '#.......#', '#.......#', '#...' + pick + '...#', '####P####', '#########']]
// Le contremaître part à sept cases : il marche jusqu'à 5,5 cases, puis lève son marteau sur place.
const far = [['#########', '#...F...#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '####P####', '#########']]
const foreman = fixture('foreman.html', far), foreman2 = fixture('foreman2.html', far)
const foremanKill = fixture('foremankill.html', arena('F', 's'))
const mortar = fixture('mortar.html', arena('T')), smelter = fixture('smelter.html', arena('S'))
// Frelon coincé au bout d'un couloir d'une case, droit devant à six cases : il ne peut pas
// sortir de la ligne de mire horizontale, seule sa hauteur le protège d'un tir à plat.
const hornetLane = [['###', '#H#', '#.#', '#.#', '#.#', '#.#', '#.#', '#P#', '###']]
const hornet = fixture('hornet.html', hornetLane), hornet2 = fixture('hornet2.html', hornetLane)
const emptyMap = [['#####', '#...#', '#...#', '##P##', '#####']]
const empty = fixture('empty.html', emptyMap), empty2 = fixture('empty2.html', emptyMap)
const mini = ['#######', '#Pc.KE#', '#######']
// La cour (étage 2) est en plein air : un couloir large laisse voir le ciel au-dessus du mur du fond.
const yard = ['#########', '#.......#', '#.......#', '#Pc...KE#', '#########']
const chain = fixture('chain.html', [mini, yard, mini, mini, yard, mini])
const death = fixture('death.html', [['###########', '#.w.w.w.w.#', '#.........#', '#.d.m.d.m.#', '#.........#', '#####P#####', '###########'], mini, mini])

// Image affichée par le jeu (tampon du canevas) et part de pixels qui diffèrent entre deux images.
const frame = page => page.evaluate(() => { const v = document.querySelector('#view'); return Array.from(v.getContext('2d').getImageData(0, 0, v.width, v.height).data) })
const changed = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n / (a.length / 4) }
const heat = page => page.evaluate(() => parseFloat(document.querySelector('#heat i').style.width) || 0)
const score = async page => Number(await page.textContent('#score'))

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  const errors = []
  const watch = page => {
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
    return page
  }
  try {
    const page = watch(await browser.newPage({ viewport: { width: 960, height: 540 } }))

    // Un robot face au départ est détruit par le tir maintenu ; le score monte.
    await page.goto(duel)
    await page.click('#go')
    assert.match(await page.textContent('#floor'), /1 ROBOT/)
    await page.waitForSelector('#radar canvas')
    await page.waitForSelector('#face[data-pose="alerte"]')
    await page.keyboard.press('m')
    await page.waitForSelector('#plan canvas')
    assert.match(await page.textContent('#plan b'), /TROUVE LA CARTE/)
    await page.keyboard.press('m')
    await page.waitForSelector('#plan', { state: 'hidden' })
    await page.keyboard.down('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 12000 })
    await page.keyboard.up('KeyF')
    assert.ok(await score(page) >= 200, 'la destruction doit rapporter au moins 200 points')
    await page.waitForSelector('#face[data-pose="sourire"]')
    // Butin : les boulons lâchés par le robot (à trois cases) filent d'eux-mêmes vers le joueur,
    // qui n'avance que d'une demi-case puis s'arrête, et rapportent des points.
    const afterKill = await score(page)
    await page.keyboard.down('KeyW')
    await page.waitForTimeout(150)
    await page.keyboard.up('KeyW')
    await page.waitForFunction(s => Number(document.querySelector('#score').textContent) > s, afterKill, { timeout: 4000 })
    console.log('OK duel, portrait et boulons')

    // Une caisse devant le robot arrête les tirs tant qu'elle tient (8 points de vie, soit plus
    // que les 5 premiers tirs) ; une fois brisée, le robot qu'elle cachait peut être détruit.
    await page.goto(cover)
    await page.click('#go')
    await page.keyboard.down('KeyF')
    await page.waitForTimeout(650)
    assert.equal(await score(page), 0)
    assert.match(await page.textContent('#floor'), /1 ROBOT/)
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 12000 })
    await page.keyboard.up('KeyF')
    console.log('OK caisse')

    // Confettis : ramassés en marchant ; un seul tir de neuf plombs brise la caisse, puis le
    // robot tombe en quelques tirs.
    await page.goto(confetti)
    await page.click('#go')
    await page.keyboard.down('KeyW')
    await page.waitForSelector('#arm:not([hidden])')
    await page.keyboard.up('KeyW')
    assert.equal(await page.textContent('#arm'), 'CONFETTIS · 14')
    await page.keyboard.down('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 8000 })
    await page.keyboard.up('KeyF')
    const left = Number((await page.textContent('#arm')).split('· ')[1])
    assert.ok(left >= 9, `trop de tirs pour la caisse et le robot (${14 - left})`)
    console.log('OK confettis')

    // Pétards : une seule bombe suffit à détruire le robot du bout du couloir.
    await page.goto(petard)
    await page.click('#go')
    await page.keyboard.down('KeyW')
    await page.waitForSelector('#arm:not([hidden])')
    await page.keyboard.up('KeyW')
    // Un tir unique : touche F tenue 100 ms (une image au moins), moins que la cadence de 0,5 s.
    await page.keyboard.down('KeyF')
    await page.waitForTimeout(100)
    await page.keyboard.up('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 4000 })
    assert.equal(await page.textContent('#arm'), 'PÉTARDS · 7')
    // Vider l'arme ramène au blaster : l'indicateur disparaît.
    await page.keyboard.down('KeyF')
    await page.waitForSelector('#arm', { state: 'hidden', timeout: 6000 })
    await page.keyboard.up('KeyF')
    console.log('OK pétards')

    // Zappeur : la décharge rebondit sur les trois robots alignés, qui tombent ensemble.
    await page.goto(zappeur)
    await page.click('#go')
    await page.keyboard.down('KeyW')
    await page.waitForSelector('#arm:not([hidden])')
    await page.keyboard.up('KeyW')
    await page.keyboard.down('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 2500 })
    await page.keyboard.up('KeyF')
    console.log('OK zappeur')

    // Kamikaze : laissé faire, il fonce et explose contre le joueur ; abattu de loin, il
    // explose sans le toucher.
    const life = page => page.evaluate(() => parseFloat(document.querySelector('#life i').style.width))
    await page.goto(kamikaze)
    await page.click('#go')
    await page.waitForFunction(() => parseFloat(document.querySelector('#life i').style.width) < 100, null, { timeout: 5000 })
    assert.match(await page.textContent('#floor'), /SECTEUR NETTOYÉ/)
    await page.goto(kamikaze2)
    await page.click('#go')
    await page.keyboard.down('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 5000 })
    await page.keyboard.up('KeyF')
    assert.equal(await life(page), 100)
    console.log('OK kamikaze')

    // Bouclier : dans un couloir où on ne peut pas le contourner, deux secondes de tir de face
    // ne lui font rien.
    await page.goto(shield)
    await page.click('#go')
    await page.keyboard.down('KeyF')
    await page.waitForTimeout(2000)
    await page.keyboard.up('KeyF')
    assert.equal(await score(page), 0)
    assert.match(await page.textContent('#floor'), /1 ROBOT/)
    console.log('OK bouclier')

    // Scies : une seule scie traverse les deux robots alignés à l'aller puis au retour
    // (3 + 3 dégâts chacun) et les détruit tous les deux.
    await page.goto(saws)
    await page.click('#go')
    await page.keyboard.down('KeyW')
    await page.waitForSelector('#arm:not([hidden])')
    await page.keyboard.up('KeyW')
    await page.keyboard.down('KeyF')
    await page.waitForTimeout(100)
    await page.keyboard.up('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 3000 })
    assert.equal(await page.textContent('#arm'), 'SCIES · 9')
    console.log('OK scies')

    // Canon glaçant : le gardien, gelé à chaque tir, ne riposte jamais pendant quatre secondes.
    await page.goto(frost)
    await page.click('#go')
    await page.keyboard.down('KeyW')
    await page.waitForSelector('#arm:not([hidden])')
    await page.keyboard.up('KeyW')
    await page.keyboard.down('KeyF')
    await page.waitForTimeout(4000)
    await page.keyboard.up('KeyF')
    assert.equal(await life(page), 100)
    assert.match(await page.textContent('#floor'), /1 ROBOT/)
    // Gelé, il encaisse le double : une douzaine de tirs à 1 dégât lui retirent environ 24 points
    // sur 70 (barre vers 66 %), contre 12 sans le bonus (barre vers 83 %).
    const bossBar = parseFloat(await page.evaluate(() => document.querySelector('#boss i').style.width))
    assert.ok(bossBar < 76, `le gardien gelé doit encaisser le double (barre à ${bossBar} %)`)
    console.log('OK glaçant')

    // Le baril se vise : il explose et détruit le robot caché derrière lui.
    await page.goto(barrel)
    await page.click('#go')
    await page.waitForSelector('#radar canvas')
    await page.waitForSelector('#face[data-pose="alerte"]')
    await page.keyboard.press('m')
    await page.waitForSelector('#plan canvas')
    assert.match(await page.textContent('#plan b'), /TROUVE LA CARTE/)
    await page.keyboard.press('m')
    await page.waitForSelector('#plan', { state: 'hidden' })
    await page.keyboard.down('KeyF')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 6000 })
    await page.keyboard.up('KeyF')
    console.log('OK baril')

    // Chaleur : le tir continu traverse la zone dorée puis surchauffe ; relâcher refroidit.
    await page.goto(empty)
    await page.click('#go')
    await page.keyboard.down('KeyF')
    await page.waitForSelector('#heat.hot', { timeout: 4000 })
    await page.waitForSelector('#heat.over', { timeout: 4000 })
    await page.keyboard.up('KeyF')
    const hot = await heat(page)
    await page.waitForSelector('#heat:not(.over)', { timeout: 4000 })
    await page.waitForTimeout(800)
    assert.ok(await heat(page) < hot, 'la jauge doit redescendre après la surchauffe')
    console.log('OK chaleur')

    // Six étages enchaînés : bilans, étoiles, fin de partie et record enregistré. Le haut de
    // l'écran montre le plafond à l'intérieur, le ciel du crépuscule dans la cour (étage 2) et
    // le ciel de nuit sur le toit (étage 5).
    const topPixel = () => page.evaluate(() => { const v = document.querySelector('#view'); const d = v.getContext('2d').getImageData(v.width >> 1, 0, 1, 1).data; return (d[0] << 16 | d[1] << 8 | d[2]).toString(16) })
    const dusk = ['5a3c94', '2b2a6b', 'fff6dc'], night = ['101030', 'fff6dc']
    await page.goto(chain)
    await page.evaluate(() => localStorage.removeItem('raidRecord'))
    await page.click('#go')
    for (let n = 1; n <= 6; n++) {
      assert.match(await page.textContent('#floor'), new RegExp('ÉTAGE ' + n))
      await page.waitForTimeout(150)
      const top = await topPixel()
      assert.equal(dusk.includes(top), n === 2, `étage ${n} : crépuscule attendu seulement dans la cour (${top})`)
      assert.equal(night.includes(top), n === 5, `étage ${n} : nuit attendue seulement sur le toit (${top})`)
      await page.keyboard.down('KeyW')
      await page.waitForSelector('#report:not([hidden])')
      await page.keyboard.up('KeyW')
      assert.equal((await page.textContent('#stars')).length, 3)
      assert.equal(Number(await page.evaluate(() => localStorage.raidRecord)), await score(page), 'record gardé à chaque étage')
      if (n < 6) {
        assert.equal(await page.textContent('#report h2'), `ÉTAGE ${n} TERMINÉ`)
        await page.click('#again')
      }
    }
    assert.equal(await page.textContent('#report h2'), 'USINE LIBÉRÉE !')
    const final = Number(await page.evaluate(() => localStorage.raidRecord))
    assert.ok(final > 0 && final === await score(page), 'le record doit valoir le score final')
    console.log('OK étages')

    // Défaite face à huit robots, puis nouvel essai de l'étage avec le score d'entrée (0).
    await page.goto(death)
    await page.click('#go')
    await page.waitForSelector('#face[data-pose="impact"]')
    await page.waitForSelector('#report:not([hidden])', { timeout: 60000 })
    assert.equal(await page.textContent('#report h2'), 'HORS SERVICE')
    await page.click('#again')
    assert.match(await page.textContent('#floor'), /ÉTAGE 1/)
    assert.equal(await score(page), 0)
    await page.waitForSelector('#face[data-pose="alerte"]')
    console.log('OK défaite')

    // Saut (Espace) : la vue monte puis redescend à sa place une fois au sol.
    await page.goto(empty)
    await page.click('#go')
    await page.waitForTimeout(600)
    const ground = await frame(page)
    await page.keyboard.press('Space')
    await page.waitForTimeout(220)
    const air = await frame(page)
    await page.waitForTimeout(1300)
    const landed = await frame(page)
    assert.ok(changed(ground, air) > .2, `la vue doit monter pendant le saut (${changed(ground, air)})`)
    assert.ok(changed(ground, landed) < .01, `la vue doit revenir au sol (${changed(ground, landed)})`)
    console.log('OK saut')

    // Visée verticale à la souris (pointeur capturé) : lever la souris incline la vue.
    await page.goto(empty2)
    await page.click('#go')
    // La souris est d'abord posée, puis ne bouge que verticalement : aucun pivot horizontal.
    await page.mouse.move(480, 300)
    await page.waitForTimeout(600)
    const level0 = await frame(page)
    await page.mouse.move(480, 200, { steps: 5 })
    await page.waitForTimeout(100)
    assert.ok(changed(level0, await frame(page)) > .2, 'la vue doit s’incliner vers le haut')
    console.log('OK visée verticale')
    await page.close()

    // Manette simulée : A lance la partie, Start met en pause puis reprend.
    const padPage = watch(await browser.newPage({ viewport: { width: 960, height: 540 } }))
    await padPage.addInitScript(() => {
      window.testPad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
      navigator.getGamepads = () => [window.testPad]
    })
    const press = async i => {
      await padPage.evaluate(n => { window.testPad.buttons[n].pressed = true }, i)
      await padPage.waitForTimeout(120)
      await padPage.evaluate(n => { window.testPad.buttons[n].pressed = false }, i)
      await padPage.waitForTimeout(120)
    }
    await padPage.goto(empty)
    await press(0)
    await padPage.waitForSelector('#hud:not([hidden])')
    await press(9)
    assert.equal(await padPage.textContent('#report h2'), 'PAUSE')
    await press(9)
    await padPage.waitForSelector('#report', { state: 'hidden' })
    await press(8)
    await padPage.waitForSelector('#plan canvas')
    await press(8)
    await padPage.waitForSelector('#radar')
    // Stick droit vers le haut : la vue s'incline.
    await padPage.waitForTimeout(400)
    const padLevel = await frame(padPage)
    await padPage.evaluate(() => { window.testPad.axes[3] = -1 })
    await padPage.waitForTimeout(300)
    await padPage.evaluate(() => { window.testPad.axes[3] = 0 })
    assert.ok(changed(padLevel, await frame(padPage)) > .2, 'le stick droit doit incliner la vue')
    console.log('OK manette')
    await padPage.close()

    // Tactile : joystick et bouton TIR tenus ensemble ; un troisième doigt ne coupe pas le tir.
    const phone = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
    const touchPage = watch(await phone.newPage())
    const cdp = await phone.newCDPSession(touchPage)
    await touchPage.goto(empty)
    await touchPage.tap('#go')
    await touchPage.tap('#radar')
    await touchPage.waitForSelector('#plan canvas')
    await touchPage.tap('#again')
    await touchPage.waitForSelector('#radar')
    const fire = await touchPage.locator('#fire').boundingBox()
    // Pouce gauche sur le joystick, pouce droit qui vise, index sur TIR, puis un quatrième doigt.
    const stick = { x: 120, y: 300, id: 1 }, aimer = { x: 600, y: 150, id: 4 }, button = { x: fire.x + fire.width / 2, y: fire.y + fire.height / 2, id: 2 }, extra = { x: 520, y: 120, id: 3 }
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await touch('touchStart', [stick])
    await touch('touchStart', [stick, aimer])
    await touch('touchStart', [stick, aimer, button])
    await touchPage.waitForSelector('#stick:not([hidden])')
    await touchPage.waitForFunction(() => parseFloat(document.querySelector('#heat i').style.width) > 0)
    await touch('touchStart', [stick, aimer, button, extra])
    // Lever le quatrième doigt seul : touchEnd qui ne nomme que lui.
    await touch('touchEnd', [extra])
    // Mesure loin de la surchauffe, sinon une jauge bloquée en haut ferait passer le test.
    const before = await heat(touchPage)
    assert.ok(before < 60, `jauge trop haute pour conclure (${before})`)
    await touchPage.waitForTimeout(300)
    assert.ok(await heat(touchPage) > before, 'le tir doit continuer après le quatrième doigt')
    await touch('touchEnd', [stick, aimer, button])
    await touchPage.waitForSelector('#stick', { state: 'hidden' })
    // Bouton SAUT : la vue monte.
    await touchPage.waitForTimeout(1500)
    const flat = await frame(touchPage)
    const jump = await touchPage.locator('#jump').boundingBox()
    const thumb = { x: jump.x + jump.width / 2, y: jump.y + jump.height / 2, id: 9 }
    await touch('touchStart', [thumb])
    await touch('touchEnd', [thumb])
    await touchPage.waitForTimeout(220)
    assert.ok(changed(flat, await frame(touchPage)) > .2, 'le bouton SAUT doit faire sauter')
    console.log('OK tactile')

    // Aide à la visée au doigt : le robot décalé est rattrapé par le viseur pendant le tir.
    const assistPage = watch(await phone.newPage())
    await assistPage.goto(offset)
    await assistPage.tap('#go')
    const fire2 = await assistPage.locator('#fire').boundingBox()
    await cdp.detach()
    const cdp2 = await phone.newCDPSession(assistPage)
    const hold = { x: fire2.x + fire2.width / 2, y: fire2.y + fire2.height / 2, id: 7 }
    await cdp2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [hold] })
    await assistPage.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 8000 })
    await cdp2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [hold] })
    console.log('OK aide à la visée')
    await phone.close()

    // Boss. Le contremaître frappe le sol : un joueur posé encaisse l'onde de choc...
    const bossPage = watch(await browser.newPage({ viewport: { width: 960, height: 540 } }))
    const start = async url => {
      await bossPage.goto(url)
      const go = await bossPage.locator('#go').boundingBox()
      await bossPage.mouse.click(go.x + go.width / 2, go.y + go.height / 2)
    }
    const bossLife = () => bossPage.evaluate(() => parseFloat(document.querySelector('#life i').style.width))
    const slam = () => bossPage.waitForFunction(() => document.querySelector('#call').textContent === 'SAUTE !', null, { timeout: 8000, polling: 'raf' })
    await start(foreman)
    await bossPage.waitForSelector('#boss:not([hidden])')
    assert.match(await bossPage.textContent('#boss'), /CONTREMAÎTRE/)
    await slam()
    await bossPage.waitForTimeout(1500)
    assert.ok(await bossLife() < 100, 'l’onde de choc doit toucher un joueur au sol')
    // ... mais passe sous un joueur qui saute au bon moment. L'onde part à 5,5 cases et court à
    // 4,6 cases par seconde depuis 0,4 case : elle arrive vers 1,1 s ; le saut, lancé à 0,8 s,
    // garde le joueur au-dessus du sol de 0,85 à 1,3 s.
    await start(foreman2)
    await slam()
    await bossPage.waitForTimeout(800)
    await bossPage.keyboard.press('Space')
    await bossPage.waitForTimeout(750)
    assert.equal(await bossLife(), 100, 'sauter doit éviter l’onde de choc')
    console.log('OK contremaître')

    // Le plan désigne le boss ; détruit, il lâche la carte d'accès.
    await start(foremanKill)
    await bossPage.keyboard.press('m')
    assert.match(await bossPage.textContent('#plan b'), /BATS LE CONTREMAÎTRE/)
    await bossPage.keyboard.press('m')
    await bossPage.keyboard.down('KeyW')
    await bossPage.waitForTimeout(250)
    await bossPage.keyboard.up('KeyW')
    await bossPage.keyboard.down('KeyF')
    await bossPage.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 10000 })
    await bossPage.keyboard.up('KeyF')
    await bossPage.waitForSelector('#boss', { state: 'hidden' })
    // La carte tombe là où il a explosé, droit devant : on avance la ramasser.
    await bossPage.keyboard.down('KeyW')
    await bossPage.waitForSelector('#card:not([hidden])', { timeout: 6000 })
    await bossPage.keyboard.up('KeyW')
    console.log('OK boss vaincu et carte')

    // Le mortier et le fondeur blessent un joueur immobile en quelques secondes.
    for (const [url, name] of [[mortar, /MORTIER/], [smelter, /FONDEUR/]]) {
      await start(url)
      await bossPage.waitForSelector('#boss:not([hidden])')
      assert.match(await bossPage.textContent('#boss'), name)
      await bossPage.waitForFunction(() => parseFloat(document.querySelector('#life i').style.width) < 100, null, { timeout: 9000 })
    }
    console.log('OK mortier et fondeur')

    // Le frelon vole au-dessus de la ligne de mire : tirer droit devant ne le touche jamais.
    const bossWidth = page => page.evaluate(() => parseFloat(document.querySelector('#boss i').style.width))
    await start(hornet)
    await bossPage.waitForSelector('#boss:not([hidden])')
    await bossPage.keyboard.down('KeyF')
    await bossPage.waitForTimeout(2500)
    await bossPage.keyboard.up('KeyF')
    assert.equal(await bossWidth(bossPage), 100, 'le frelon vole trop haut pour un tir à l’horizontale')
    await bossPage.close()
    // À la manette, le joueur lève la vue au stick droit, puis l'aide à la visée ajuste le viseur
    // sur lui pendant le tir : il encaisse.
    const hornetPad = watch(await browser.newPage({ viewport: { width: 960, height: 540 } }))
    await hornetPad.addInitScript(() => {
      window.testPad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
      navigator.getGamepads = () => [window.testPad]
    })
    await hornetPad.goto(hornet2)
    await hornetPad.evaluate(() => { window.testPad.buttons[0].pressed = true })
    await hornetPad.waitForSelector('#hud:not([hidden])')
    await hornetPad.evaluate(() => { window.testPad.buttons[0].pressed = false; window.testPad.axes[3] = -.6 })
    await hornetPad.waitForTimeout(300)
    await hornetPad.evaluate(() => { window.testPad.axes[3] = 0; window.testPad.buttons[7].pressed = true })
    await hornetPad.waitForFunction(() => parseFloat(document.querySelector('#boss i').style.width) < 100, null, { timeout: 9000 })
    await hornetPad.evaluate(() => { window.testPad.buttons[7].pressed = false })
    console.log('OK frelon')
    await hornetPad.close()

    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    fs.rmSync(temp, { recursive: true, force: true })
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
