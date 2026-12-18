// Exerce les pages locales telles quelles, avec la CSP et sans serveur.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const entry = pathToFileURL(path.resolve(__dirname, '../index.html')).href

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const errors = []
    const page = await browser.newPage({ viewport: { width: 1180, height: 720 } })
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
    await page.goto(entry)
    await page.waitForSelector('#library .box')
    assert.equal(await page.locator('#library .box').count(), 6)

    for (const route of ['sky', 'foot', 'heat', 'miami', 'salon', 'pocket', 'tokyo', 'times', 'highway']) {
      if (route === 'sky') await page.click('#play')
      else await page.goto(entry + '#' + route)
      if (route === 'sky') {
        await page.click('#launch')
        await page.keyboard.down('Space')
        await page.waitForSelector('#bindings .held')
        assert.match(await page.textContent('#bindings .held'), /Turbo/)
        await page.keyboard.up('Space')
        await page.click('#pause')
        await page.click('#report a')
      } else if (route === 'foot') {
        await page.click('#intro button')
        await page.keyboard.press('KeyX')
        await page.click('#pause')
        await page.click('#resume')
        await page.click('#bar a')
      } else if (route === 'pocket') {
        await page.click('#go')
        await page.waitForSelector('#hud:not([hidden])', { state: 'attached' })
        await page.click('aside a')
      } else {
        await page.waitForSelector('#go')
        assert.equal(await page.getAttribute('#mapPicker .selected', 'data-map'), route)
        await page.click('#go')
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
