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
const names = ['L’ATELIER', 'LA FONDERIE', 'LE CŒUR']
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'robo-raid-'))

// Copie d'index.html dont les trois étages sont remplacés. La politique CSP de la copie est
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
const empty = fixture('empty.html', [['#####', '#...#', '#...#', '##P##', '#####']])
const mini = ['#######', '#Pc.KE#', '#######']
const chain = fixture('chain.html', [mini, mini, mini])
const death = fixture('death.html', [['###########', '#.w.w.w.w.#', '#.........#', '#.d.m.d.m.#', '#.........#', '#####P#####', '###########'], mini, mini])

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
    await page.keyboard.down('Space')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 12000 })
    await page.keyboard.up('Space')
    assert.ok(await score(page) >= 200, 'la destruction doit rapporter au moins 200 points')
    await page.waitForSelector('#face[data-pose="sourire"]')
    console.log('OK duel et portrait')

    // Une caisse devant le robot arrête les tirs : aucun point, le robot reste debout.
    await page.goto(cover)
    await page.click('#go')
    await page.keyboard.down('Space')
    await page.waitForTimeout(1500)
    await page.keyboard.up('Space')
    assert.equal(await score(page), 0)
    assert.match(await page.textContent('#floor'), /1 ROBOT/)
    console.log('OK caisse')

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
    await page.keyboard.down('Space')
    await page.waitForFunction(() => /SECTEUR NETTOYÉ/.test(document.querySelector('#floor').textContent), null, { timeout: 6000 })
    await page.keyboard.up('Space')
    console.log('OK baril')

    // Chaleur : le tir continu traverse la zone dorée puis surchauffe ; relâcher refroidit.
    await page.goto(empty)
    await page.click('#go')
    await page.keyboard.down('Space')
    await page.waitForSelector('#heat.hot', { timeout: 4000 })
    await page.waitForSelector('#heat.over', { timeout: 4000 })
    await page.keyboard.up('Space')
    const hot = await heat(page)
    await page.waitForSelector('#heat:not(.over)', { timeout: 4000 })
    await page.waitForTimeout(800)
    assert.ok(await heat(page) < hot, 'la jauge doit redescendre après la surchauffe')
    console.log('OK chaleur')

    // Trois étages enchaînés : bilans, étoiles, fin de partie et record enregistré.
    await page.goto(chain)
    await page.evaluate(() => localStorage.removeItem('raidRecord'))
    await page.click('#go')
    for (let n = 1; n <= 3; n++) {
      assert.match(await page.textContent('#floor'), new RegExp('ÉTAGE ' + n))
      await page.keyboard.down('KeyW')
      await page.waitForSelector('#report:not([hidden])')
      await page.keyboard.up('KeyW')
      assert.equal((await page.textContent('#stars')).length, 3)
      assert.equal(Number(await page.evaluate(() => localStorage.raidRecord)), await score(page), 'record gardé à chaque étage')
      if (n < 3) {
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
    console.log('OK tactile')
    await phone.close()

    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
    fs.rmSync(temp, { recursive: true, force: true })
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
