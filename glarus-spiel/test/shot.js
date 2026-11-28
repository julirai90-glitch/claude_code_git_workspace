// Quick screenshot helper: node test/shot.js <out.jpg> [desktop|phone] [script]
const path = require('path');
const { open } = require('./lib');
(async () => {
  const [out = '/dev/shm/glspiel/a.jpg', dev = 'desktop', script] = process.argv.slice(2);
  const { browser, page, errors } = await open(dev);
  if (script) console.log(await page.evaluate(script));
  await page.waitForTimeout(700);
  await page.screenshot({ path: out, type: 'jpeg', quality: 72 });
  if (errors.length) console.log('ERRORS', errors.slice(0, 8));
  await browser.close();
})();
