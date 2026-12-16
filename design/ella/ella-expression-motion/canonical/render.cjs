// Re-export the six SVGs and rasterise their comparison at 2x using local fonts.
// Requires Playwright and Chrome. No dev server or external assets are needed.
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const { moods } = require('./moods.js')
const { CROP, SIZE, exportPoses } = require('./draw.js')

const palette = [
  ['Body', '9347DD'], ['Face', '262626'],
  ['Blush & tongue', 'FF3181'], ['Glint & teeth', 'FFFFFF'],
]

const styles = `
  body { padding: 55px 68px 54px }
  .head, .palette, .pair, .palette>div { display:flex; align-items:center }
  .head { justify-content:space-between; padding:0 12px 40px; border-bottom:2px solid #ece5f3 }
  .head h2 { font-size:79px }
  .head h2 span { color:var(--purple) }
  .head p { font-size:28px; color:var(--muted); margin:10px 0 0 3px }
  .palette { gap:36px }
  .palette>div { gap:13px; font-weight:700; font-size:21px }
  .chip { width:47px; height:47px; border-radius:50% }
  .palette>div:last-child .chip { border:2px solid #e1dbe9 }
  .palette span { display:block; font-weight:500; color:#746880; font-size:20px; letter-spacing:.035em }
  .list { display:grid; grid-template-columns:repeat(3,1fr); gap:0 52px }
  .mood { text-align:center; padding:35px 0 8px }
  .pair { justify-content:center; gap:5px; height:270px; margin-bottom:14px }
  .peek, .full { width:255px }
  .peek { position:relative; overflow:hidden; border-radius:26px; background:var(--lilac); aspect-ratio:420/292 }
  .peek img { width:100%; position:absolute; bottom:0; transform:translateY(${100*(1-CROP/SIZE)}%) }
  .mood h2 { font-size:44px; line-height:1.12 }
  .mood p { font-size:25px; color:#504658; margin-top:6px }
  .timing { margin-top:5px; color:var(--deep); font-weight:700; font-size:20px }
  .mood:nth-child(-n+3) { border-bottom:2px solid #ece5f3; padding-bottom:42px }
`

async function render() {
  exportPoses()
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1780, height: 800 }, deviceScaleFactor: 2 })
    await page.goto(pathToFileURL(path.join(__dirname, 'index.html')).href)
    await page.addStyleTag({ content: styles })
    await page.evaluate(async html => {
      document.body.innerHTML = html
      await Promise.all([...document.images].map(img => img.decode()))
      await document.fonts.ready
      for (const font of document.fonts) {
        if (font.status === 'error') throw new Error('Font did not load: ' + font.family)
      }
    }, `
      <div class="head">
        <div>
          <h2><span>Ella’s</span> expressions</h2>
          <p>Full body and card crop</p>
        </div>
        <div class="palette">${palette.map(([label, hex]) => `
          <div><div class="chip" style="background:#${hex}"></div>
          <div>${label}<span>#${hex}</span></div></div>`).join('')}
        </div>
      </div>
      <div class="list">${moods.map(m => `
        <div class="mood">
          <div class="pair"><img class="full" src="moods/${m.id}.svg">
            <div class="peek"><img src="moods/${m.id}.svg"></div>
          </div>
          <h2>${m.name}</h2>
          <p>${m.motion}</p>
          <div class="timing">${m.timing.replace('s ', 's · ')}</div>
        </div>`).join('')}
      </div>`)
    await page.screenshot({ path: path.join(__dirname, 'overview.png'), fullPage: true })
  } finally {
    await browser.close()
  }
}

render().catch(error => {
  console.error(error)
  process.exitCode = 1
})
