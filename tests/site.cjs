'use strict';
// Run "node tests/site.cjs" with Puppeteer/Chrome available. BASE_URL tests a preview instead.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const puppeteer=require(process.env.PUPPETEER_MODULE||'puppeteer');
const routes=['/','/work/','/work/eks-upgrades/','/work/restore-automation/','/work/helm-delivery/','/work/elk-gp3/','/toolkit/','/credentials/'];
const base=(process.env.BASE_URL||'http://127.0.0.1:18743').replace(/\/$/,'');
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','18743','--bind','127.0.0.1'],{cwd:path.resolve(__dirname,'..'),stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const shots=process.env.SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function snap(p,name){if(shots)await p.screenshot({path:path.join(shots,name+'.png')});}
async function snapArt(p){// ElementHandle.screenshot scrolls the whole oversized canvas into view, changing the
 // sticky exhibit's active chapter. Capture a viewport clip without scrolling instead.
 const clip=await p.$eval('.model-mount canvas',el=>{
   const r=el.getBoundingClientRect(),x=Math.max(0,r.left),y=Math.max(0,r.top);
   return {x,y,width:Math.min(innerWidth,r.right)-x,height:Math.min(innerHeight,r.bottom)-y};
 });
 const shot=await p.screenshot({encoding:'base64',captureBeyondViewport:false});return p.evaluate(async (data,crop)=>{
 const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
 const c=document.createElement('canvas');c.width=112;c.height=85;const ctx=c.getContext('2d'),scale=img.naturalWidth/innerWidth;
 ctx.drawImage(img,crop.x*scale,crop.y*scale,crop.width*scale,crop.height*scale,0,0,c.width,c.height);
 return Array.from(ctx.getImageData(0,0,c.width,c.height).data);
},shot,clip);}
function difference(a,b){let n=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60)n++;}return n/(a.length/4);}
async function selectStation(p,i){await p.click('.station-nav a:nth-child('+(i+1)+')');await p.waitForFunction(i=>document.querySelector('.stage').dataset.chapter===String(i),{},i);await pause(1250);}
async function main(){let b;
 try{
 b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--no-first-run','--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 let p=await b.newPage();await p.setCacheEnabled(false);const errors=[],ids=new Map(),links=new Set();
 const watch=page=>{page.on('pageerror',err=>errors.push(err.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base)&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url());});};watch(p);
 // Measure content at four real viewport sizes, plus narrow landscape; ensure all images and internal links work.
 for(const [w,h] of [[1440,900],[820,1180],[390,844],[320,640],[844,390]]){
 await p.setViewport({width:w,height:h});await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 for(const route of routes){
 assert.equal((await p.goto(base+route)).status(),200);await p.evaluate(()=>document.fonts.ready);
 const state=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,h1:document.querySelectorAll('main h1').length,canonical:document.querySelector('[rel=canonical]').href,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),links:[...document.links].map(a=>a.getAttribute('href')),images:[...document.images].filter(e=>e.loading!=='lazy').every(e=>e.complete&&e.naturalWidth>0),name:document.querySelector('.mast .brand').textContent,fonts:document.fonts.check('16px Manrope'),badPortrait:!!document.querySelector('[data-portrait],img[src*="portrait"]')}));
 assert(state.sw<=w,route+' overflows at '+w);assert.equal(state.h1,1,route);assert.equal(state.canonical,'https://arisht.com'+route);assert.equal(state.name,'Abhijit Jain');if(route==='/credentials/'){assert.equal(await p.$$eval('.credential-cards li',e=>e.length),7);assert.equal(await p.$$eval('img[src^="/assets/credentials/"]',e=>e.length),8);assert(await p.$eval('.credential-cta',e=>e.href==='https://www.cncf.io/training/kubestronaut/?p=abhijit-jain'));}if(route==='/'){assert.deepEqual(await p.$$eval('.chapter :is(h1,h2)',els=>els.map(e=>e.textContent)),['Multi-cloud platforms.','Production reliability.','Software delivery.']);assert.deepEqual(await p.$$eval('.chapter .case-link',els=>els.map(e=>e.getAttribute('href'))),['/toolkit/#platform','/toolkit/#reliability','/toolkit/#delivery']);assert(await p.$eval('main',e=>!/Vault|SonarQube|Nexus|OpenShift|Google Cloud/.test(e.textContent)));}assert(state.images&&state.fonts&&!state.badPortrait,route);assert.equal(state.ids.length,new Set(state.ids).size,route);ids.set(route,new Set(state.ids));for(const href of state.links){if(href.startsWith('/'))links.add(href);else if(href.startsWith('#'))links.add(route+href);}
 if([1440,390].includes(w)){await snap(p,(route==='/'?'home-static':route.split('/').filter(Boolean).pop())+'-'+w);}
 if(route==='/'){assert.equal(await p.$('canvas'),null);const dock=await p.$eval('.exhibit-foot',e=>e.getBoundingClientRect().bottom);assert(dock<=h+2,'Controls unavailable at '+w+'x'+h);if(w===390)assert(await p.$eval('.mobile-context',e=>e.offsetWidth>0));}
 }
 console.log('All eight routes fit '+w+' × '+h+', links and media intact.');
 }
 for(const href of links){const [route,fragment]=href.split('#');assert(ids.has(route),href);if(fragment)assert(ids.get(route).has(fragment),href);}
 for(const fragment of ['about','impact','experience','stack','selected-work','contact'])assert(ids.get('/').has(fragment));
 // Native skip, full test-design simulation, reset.
 await p.goto(base+'/');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Skip to content');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'main');
 await p.goto(base+'/work/restore-automation/#lab-title');
 for(const [scenario,start] of [['ready','Passed.'],['scope','Stopped before restore. This environment'],['backup','Stopped before restore. The requested backup'],['health','Verification failed.']]){
 await p.select('#scenario',scenario);await p.click('button[type="submit"]');assert((await p.$eval('output',e=>e.textContent)).startsWith(start),scenario);}
 await p.click('button[type="reset"]');assert.equal(await p.$eval('output',e=>e.textContent),'Choose a scenario and run the checks.');
 // Real rendered image evidence for each mechanism, not merely CSS/labels or a canvas that exists.
 await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);await p.setViewport({width:1440,height:900});await p.goto(base+'/');await p.waitForSelector('.rendered canvas',{timeout:25000});await p.evaluate(()=>document.fonts.ready);await pause(400);
 const gallery=[];for(let i=0;i<3;i++){if(i)await selectStation(p,i);const before=await snapArt(p);gallery.push(before);await snap(p,'scene-'+i+'-1440');await p.click('.operate');await p.waitForFunction(i=>Number(document.querySelector('canvas').dataset.pose.split(',')[i])>.96,{timeout:15000},i);const after=await snapArt(p);const dx=difference(before,after);assert(dx>.008,'Action changed too few rendered pixels: '+dx);assert.equal(await p.$eval('.operate',e=>e.getAttribute('aria-pressed')),'true');await snap(p,'operated-'+i);console.log('Mechanism '+(i+1)+': '+(100*dx).toFixed(1)+'% of sampled pixels visibly changed.');
 await p.click('.operate');await p.waitForFunction(i=>Number(document.querySelector('canvas').dataset.pose.split(',')[i])<.04,{},i);}
 assert(difference(gallery[0],gallery[1])>.10&&difference(gallery[1],gallery[2])>.10);
 const surface=await p.$('.model-mount'),bounds=await surface.boundingBox();let x=bounds.x+bounds.width*.48,y=bounds.y+bounds.height*.55;
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+95,y+5,{steps:8});await p.mouse.up();await p.waitForFunction(()=>Number(document.querySelector('canvas').dataset.orbit)>.22);await surface.focus();await p.keyboard.press('Home');await p.waitForFunction(()=>Math.abs(Number(document.querySelector('canvas').dataset.orbit))<.04);await p.keyboard.press('ArrowLeft');await p.waitForFunction(()=>Number(document.querySelector('canvas').dataset.orbit)<-.15);
 // Touch horizontal orbit doesn't trap native vertical travel. Assert the rendered camera and native scroll position.
 await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});await p.goto(base+'/');await p.waitForSelector('.rendered canvas');const cdp=await p.createCDPSession();const coord=await p.$eval('.model-mount',e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width*.40),y:Math.round(r.top+r.height*.55)}});
 async function swipe(tx,ty){for(const [n,type] of [[0,'touchStart'],[1,'touchMove'],[2,'touchMove'],[3,'touchMove'],[4,'touchMove'],[5,'touchEnd']]){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:n===5?[]:[{x:coord.x+tx*n/4,y:coord.y+ty*n/4}]});await pause(25);}}
 await swipe(105,2);await p.waitForFunction(()=>Number(document.querySelector('canvas').dataset.orbit)>.23);await swipe(0,-190);await p.waitForFunction(()=>scrollY>55);
 await p.tap('.station-nav a:nth-child(2)');await p.waitForFunction(()=>document.querySelector('.stage').dataset.chapter==='1');await pause(1200);await snap(p,'touch-recovery');await p.tap('.operate');await p.waitForFunction(()=>Number(document.querySelector('canvas').dataset.pose.split(',')[1])>.95);await cdp.detach();
 // No WebGL: navigable static plates. Fresh reduced-motion load: no renderer or Three downloads. No JS: every chapter/case link visible in reading order.
 const q=await b.newPage();watch(q);await q.evaluateOnNewDocument(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:old.call(this,kind,...args);};});await q.goto(base+'/#release');await q.waitForFunction(()=>document.querySelector('.stage').dataset.chapter==='2');assert(await q.$eval('.poster-03',el=>el.offsetHeight>0));assert(await q.$eval('.operate',el=>el.hidden));await q.close();
 const r=await b.newPage();watch(r);let graphics=0;r.on('request',req=>{if(/renderer.js|three.*\.js/.test(req.url()))graphics++;});await r.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);await r.goto(base+'/#recover');await r.waitForFunction(()=>document.querySelector('.stage').dataset.chapter==='1');await selectStation(r,2);assert.equal(graphics,0);await r.setJavaScriptEnabled(false);await r.goto(base+'/');assert.deepEqual(await r.$$eval('.chapter',els=>els.map(e=>[e.offsetHeight>0,e.querySelector('.static-model img').offsetHeight>0,e.querySelector('a').href.includes('/toolkit/#')])),[[true,true,true],[true,true,true],[true,true,true]]);assert.deepEqual(errors,[]);
 console.log('Passed: all routes and deep links; simulation; three independently rendered mechanisms; mouse/keyboard/touch; no WebGL/no JS/reduced motion.');
 } finally {await b?.close();server?.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
