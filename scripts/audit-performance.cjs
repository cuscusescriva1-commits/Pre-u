// Laboratory audit: isolated local origin, synthetic movements, no tracking.
const {chromium,devices}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.env.PRESU_AUDIT_DIR||path.join(ROOT,'audit-results'));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
let htmlRequests=0;
const server=http.createServer(async(req,res)=>{
  const rel=new URL(req.url,'http://127.0.0.1').pathname.replace(/^\//,'')||'index.html';
  if(!['index.html','sw.js','manifest.webmanifest'].includes(rel)&&!/^((assets\/vendor|iconos|img)\/[a-zA-Z0-9._-]+)$/.test(rel)){res.writeHead(404).end();return;}
  if(rel==='index.html')htmlRequests++;
  try{const b=await fs.readFile(path.join(ROOT,rel));res.writeHead(200,{'Content-Type':mime[path.extname(rel)]||'application/octet-stream','Cache-Control':'no-store'});res.end(b);}
  catch{res.writeHead(404).end();}
});
function fixture(n,years){
  const date=i=>{const d=new Date();d.setDate(d.getDate()-i);return d.toLocaleDateString('sv-SE');},h=date(0);
  return {version:1,creado:date(years*365),nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:27,inicial:450,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Cuenta de ejemplo',emoji:'💳',saldo:450,saldoFecha:h,saldoEn:Date.now()}],catVersion:3,categorias:['Comida','Súper','Transporte','Otros'],cambios:{},movimientos:Array.from({length:n},(_,i)=>({id:'m'+i,tipo:'gasto',importe:1+(i%45)/100,fecha:date(i%(years*365)),cuenta:'a',desc:'Ejemplo '+i,cat:'Comida',ts:i})),deudas:[],ultimaCuenta:'a',ultimaCopia:h};
}
const metricas=()=>({
  ...window.__presuPerf,
  navigation:performance.getEntriesByType('navigation').map(n=>({loadEnd:Math.round(n.loadEventEnd),domContentLoaded:Math.round(n.domContentLoadedEventEnd),transferSize:n.transferSize}))[0],
  domNodes:document.querySelectorAll('*').length
});
(async()=>{
 await fs.mkdir(OUT,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const launch=process.env.PRESU_CHROMIUM_PATH?{executablePath:process.env.PRESU_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{};
 let browser;const report={method:'Chromium iPhone viewport, CPU throttle 4x, synthetic only; lab metrics, not field Core Web Vitals',scenarios:[]};
 try{
  browser=await chromium.launch(launch);
  for(const [n,years] of [[40,1],[6000,5]]){
   const ctx=await browser.newContext({...devices['iPhone 12'],viewport:{width:390,height:844},serviceWorkers:'allow'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.addInitScript(d=>{
     if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));
     window.__presuPerf={lcp:null,layoutShiftsWithoutInput:0,longTasks:[],events:[]};
     const obs=(type,fn,extra={})=>{try{if(PerformanceObserver.supportedEntryTypes.includes(type))new PerformanceObserver(l=>l.getEntries().forEach(fn)).observe({type,buffered:true,...extra});}catch(_){}};
     obs('largest-contentful-paint',e=>window.__presuPerf.lcp=Math.round(e.startTime));
     obs('layout-shift',e=>{if(!e.hadRecentInput)window.__presuPerf.layoutShiftsWithoutInput+=e.value;});
     obs('longtask',e=>window.__presuPerf.longTasks.push(Math.round(e.duration)));
     obs('event',e=>{if(e.interactionId)window.__presuPerf.events.push({name:e.name,duration:Math.round(e.duration)});},{durationThreshold:16});
   },fixture(n,years));
   await page.goto(origin+'/',{waitUntil:'load'});await page.locator('.hero .grande').waitFor();
   await page.waitForTimeout(200);const cold=await page.evaluate(metricas);
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   const htmlBefore=htmlRequests;
   // Reopen with realistic network unavailability; cache should deliver without an HTML network request.
   await ctx.setOffline(true);await page.goto(origin+'/?perf=warm',{waitUntil:'load'});await page.locator('.hero .grande').waitFor();await page.waitForTimeout(200);
   const warm=await page.evaluate(metricas);const extraHtmlRequests=htmlRequests-htmlBefore;
   // Record click-event durations directly from the browser, plus the total Playwright flow time.
   const flows=[];
   for(const v of ['movimientos','calendario','resumen','inicio']){
     const t=Date.now();await page.locator('.barra button[data-v="'+v+'"]').click();await page.locator('.app[data-vista="'+v+'"]').waitFor();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     flows.push({view:v,elapsedMs:Date.now()-t});
   }
   await page.waitForTimeout(200);const interaction=await page.evaluate(metricas);
   report.scenarios.push({movements:n,years,cold,warm,extraHtmlRequests,flows,interaction,errors});
   await ctx.close();
   if(errors.length||extraHtmlRequests!==0)throw Error('Unexpected page error or warm HTML network request');
  }
  await fs.writeFile(path.join(OUT,'performance.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(err=>{console.error(err);process.exitCode=1;});
