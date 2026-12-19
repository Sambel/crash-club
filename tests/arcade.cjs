// Exerce les pages locales telles quelles, avec la CSP et sans serveur.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const entry = pathToFileURL(path.resolve(__dirname, '../index.html')).href

async function run() {
  const browser = await chromium.launch(
    // CHROME_PATH : navigateur sans fenêtre à utiliser à la place de Chrome. Sur macOS, Chrome
    // même caché recentre le vrai curseur quand le jeu capture la souris ; le « headless shell »
    // de Playwright n'a aucun lien avec le système de fenêtres et laisse la souris tranquille.
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  try {
    const errors = []
    const page = await browser.newPage({ viewport: { width: 1180, height: 720 } })
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
    await page.goto(entry)
    await page.waitForSelector('#library .box')
    assert.equal(await page.locator('#library .box').count(), 9)

    for (const route of ['sky', 'glider', 'foot', 'heat', 'miami', 'salon', 'pocket', 'raid', 'tokyo', 'times', 'highway', 'docks', 'mars', 'nova', 'monster', 'lanterne']) {
      if (route === 'sky') await page.click('#play')
      else await page.goto(entry + '#' + (route === 'glider' ? 'sky' : route))
      if (route === 'glider') {
        // Deltaplane : choix mémorisé, pas de moteur, atterrissage sur la plage et envol.
        const craftShown = () => page.waitForFunction(() => document.querySelector('#craft b')?.textContent)
        await craftShown()
        assert.equal(await page.textContent('#craft b'), 'HYDRAVION')
        await page.keyboard.press('KeyC')
        assert.equal(await page.textContent('#craft b'), 'DELTAPLANE')
        await page.reload()
        await craftShown()
        assert.equal(await page.textContent('#craft b'), 'DELTAPLANE', 'le choix d’appareil est mémorisé')
        await page.click('#launch')
        await page.getByText('SE POSER', { exact: true }).waitFor()
        assert.match(await page.textContent('#bindings'), /Cabrer/)
        assert.doesNotMatch(await page.textContent('#bindings'), /Turbo|Tonneau/)
        await page.keyboard.down('Space')
        await page.waitForTimeout(300)
        assert.equal(await page.locator('#bindings .held').count(), 0, 'pas de turbo sans moteur')
        await page.keyboard.up('Space')
        await page.click('#visit')
        await page.getByText('ANNULER', { exact: true }).waitFor()
        await page.getByText('EMBARQUER', { exact: true }).waitFor({ timeout: 45000 })
        assert.match(await page.textContent('#height'), /Coquillages/)
        await page.keyboard.press('KeyE')
        await page.getByText('Décollage', { exact: true }).waitFor()
        await page.getByText('SE POSER', { exact: true }).waitFor({ timeout: 8000 })
        await page.click('#pause')
        assert.match(await page.textContent('#report p'), /variomètre/)
        await page.click('#again')
        await page.click('#pause')
        await page.click('#menu')
        await craftShown()
        await page.keyboard.press('KeyC')
        assert.equal(await page.textContent('#craft b'), 'HYDRAVION')
        await page.click('#back')
      } else if (route === 'sky') {
        await page.click('#launch')
        await page.waitForSelector('#atlas')
        await page.waitForFunction(() => document.querySelector('#atlas').getContext('2d')
          .getImageData(160, 105, 1, 1).data[3] > 0)
        await page.keyboard.down('Space')
        await page.waitForSelector('#bindings .held')
        assert.match(await page.textContent('#bindings .held'), /Turbo/)
        await page.keyboard.up('Space')
        await page.keyboard.press('KeyE')
        await page.getByText('ACCOSTER', { exact: true }).waitFor()
        await page.click('#visit')
        await page.getByText('EMBARQUER', { exact: true }).waitFor()
        assert.match(await page.textContent('#height'), /Coquillages/)
        assert.ok(await page.isHidden('#atlas'))
        await page.keyboard.press('KeyE')
        await page.getByText('ACCOSTER', { exact: true }).waitFor()
        await page.keyboard.down('Space')
        await page.getByText('AMERRIR', { exact: true }).waitFor()
        await page.keyboard.up('Space')
        await page.keyboard.down('ArrowUp')
        await page.getByText('En orbite', { exact: true }).waitFor({ timeout: 35000 })
        await page.keyboard.up('ArrowUp')
        assert.ok(await page.isHidden('#atlas'))
        await page.getByText('REDESCENDRE', { exact: true }).click()
        await page.waitForSelector('#atlas')
        await page.click('#pause')
        await page.click('#report a')
      } else if (route === 'lanterne') {
        // Les ombres arrivent sur le héros immobile et l'épée frappe seule.
        await page.click('#go')
        await page.waitForFunction(() => document.querySelector('#kills').textContent !== '0', null, { timeout: 25000 })
        assert.match(await page.textContent('#clock'), /^00:\d\d$/)
        await page.click('#pause')
        assert.equal(await page.textContent('#panel h1'), 'PAUSE')
        await page.click('nav a')
      } else if (route === 'monster') {
        await page.click('#go')
        await page.keyboard.down('ArrowUp')
        await page.waitForFunction(() => document.querySelector('#points').textContent !== '0')
        await page.keyboard.up('ArrowUp')
        await page.click('#pause')
        await page.click('nav a')
      } else if (route === 'foot') {
        await page.click('#intro button')
        await page.keyboard.press('KeyX')
        await page.click('#pause')
        await page.click('#resume')
        await page.click('#bar a')
      } else if (route === 'raid') {
        await page.click('#go')
        await page.waitForSelector('#hud:not([hidden])', { state: 'attached' })
        assert.match(await page.textContent('#floor'), /ÉTAGE 1/)
        await page.keyboard.down('KeyW')
        await page.waitForTimeout(300)
        await page.keyboard.up('KeyW')
        await page.keyboard.press('Space')
        await page.keyboard.down('KeyF')
        await page.waitForTimeout(400)
        await page.keyboard.up('KeyF')
        assert.ok(await page.evaluate(() => parseFloat(document.querySelector('#heat i').style.width) > 0), 'le tir doit chauffer l’arme')
        await page.keyboard.press('ShiftLeft')
        // Échap libère le pointeur verrouillé et met la partie en pause.
        await page.keyboard.press('Escape')
        await page.waitForSelector('#report:not([hidden])')
        assert.equal(await page.textContent('#report h2'), 'PAUSE')
        await page.click('#again')
        await page.waitForSelector('#report', { state: 'hidden' })
        await page.waitForTimeout(400)
        await page.keyboard.press('Escape')
        await page.waitForSelector('#report:not([hidden])')
        await page.click('#report a')
      } else if (route === 'pocket') {
        await page.click('#go')
        await page.waitForSelector('#hud:not([hidden])', { state: 'attached' })
        await page.click('aside a')
      } else {
        await page.waitForSelector('#go')
        assert.equal(await page.getAttribute('#mapPicker .selected', 'data-map'), route)
        if (route === 'nova') {
          assert.equal(await page.locator('#picker #mapPicker button:visible').count(),7)
          await page.click('[data-map="docks"]')
          await page.keyboard.press('KeyM')
          assert.equal(await page.getAttribute('#mapPicker .selected','data-map'),'mars')
        }
        if (route === 'highway') {
          assert.equal(await page.locator('#paint').count(), 0)
          const cards = page.locator('#models .vcard:visible')
          assert.equal(await cards.count(), 7)
          for (const card of await cards.all()) {
            const paint = card.locator('.vpaint')
            const arrows = paint.locator('button')
            assert.equal(await arrows.count(), 2)
            await arrows.first().click()
            assert.equal(await card.locator('.vselect').getAttribute('aria-pressed'), 'true')
            assert.equal(await paint.getAttribute('data-skin'), '2')
            await arrows.last().click()
            assert.equal(await paint.getAttribute('data-skin'), '0')
            await page.keyboard.press('KeyC')
            assert.equal(await paint.getAttribute('data-skin'), '1')
          }
          await page.reload()
          await page.waitForSelector('#models .vpaint:visible')
          assert.equal(await page.locator('.vpaint[data-skin="1"]:visible').count(), 7)
        }
        if (route === 'heat' || route === 'salon') {
          assert.equal(await page.locator('.vpaint:visible').count(), 0)
        }
        await page.click('#go')
        await page.waitForSelector('#picker', { state: 'hidden' })
        if (route === 'heat') {
          await page.click('.siteBtn:nth-child(3)')
          await page.click('#armCards button:first-child')
          await page.click('#heatShop button:last-child')
        }
        await page.waitForTimeout(500)
        await page.keyboard.press('Escape')
        await page.click('.toHub')
      }
      await page.waitForSelector('#library')
      assert.deepEqual(errors, [])
      console.log('OK', route)
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
