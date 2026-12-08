/* Run from the site with node tests/portfolio.cjs. Chrome never contacts a remote site. */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.resolve(process.env.PORTFOLIO_QA || path.join(root, '..', 'qa'));
const online = process.env.PORTFOLIO_LIVE === '1';
const origin = online ? 'https://arisht.com' : 'http://portfolio.test';
const routes = new Map([
  ['/', 'home'],
  ['/work/', 'work'],
  ['/toolkit/', 'skills'],
  ['/work/eks-upgrades/', 'eks'],
  ['/work/restore-automation/', 'recovery'],
  ['/work/helm-delivery/', 'delivery'],
  ['/work/elk-gp3/', 'elk']
]);
const marks = ['Kubernetes', 'AWS EKS', 'Alibaba Cloud', 'Terraform', 'Argo CD',
  'Helm', 'GitLab CI', 'Prometheus', 'Grafana'];
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.svg': 'image/svg+xml'
};
const desktop = {width: 1440, height: 900, deviceScaleFactor: 1};
const phone = {width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function checkFiles() {
  for (const route of routes.keys()) {
    const html = await fs.readFile(path.join(root, route, 'index.html'), 'utf8');
    assert.ok(html.includes(`rel="canonical" href="https://arisht.com${route}"`), route);
  }
  const home = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  assert.match(home, /<canvas\b[^>]*aria-hidden="true"/, 'The portrait needs a depth-rendered canvas');
  assert.match(home, /<img\b[^>]*abhijit-painted\.webp[^>]*alt="[^"]+"/);
}

async function run() {
  await checkFiles();
  if (process.argv.includes('--static')) return;
  const puppeteer = require(process.env.PUPPETEER_PATH || path.join(os.homedir(), 'node_modules/puppeteer'));
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, pipe: true,
    args: ['--no-first-run', '--disable-background-networking', '--disable-component-update',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  const errors = [];
  await fs.mkdir(out, {recursive: true});
  try {
    async function page(viewport) {
      const tab = await browser.newPage();
      await tab.setViewport(viewport);
      tab.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
      tab.on('console', message => { if (['error','warning'].includes(message.type())) console.error(message.type(), message.text()); });
      tab.on('requestfailed', request => console.error('request failed', request.url(), request.failure()));
      await tab.setRequestInterception(true);
      tab.on('request', async request => {
        const url = new URL(request.url());
        if (url.origin !== origin) return request.abort();
        if (online) return request.continue();
        if (url.pathname === '/favicon.ico') return request.respond({status: 204});
        const file = path.join(root, url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
        try {
          const body = await fs.readFile(file);
          await request.respond({status: 200, contentType: types[path.extname(file)], body});
        } catch {
          errors.push('Missing local request ' + url.pathname);
          if (!request.isInterceptResolutionHandled()) await request.respond({status: 404});
        }
      });
      return tab;
    }

    async function open(tab, route = '/') {
      await tab.bringToFront();
      const response = await tab.goto(origin + route, {waitUntil: 'load'});
      assert.equal(response.status(), 200, route);
    }

    async function traceGL(tab) {
      await tab.evaluateOnNewDocument(() => {
        const gl = WebGLRenderingContext.prototype;
        const uniforms = new WeakMap();
        const location = gl.getUniformLocation;
        const set = gl.uniform2f;
        const draw = gl.drawElements;
        const upload = gl.texImage2D;
        window.portraitGL = {frames: 0, textures: 0};
        gl.getUniformLocation = function (program, name) {
          const result = location.call(this, program, name);
          if (result) uniforms.set(result, name);
          return result;
        };
        gl.uniform2f = function (uniform, x, y) {
          const name = uniforms.get(uniform);
          if (name) window.portraitGL[name] = [x, y];
          return set.call(this, uniform, x, y);
        };
        gl.drawElements = function (...args) {
          const result = draw.apply(this, args);
          window.portraitGL.frames++;
          return result;
        };
        gl.texImage2D = function (...args) {
          window.portraitGL.textures++;
          return upload.apply(this, args);
        };
      });
    }

    const live = async tab => {
      try { await tab.waitForFunction(() => document.querySelector('[data-portrait-live]'), {timeout: 7000}); }
      catch (error) {
        console.error(await tab.evaluate(() => ({
          hidden: document.hidden, visibility: document.visibilityState,
          reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
          canvas: document.querySelector('canvas')?.getBoundingClientRect().toJSON(),
          newGL: !!document.createElement('canvas').getContext('webgl'), tracked: window.portraitGL
        })));
        throw error;
      }
    };
    const state = tab => tab.evaluate(() => window.portraitGL);
    const stageBox = tab => tab.$eval('[data-portrait]', stage => stage.getBoundingClientRect().toJSON());
    const shot = (tab, name, options) => tab.screenshot({path: path.join(out, name + '.png'), ...options});
    const captureFace = async (tab, name) => {
      const box = await stageBox(tab);
      const clip = {
        x: Math.max(0, Math.round(box.left + box.width * .18)),
        y: Math.max(0, Math.round(box.top + box.height * .05)),
        width: Math.round(box.width * .64),
        height: Math.round(box.height * .66)
      };
      return shot(tab, name, {clip, captureBeyondViewport: false});
    };
    async function changedPixels(tab, first, second) {
      return tab.evaluate(async ([a, b]) => {
        const load = data => createImageBitmap(new Blob([
          Uint8Array.from(atob(data), character => character.charCodeAt(0))
        ], {type: 'image/png'}));
        const [imageA, imageB] = await Promise.all([load(a), load(b)]);
        const canvas = new OffscreenCanvas(imageA.width, imageA.height);
        const context = canvas.getContext('2d', {willReadFrequently: true});
        context.drawImage(imageA, 0, 0);
        const pixelsA = context.getImageData(0, 0, imageA.width, imageA.height).data;
        context.drawImage(imageB, 0, 0);
        const pixelsB = context.getImageData(0, 0, imageA.width, imageA.height).data;
        let different = 0;
        for (let i = 0; i < pixelsA.length; i += 4) {
          const delta = Math.abs(pixelsA[i] - pixelsB[i]) + Math.abs(pixelsA[i + 1] - pixelsB[i + 1]) +
            Math.abs(pixelsA[i + 2] - pixelsB[i + 2]);
          if (delta > 36) different++;
        }
        return different;
      }, [Buffer.from(first).toString('base64'), Buffer.from(second).toString('base64')]);
    }

    const wide = await page(desktop);
    await traceGL(wide);
    const narrow = await page(phone);
    await traceGL(narrow);
    for (const [device, tab] of [['desktop', wide], ['iphone', narrow]]) {
      for (const [route, slug] of routes) {
        await open(tab, route);
        const inspection = await tab.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth,
          h1: document.querySelectorAll('h1').length,
          canonical: document.querySelector('link[rel=canonical]').href,
          brokenImages: [...document.images].filter(image => !image.naturalWidth).map(image => image.src),
          links: [...document.querySelectorAll('a[href^="/"], a[href^="#"]')].map(link => link.getAttribute('href'))
        }));
        assert.equal(inspection.overflow, false, device + ' ' + route);
        assert.equal(inspection.h1, 1, route);
        assert.equal(inspection.canonical, 'https://arisht.com' + route);
        assert.deepEqual(inspection.brokenImages, []);
        for (const link of inspection.links) {
          const target = new URL(link, origin + route);
          assert.ok(routes.has(target.pathname), link);
          if (target.hash) {
            const html = await fs.readFile(path.join(root, target.pathname, 'index.html'), 'utf8');
            assert.ok(html.includes('id="' + target.hash.slice(1) + '"'), link);
          }
        }
        if (route === '/') {
          await live(tab);
          assert.deepEqual(await tab.$$eval('.tech-stack a span', nodes => nodes.map(node => node.textContent)), marks);
        }
        await shot(tab, device + '-' + slug, {fullPage: true});
      }
    }

    for (const width of [320, 670, 768, 820, 1030, 1031]) {
      await narrow.setViewport({...phone, width});
      await open(narrow);
      const overflow = await narrow.evaluate(() => document.documentElement.scrollWidth > innerWidth ||
        [...document.querySelectorAll('.tech-stack a')].some(link => link.scrollWidth > link.clientWidth));
      assert.equal(overflow, false, 'layout at ' + width);
    }
    await narrow.setViewport(phone);

    await open(wide);
    await live(wide);
    await wide.keyboard.press('Tab');
    assert.equal(await wide.evaluate(() => document.activeElement.textContent), 'Skip to content');
    await wide.keyboard.press('Enter');
    assert.equal(await wide.evaluate(() => document.activeElement.id), 'main');
    await wide.evaluate(() => window.scrollTo(0, 0));
    const box = await stageBox(wide);
    assert.ok(box.left > 10 && box.right < desktop.width - 10);
    await shot(wide, 'desktop-neutral-1440x900');
    const frame = await state(wide);
    assert.ok(frame.frames >= 3 && frame.textures > 0, 'The bust and two eye patches drew');
    await wide.mouse.move(8, 370);
    await wide.waitForFunction(() => window.portraitGL.uTurn?.[0] < -.20 && window.portraitGL.uLook?.[0] < -4);
    await pause(320);
    const left = await captureFace(wide, 'desktop-face-left');
    await shot(wide, 'desktop-left-1440x900');
    await wide.mouse.move(1433, 370);
    await wide.waitForFunction(() => window.portraitGL.uTurn?.[0] > .20 && window.portraitGL.uLook?.[0] > 4);
    await pause(320);
    const right = await captureFace(wide, 'desktop-face-right');
    await shot(wide, 'desktop-right-1440x900');
    const difference = await changedPixels(wide, left, right);
    assert.ok(difference > 2500, 'Visible face pixels must move, changed ' + difference);
    await wide.mouse.move(box.left + box.width * .5, 40);
    await wide.waitForFunction(() => window.portraitGL.uTurn?.[1] < -.06);
    await wide.mouse.move(box.left + box.width * .5, 850);
    await wide.waitForFunction(() => window.portraitGL.uTurn?.[1] > .06);
    await wide.mouse.move(box.left + box.width * .48, box.top + box.height * .34);
    await pause(650);
    const pitchBeforeScroll = (await state(wide)).uTurn[1];
    await wide.evaluate(() => window.scrollTo({top: 130, behavior: 'instant'}));
    await wide.waitForFunction(before => window.portraitGL.uTurn[1] - before > .035, {}, pitchBeforeScroll);
    await wide.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await pause(350);
    const offscreen = (await state(wide)).frames;
    await wide.mouse.move(10, 40);
    await pause(150);
    assert.equal((await state(wide)).frames, offscreen, 'Offscreen portrait should stop drawing');

    await open(narrow);
    await live(narrow);
    await shot(narrow, 'iphone-neutral-390x844');
    const mobileBox = await stageBox(narrow);
    const y = Math.round(Math.min(770, mobileBox.top + mobileBox.height * .54));
    assert.ok(y > mobileBox.top + 20 && y < mobileBox.bottom - 20);
    const client = await narrow.createCDPSession();
    const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', {type, touchPoints});
    await touch('touchStart', {x: 215, y});
    await touch('touchMove', {x: 163, y});
    await touch('touchMove', {x: 101, y});
    await narrow.waitForFunction(() => window.portraitGL.uTurn?.[0] < -.16);
    await shot(narrow, 'iphone-touch-left-390x844');
    assert.equal(await narrow.evaluate(() => scrollY), 0);
    await touch('touchMove', {x: 323, y});
    await narrow.waitForFunction(() => window.portraitGL.uTurn?.[0] > .16);
    await shot(narrow, 'iphone-touch-right-390x844');
    await touch('touchEnd');
    await narrow.waitForFunction(() => Math.abs(window.portraitGL.uTurn?.[0]) < .005);
    await touch('touchStart', {x: 195, y});
    for (const offset of [24, 48, 82, 120, 160, 200]) {
      await touch('touchMove', {x: 195, y: y - offset});
      await pause(25);
    }
    await touch('touchEnd');
    await narrow.waitForFunction(() => scrollY > 70);
    assert.ok(Math.abs((await state(narrow)).uTurn[0]) < .01);
    await shot(narrow, 'iphone-after-vertical-scroll');
    await narrow.evaluate(() => window.scrollTo(0, 0));
    await narrow.waitForFunction(() => scrollY === 0);
    await touch('touchStart', {x: 146, y, id: 1}, {x: 244, y, id: 2});
    for (const offset of [15, 30, 45, 65]) {
      await touch('touchMove', {x: 146 - offset, y, id: 1}, {x: 244 + offset, y, id: 2});
      await pause(35);
    }
    await touch('touchEnd');
    await narrow.waitForFunction(() => visualViewport.scale > 1.05);
    await shot(narrow, 'iphone-pinch-zoom');

    const assertStill = tab => tab.evaluate(() => {
      const stage = document.querySelector('[data-portrait]');
      const image = stage.querySelector('img');
      const canvas = stage.querySelector('canvas');
      return !stage.hasAttribute('data-portrait-live') && image.naturalWidth > 0 &&
        getComputedStyle(image).visibility === 'visible' && getComputedStyle(canvas).visibility === 'hidden';
    });
    await open(wide);
    await live(wide);
    const lost = await wide.$eval('canvas', canvas => {
      const extension = canvas.getContext('webgl').getExtension('WEBGL_lose_context');
      if (extension) {
        window.restorePortraitContext = () => extension.restoreContext();
        extension.loseContext();
      }
      return Boolean(extension);
    });
    assert.ok(lost, 'WebGL context-loss extension required');
    await wide.waitForFunction(() => !document.querySelector('[data-portrait-live]'));
    assert.ok(await assertStill(wide));
    await shot(wide, 'fallback-context-loss');
    await wide.evaluate(() => window.restorePortraitContext());
    await live(wide);

    await wide.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}]);
    await wide.waitForFunction(() => !document.querySelector('[data-portrait-live]'));
    assert.ok(await assertStill(wide));
    await shot(wide, 'fallback-reduced-motion');
    await wide.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'no-preference'}]);
    await live(wide);

    const disabled = await page(desktop);
    await disabled.evaluateOnNewDocument(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith('webgl') ? null : get.call(this, type, ...args);
      };
    });
    await open(disabled);
    assert.ok(await assertStill(disabled));
    await shot(disabled, 'fallback-no-webgl');
    await disabled.setJavaScriptEnabled(false);
    await open(disabled);
    assert.ok(await assertStill(disabled));
    await shot(disabled, 'fallback-no-js');
    await disabled.setViewport(phone);
    await open(disabled);
    assert.ok(await assertStill(disabled));
    await shot(disabled, 'iphone-fallback-no-js-390x844');

    await open(wide, '/work/restore-automation/');
    for (const [scenario, message] of Object.entries({
      ready: 'Passed:', scope: 'Stopped before restore:', backup: 'requested backup', health: 'Verification failed:'
    })) {
      await wide.select('#scenario', scenario);
      await wide.click('button[type=submit]');
      assert.ok((await wide.$eval('output', node => node.textContent)).includes(message));
    }
    await wide.click('button[type=reset]');
    assert.equal(await wide.$eval('output', node => node.textContent), 'Choose a scenario and run the checks.');
    assert.deepEqual(errors, []);
    console.log('Chrome QA passed. Face pixels changed left to right:', difference);
    console.log('Screenshots in', out);
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
