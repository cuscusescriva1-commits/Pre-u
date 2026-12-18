// Revisión reproducible de Pre$u. Exclusivamente perfiles ficticios, servidor y navegador locales.
const {chromium,devices}=require('playwright');
const fs=require('node:fs/promises'), path=require('node:path'), http=require('node:http');
const ROOT=path.resolve(__dirname,'..'), OUT=path.resolve(process.env.PRESU_AUDIT_DIR||path.join(ROOT,'audit-results'));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.png':'image/png','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
const server=http.createServer(async(req,res)=>{
  try{
    const rel=new URL(req.url,'http://127.0.0.1').pathname.replace(/^\//,'')||'index.html';
    if(!['index.html','sw.js','manifest.webmanifest'].includes(rel)&&!/^((assets\/vendor|iconos|img)\/[a-zA-Z0-9._-]+)$/.test(rel)) {res.writeHead(404).end();return;}
    const file=path.join(ROOT,rel);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await fs.readFile(file));
  }catch{res.end();}
});
const date=()=>new Date().toLocaleDateString('sv-SE');
function fixture(empty=false){
  const h=date(), cats=['Comida','Ocio','Súper','Transporte','Fiesta','Viajes','Casa','Salud','Ropa','Suscripciones','Estudios','Regalos','Otros'];
  const d={version:1,creado:h,nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:450,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Cuenta de ejemplo',emoji:'💳',saldo:450,saldoFecha:h,saldoEn:Date.now()}],catVersion:3,categorias:cats,cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a',ultimaCopia:h};
  if(empty)return d;
  d.cuentas.push({id:'b',nombre:'Efectivo',emoji:'💶',saldo:70,saldoFecha:h,saldoEn:Date.now()});
  d.ahorro={modo:'hucha',importe:60,cuenta:'a'};
  d.movimientos=[['Comida de ejemplo','Comida',12.5],['Cesta de supermercado','Súper',36.42],['Autobús','Transporte',7.4],['Café','Comida',2.2],['Entradas de cine','Ocio',15],['Suscripción','Suscripciones',8.99],['Un concepto de movimiento deliberadamente muy largo','Otros',19.95],['Cena','Comida',24.5]].map(([desc,cat,importe],i)=>({id:'m'+i,tipo:'gasto',desc,cat,importe,fecha:h,cuenta:i===3?'b':'a',ts:Date.now()-i*1000}));
  d.deudas=[{id:'d1',tipo:'meDeben',persona:'Persona A',importe:21.5,desc:'Cena de ejemplo',fecha:h,cuenta:'a',pagos:[{importe:10,modo:'sinDinero',fecha:h,ts:Date.now()}]}];
  return d;
}
const metrics=()=> {
  const within=(el)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none'&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&!el.closest('[hidden],[inert]')};
  const getName=e=>e.getAttribute('aria-label')||e.getAttribute('title')||Array.from(e.labels||[]).map(l=>l.textContent.trim()).join(' ')||e.textContent.trim()||'';
  const controls=[...document.querySelectorAll('button:not([disabled]), input:not([disabled]),select:not([disabled]), summary, [role=button]')].filter(within);
  const items=controls.map(e=>{const r=e.getBoundingClientRect();return {selector:e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].slice(0,2).join('.'),name:getName(e).slice(0,80),width:Math.round(r.width),height:Math.round(r.height),font:parseFloat(getComputedStyle(e).fontSize),kind:e.tagName}});
  const unlabeled=items.filter(x=>!x.name);
  const small=items.filter(x=>x.width<44||x.height<44);
  const nav=[...document.querySelectorAll('.barra button')].map(e=>{const r=e.getBoundingClientRect(),sty=getComputedStyle(e),label=e.querySelector('span'),txt=label?.getBoundingClientRect();return {text:e.textContent.trim(),active:e.getAttribute('aria-current'),width:Math.round(r.width),height:Math.round(r.height),font:parseFloat(sty.fontSize),labelFits:txt?txt.width<=r.width+1:true,background:sty.backgroundColor}});
  return {viewport:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,title:document.querySelector('#hoja h2,.app h1,.paso h1')?.textContent?.trim()||'',visibleControls:items.length,small,unlabeled,nav};
};
(async()=>{
 await fs.mkdir(OUT,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const launchOptions=process.env.PRESU_CHROMIUM_PATH?{executablePath:process.env.PRESU_CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{};let browser;
 const report={date:new Date().toISOString(),fixture:'synthetic only',screens:[],errors:[],navigation:null};
 try{
  browser=await chromium.launch(launchOptions);
  async function session({theme='light',size={width:390,height:844},empty=false,onboarding=false}={}){
   const ctx=await browser.newContext({...devices['iPhone 12'],viewport:size,deviceScaleFactor:1,colorScheme:theme,serviceWorkers:'block'});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push({state:page.url(),message:e.message}));
   if(!onboarding)await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},fixture(empty));
   await page.goto(origin);return {ctx,page};
  }
  async function snap(page,name){
   await page.waitForTimeout(280);
   const m=await page.evaluate(metrics);
   await page.screenshot({path:path.join(OUT,name+'.png'),animations:'disabled'});
   // Rendered markup and styles only, stripped of scripts; no real user data.
   if(process.argv.includes('--html')||process.env.PRESU_AUDIT_HTML==='1'){const html=await page.evaluate(()=>{const c=document.documentElement.cloneNode(true);c.querySelectorAll('script').forEach(e=>e.remove());return c.outerHTML});await fs.writeFile(path.join(OUT,name+'.html'),html);}
   report.screens.push({name,...m});
   console.log(name,m.title,'targets',m.visibleControls,'small',m.small.length,'unlabelled',m.unlabeled.length,'overflow',m.overflow);
  }
  const go=async(p,v)=>{await p.locator('.barra button[data-v="'+v+'"]').click();await p.waitForTimeout(300)};
  const close=async(p)=>{await p.keyboard.press('Escape');await p.locator('#hoja').waitFor({state:'detached'});};
  for(const theme of ['light','dark']){
   const {ctx,page:p}=await session({theme});const pre=theme+'-';
   await snap(p,pre+'01-inicio');
   await p.locator('#iApuntar').click();await p.locator('#aImp').fill('12,50');await p.locator('#aDesc').fill('Gasto de prueba');await snap(p,pre+'02-apuntar');await p.locator('#aCerrar').click();
   await p.locator('#iSimular').click();await p.locator('#simImporte').fill('37,50');await snap(p,pre+'03-simular');await close(p);
   if(await p.locator('#iDeudas').count()){await p.locator('#iDeudas').click();await snap(p,pre+'04-deudas');await close(p);}
   if(theme==='light'){await p.evaluate(()=>{window.__auditBar=document.querySelector('.barra');document.querySelector('.barra button[data-v=movimientos]').focus()});}
   await go(p,'movimientos');await snap(p,pre+'05-movimientos');
   if(theme==='light')report.navigation=await p.evaluate(()=>({sameNode:window.__auditBar===document.querySelector('.barra'),focusKept:document.activeElement?.dataset?.v==='movimientos',activeCount:document.querySelectorAll('.barra [aria-current=page]').length}));
   await p.locator('#mBuscar').fill('NO HAY COINCIDENCIAS');await snap(p,pre+'06-filtro-vacio');await p.locator('#mLimpiar').click();
   if(await p.locator('#mMovs .mov').count()){await p.locator('#mMovs .mov').first().click();await snap(p,pre+'07-editar-movimiento');await close(p);}
   await go(p,'calendario');await snap(p,pre+'08-calendario');
   await go(p,'resumen');await snap(p,pre+'09-resumen');
   await p.locator('#bAjustes').click();await snap(p,pre+'10-ajustes');
   await p.locator('.menu-aj .mov[data-s=cuentas]').click();await snap(p,pre+'11-cuentas');
   await p.locator('#bVolver').click();await p.locator('.menu-aj .mov[data-s=objetivos]').click();await snap(p,pre+'12-objetivos');await ctx.close();
  }
  for(const size of [{width:320,height:667},{width:375,height:667},{width:844,height:390}]){
   const {ctx,page:p}=await session({size});await snap(p,'responsive-'+size.width+'-inicio');await go(p,'movimientos');await snap(p,'responsive-'+size.width+'-movimientos');await ctx.close();
  }
  const {ctx:emptyCtx,page:empty}=await session({empty:true});await snap(empty,'vacio-inicio');await go(empty,'movimientos');await snap(empty,'vacio-movimientos');await go(empty,'resumen');await snap(empty,'vacio-resumen');await emptyCtx.close();
  const {ctx:obCtx,page:ob}=await session({onboarding:true});await snap(ob,'onboarding-bienvenida');await ob.locator('#bSeguir').click();await snap(ob,'onboarding-nombre');await obCtx.close();
 }finally{if(browser)await browser.close();server.close();await fs.writeFile(path.join(OUT,'audit.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({screens:report.screens.length,errors:report.errors.length,overflow:report.screens.filter(s=>s.overflow).length,unlabelled:report.screens.reduce((n,s)=>n+s.unlabeled.length,0),small:report.screens.reduce((n,s)=>n+s.small.length,0),navigation:report.navigation}));}
})().catch(e=>{console.error(e);process.exitCode=1;});
