const fs = require('fs'), path = require('path'), http = require('http');
const {pathToFileURL} = require('url');
const {chromium} = require('C:/Users/ASUS/AppData/Local/OpenAI/Codex/runtimes/cua_node/bbc9141fe9f920ac/bin/node_modules/playwright');
const root = process.cwd(), out = path.join(root,'output/shop-install-r48');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.ogg':'audio/ogg','.woff2':'font/woff2'};
(async()=>{
 const server = http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.statusCode=e?404:200;r.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');r.end(e?'':b);});});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try {
 const results=[]; for(const mode of ['local','http']) for(const entry of ['index.html','MT03A01_L02_S07.html']) { results.push(await (async()=>{
  const page=await browser.newPage({viewport:{width:1333,height:750}}), errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url());});
  await page.addInitScript(()=>localStorage.setItem('devMute','1'));
  const base=mode==='local'?pathToFileURL(path.join(root,entry)).href:`http://127.0.0.1:${server.address().port}/${entry}`;
  await page.goto(base+'?dev=1&slide=0');
  await page.waitForSelector('.ts-shop.ts-art',{timeout:30000});
  await page.waitForFunction(()=>{const a=[...document.querySelectorAll('.ts-toy img')];return a.length>0&&a.every(i=>i.complete&&i.naturalWidth>0)&&[...document.querySelectorAll('.ts-toy')].every(e=>getComputedStyle(e).visibility==='visible'&&+getComputedStyle(e).opacity>.98);},{},{timeout:30000});
  const stocked=await page.evaluate(()=>({background:getComputedStyle(document.querySelector('.ts-shop')).backgroundImage,toys:document.querySelectorAll('.ts-toy').length,shop:[document.querySelector('.ts-shop').offsetWidth,document.querySelector('.ts-shop').offsetHeight],bag:document.querySelector('.ts-bag img').getAttribute('src'),number:document.querySelector('.ts-sign .ts-num').textContent}));
  await page.screenshot({path:path.join(out,mode+'-'+entry+'-stocked.png')});
  await page.waitForFunction(()=>document.querySelector('.ts-label .ts-num')?.textContent==='152',{},{timeout:15000});
  await page.waitForTimeout(2300);
  await page.screenshot({path:path.join(out,mode+'-'+entry+'-sold.png')});
  const remaining=await page.locator('.ts-toy').evaluateAll(es=>es.filter(e=>+getComputedStyle(e).opacity>.98).length);
  await page.waitForFunction(()=>!document.querySelector('.ts-scene'),{},{timeout:20000});
  let mounts=0;
  for(let i=0;i<await page.evaluate(()=>CARD.slides.length);i++){await page.evaluate(i=>mountSlide(i),i);await page.waitForFunction(i=>state.idx===i,i,{timeout:15000});await page.waitForTimeout(120);mounts++;}
  await page.close();return {mode,entry,...stocked,remaining,storySceneRemoved:true,mounts,errors,missing};
 })()); }
 fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
 if(results.some(r=>r.errors.length||r.missing.length||r.remaining<=0||r.remaining>=r.toys))throw Error('Verification failed');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
