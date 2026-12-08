'use strict';
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer');
const routes = ['/', '/work/', '/work/eks-upgrades/', '/work/restore-automation/', '/work/helm-delivery/', '/work/elk-gp3/', '/toolkit/'];
const base = process.env.BASE_URL || 'http://127.0.0.1:18743';
const local = process.env.BASE_URL ? null : spawn('python3', ['-m','http.server','18743','--bind','127.0.0.1'], {cwd:path.resolve(__dirname,'..'),stdio:'ignore'});
async function verify() {
  let browser;
  try {
    browser = await puppeteer.launch({headless:true, executablePath:process.env.CHROME_BIN || undefined,args:['--no-first-run','--disable-background-networking']});
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    const errors=[],ids=new Map(),links=new Set();
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',r=>{ if (r.status()>=400&&!r.url().endsWith('/favicon.ico')) errors.push(r.status()+' '+r.url()); });
    for (const width of [1440,768,390,320]) {
      await page.setViewport({width,height:width>900?1000:844});
      for (const route of routes) {
        const response = await page.goto(base+route,{waitUntil:'load'});
        assert.equal(response.status(),200,route);
        await page.evaluate(()=>document.fonts.ready);
        const state = await page.evaluate(()=>({
          scroll:document.documentElement.scrollWidth,
          h1:document.querySelectorAll('main h1').length,
          canonical:document.querySelector('[rel=canonical]')?.href,
          ids:[...document.querySelectorAll('[id]')].map(e=>e.id),
          links:[...document.querySelectorAll('a')].map(e=>e.getAttribute('href')),
          images:[...document.images].every(e=>e.complete&&e.naturalWidth>0),
          fonts:[...document.fonts].some(e=>e.family==='Manrope'&&e.status==='loaded'),
          portrait:!!document.querySelector('canvas,[data-portrait],img[src*="abhijit"],script[src*="portrait"]')
        }));
        assert(state.scroll<=width,route+' overflows at '+width+' px: '+state.scroll);
        assert.equal(state.h1,1,route);
        assert.equal(state.canonical,'https://arisht.com'+route);
        assert(state.images&&state.fonts&&!state.portrait,JSON.stringify(state));
        assert.equal(state.ids.length,new Set(state.ids).size);
        ids.set(route,new Set(state.ids));
        state.links.filter(x=>x?.startsWith('/')).forEach(x=>links.add(x));
        if(process.env.SHOTS&&[1440,390].includes(width)){
          fs.mkdirSync(process.env.SHOTS,{recursive:true});
          await page.screenshot({path:path.join(process.env.SHOTS,(route==='/'?'home':route.split('/').filter(Boolean).pop())+'-'+width+'.png'),fullPage:true});
        }
      }
      console.log('Seven routes visibly fit '+width+'px.');
    }
    for (const link of links) {
      const [route,anchor] = link.split('#');
      assert(ids.has(route),link);
      if(anchor) assert(ids.get(route).has(anchor),link);
    }
    await page.goto(base+'/',{waitUntil:'load'});
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
    await page.click('a[href="#selected-work"]');
    assert.equal(new URL(page.url()).hash,'#selected-work');
    await page.goto(base+'/work/restore-automation/#lab-title',{waitUntil:'load'});
    for(const [scenario,expected] of [['ready','Passed.'],['scope','Stopped before restore. This environment'],['backup','Stopped before restore. The requested backup'],['health','Verification failed.']]){
      await page.select('#scenario',scenario);
      await page.click('button[type=submit]');
      assert((await page.$eval('output',e=>e.textContent)).startsWith(expected),scenario);
    }
    await page.click('button[type=reset]');
    assert.equal(await page.$eval('output',e=>e.textContent),'Choose a scenario and run the checks.');
    await page.setJavaScriptEnabled(false);
    await page.goto(base+'/',{waitUntil:'load'});
    assert.equal(await page.$$eval('.work-card',els=>els.length),3);
    assert.deepEqual(errors,[]);
    console.log('Links, anchors, skip navigation, four recovery scenarios, reset and no-JS homepage pass.');
  } finally {if(browser) await browser.close(); local?.kill();}
}
verify().catch(err=>{console.error(err);process.exitCode=1;});
