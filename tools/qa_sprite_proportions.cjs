const fs = require('fs'), path = require('path'), http = require('http'), assert = require('assert');
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'output/sprite-fix');
async function main() {
  const report = {sheets: {}, browser: []};
  const sheets = {};
  require('vm').runInNewContext(fs.readFileSync(path.join(root, 'assets/swifty/sheets.js'), 'utf8'), {window: sheets});
  for (const [key, m] of Object.entries(sheets.SWIFTY_SHEETS)) {
    if (!m.src) continue;
    const image = await sharp(path.join(root, m.src)).metadata();
    assert.equal(image.width, m.w * m.cols, key + ' sheet width');
    assert.equal(image.height, m.h * m.rows, key + ' sheet height');
    report.sheets[key] = {width: image.width, height: image.height};
  }
  const stable = JSON.parse(fs.readFileSync(path.join(out, 'stable-registration.json')));
  for (const key of ['wave','hint','tryagain','cheer']) {
    assert.equal(sheets.SWIFTY_SHEETS[key].src, stable.keys[key].file, 'Use the replacement '+key+' sheet');
    assert(stable.keys[key].transforms.every(f=>f.scaleX===1&&f.scaleY===1), 'No frame scaling: '+key);
  }
  const server = http.createServer((q, r) => {
    const file = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(file, (e, b) => {
      r.statusCode = e ? 404 : 200;
      r.setHeader('Content-Type', ({'.html':'text/html', '.js':'text/javascript', '.css':'text/css',
        '.webp':'image/webp', '.json':'application/json', '.ogg':'audio/ogg'})[path.extname(file)] || 'application/octet-stream');
      r.end(e ? '' : b);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
  try {
    for (const mode of ['local','http']) for (const viewport of [{width:1333,height:750}, {width:1920,height:1080}, {width:750,height:1000}]) {
      const page = await browser.newPage({viewport}), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(mode==='local' ? require('url').pathToFileURL(path.join(root,'index.html')).href :
        'http://127.0.0.1:' + server.address().port + '/index.html');
      assert(await page.evaluate(()=>SWIFTY_SHEETS.wave.src.endsWith('wave-stable.webp')), 'Load the new wave descriptor');
      await page.waitForFunction(() => !!document.querySelector('canvas.sg-mascot'));
      const landing = await page.locator('canvas.sg-mascot').evaluate(e => ({width:e.clientWidth,height:e.getBoundingClientRect().height,
        ratio:e.getBoundingClientRect().width/e.getBoundingClientRect().height, frame:e.dataset.swiftieFrame}));
      assert(Math.abs(landing.ratio - 560/550) < .005, 'Landing must preserve the frame aspect ratio');
      await page.bringToFront();
      await page.waitForFunction(start=>document.querySelector('canvas.sg-mascot').dataset.swiftieFrame!==start,landing.frame,{timeout:7000});
      await page.screenshot({path:path.join(out, 'cover-' + mode + '-' + viewport.width + '.png')});
      await page.evaluate(() => {document.getElementById('bootLoader')?.remove();document.getElementById('startGate').classList.add('hidden');document.body.classList.remove('is-start');mountSlideNow(3);beginNavigation();clearHost();});
      for (const mood of ['hint', 'tryagain', 'celebrate']) {
        await page.evaluate(m => setSwMood(m), mood);
        await page.waitForFunction(() => document.getElementById('swBuddyImg').dataset.swiftieSprite);
        const geometry = await page.locator('#swBuddyImg').evaluate(e => {
          const [bw,bh] = e.style.backgroundSize.split(' ').map(parseFloat);
          return {ratio:bw/bh,width:e.clientWidth,height:e.clientHeight,frame:e.dataset.swiftieFrame};
        });
        assert(Math.abs(geometry.ratio - 1) < .001, mood + ' must remain square');
        assert(await page.locator('#swBuddyImg').evaluate(e=>e.style.backgroundImage.includes('-stable.webp')), 'Use replacement reaction art');
        if(viewport.width===1333) await page.locator('#swBuddy').screenshot({path:path.join(out,'avatar-'+mode+'-'+mood+'.png')});
        await page.waitForFunction(start=>document.getElementById('swBuddyImg').dataset.swiftieFrame!==start,geometry.frame,{timeout:7000});
      }
      await page.evaluate(() => mountSlideNow(13));
      await page.waitForTimeout(1800);
      const celebration = await page.locator('.swc-art').first().evaluate(e => ({ratio:e.clientWidth/e.clientHeight,
        frame:e.parentElement.dataset.f,sheet:e.parentElement.dataset.sheet}));
      assert(Math.abs(celebration.ratio - 720/585) < .005, 'Celebration must preserve its native ratio');
      await page.screenshot({path:path.join(out, 'celebration-' + mode + '-' + viewport.width + '.png')});
      assert.deepEqual(errors, [], 'No browser exceptions');
      report.browser.push({mode,viewport, landing, celebration, errors});
      await page.close();
    }
    // The lesson is also distributed as a directly opened HTML file.
    const page = await browser.newPage();
    await page.goto(require('url').pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForFunction(() => !!document.querySelector('canvas.sg-mascot'));
    assert(await page.locator('canvas.sg-mascot').getAttribute('data-swiftie-sprite') === 'wave');
    report.localFile = 'PASS';
    await page.close();
    fs.writeFileSync(path.join(out, 'qa.json'), JSON.stringify(report, null, 2));
    console.log('PASS: sheet grids, source proportions, cover/avatar/celebration playback at three viewport sizes, and local-file loading.');
  } finally {await browser.close(); server.close();}
}
main().catch(e => {console.error(e); process.exitCode = 1;});
