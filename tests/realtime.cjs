// Run against the browser's own clock. Never change the game's internal state.
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const {chromium} = require('playwright')

async function play(browser) {
  const page = await browser.newPage({viewport: {width:1280, height:840}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const file = path.resolve(process.argv[2] || 'demo.html')
  await page.goto(pathToFileURL(file).href)
  await page.click('[data-locale="en"]')
  await page.click('#play')
  for (const id of ['outlet', 'cut', 'buzzer']) {
    await page.waitForSelector('body[data-beat='+id+'][data-phase=live]', {timeout:14000})
    const box = await page.locator('#target').boundingBox()
    await page.mouse.move(box.x+box.width*.48, box.y+box.height*.5, {steps:3})
    await page.mouse.down()
    if (id === 'outlet') {
      await page.waitForFunction(() => document.body.dataset.phase === 'fly', null, {timeout:5500})
    } else {
      // Visibility polling can skip a whole green interval. Observe the
      // rendered mark on each animation frame and release through the mouse.
      await page.waitForFunction(() => document.querySelector('#meter').dataset.green === 'true',
                                 null, {polling:'raf', timeout:4500})
    }
    await page.mouse.up()
    await page.waitForFunction(() => ['return','miss','end'].includes(document.body.dataset.phase),
                               null, {timeout:5000})
    assert.notEqual(await page.getAttribute('body', 'data-phase'), 'miss',
                    id+' / '+await page.textContent('#resultBody'))
  }
  await page.waitForSelector('body[data-phase=end]')
  assert.equal(await page.textContent('#resultTag'), 'TIDE 64 – 63 ROCK')
  assert.match(await page.textContent('#resultBody'), /Points 2 \/ 2.*Plays 3 \/ 3/)
  assert.deepEqual(errors, [])
  console.log('PASS real-time mouse · 3/3 plays, 64–63')
}

;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || undefined})
  try {await play(browser)}
  finally {await browser.close()}
})().catch(error => {console.error(error);process.exitCode=1})
