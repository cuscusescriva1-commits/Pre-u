const {test,expect}=require('@playwright/test');
const fixture=(n=1)=>{
  const h=new Date().toLocaleDateString('sv-SE');
  return {version:1,creado:h,nombre:'Prueba',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:200,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:200,saldoFecha:h,saldoEn:1},{id:'b',nombre:'Efectivo',emoji:'💶',saldo:50,saldoFecha:h,saldoEn:1}],catVersion:3,categorias:['Comida','Súper','Transporte','Otros'],cambios:{},movimientos:Array.from({length:n},(_,i)=>({id:'m'+i,tipo:'gasto',importe:184/n,desc:'Ejemplo '+i,cat:'Comida',fecha:h,cuenta:'a',ts:i})),deudas:[],ultimaCuenta:'a',ultimaCopia:h,arregloBorrados:true,arregloUsos:true};
};
const datos=p=>p.evaluate(()=>localStorage.getItem('presu'));
const tab=(p,v)=>p.locator('.barra button[data-v="'+v+'"]').click();
async function iniciar(page,d=fixture()){
  const errores=[];page.on('pageerror',e=>errores.push(e.message));
  await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},d);
  await page.goto('/');await expect(page.locator('.hero .grande')).toBeVisible();
  return errores;
}
test('Turbo reutiliza vistas sin duplicar IDs, mantiene 16 euros y regenera tras guardar',async({page})=>{
  const errores=await iniciar(page),antes=await datos(page);
  await expect(page.locator('.hero .grande')).toContainText('16,00');
  await page.evaluate(()=>{window.__inicio=document.querySelector('.app');window.__bar=document.querySelector('.barra');});
  await tab(page,'movimientos');await page.evaluate(()=>window.__mov=document.querySelector('.app'));
  await tab(page,'calendario');await page.evaluate(()=>window.__cal=document.querySelector('.app'));
  await tab(page,'resumen');await page.evaluate(()=>window.__res=document.querySelector('.app'));
  await tab(page,'inicio');
  expect(await page.evaluate(()=>window.__inicio===document.querySelector('.app'))).toBe(true);
  for(const [v,k] of [['movimientos','__mov'],['calendario','__cal'],['resumen','__res'],['inicio','__inicio']]){
    await tab(page,v);
    expect(await page.evaluate(k=>window[k]===document.querySelector('.app'),k)).toBe(true);
    expect(await page.locator('.app').count()).toBe(1);
    expect(await page.locator('.barra [aria-current=page]').count()).toBe(1);
  }
  expect(await datos(page)).toBe(antes);
  await page.locator('#iApuntar').click();await page.locator('#aImp').fill('2');
  await page.locator('#aDesc').fill('Gasto nuevo');
  await page.locator('#aCuentas [data-v=b]').click();
  await expect(page.locator('#aImp')).toHaveValue('2');
  await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('14,00');
  await tab(page,'movimientos');
  await expect(page.locator('#mMovs')).toContainText('Gasto nuevo');
  expect(await page.evaluate(()=>window.__mov===document.querySelector('.app'))).toBe(false);
  await tab(page,'inicio');await expect(page.locator('.hero .grande')).toContainText('14,00');
  expect(JSON.parse(await datos(page)).movimientos).toHaveLength(2);
  expect(errores).toEqual([]);
});
test('Turbo no vuelve a una vista obsoleta al filtrar, cambiar fecha o al volver a Inicio',async({page})=>{
  const errores=await iniciar(page),antes=await datos(page);
  await tab(page,'movimientos');
  await page.locator('#mBuscar').fill('no existe');
  await expect(page.locator('#mSin')).toBeVisible();
  await tab(page,'inicio');
  await page.locator('#iRecientes').click();
  await expect(page.locator('#mBuscar')).toHaveValue('');
  await expect(page.locator('#mMovs .mov')).toHaveCount(1);
  await tab(page,'inicio');
  await page.locator('#iApuntar').click();await page.locator('#aImp').fill('4,50');
  await page.locator('#aDesc').fill('Borrador');
  await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();
  await tab(page,'resumen');await tab(page,'inicio');
  await page.locator('#iApuntar').click();
  await expect(page.locator('#aImp')).toHaveValue('4,50');await expect(page.locator('#aDesc')).toHaveValue('Borrador');
  await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();
  await page.evaluate(()=>{window.__antesFecha=document.querySelector('.app');const antes=hoyIso;hoyIso=()=>masDias(antes(),1);});
  await tab(page,'movimientos');await tab(page,'inicio');
  expect(await page.evaluate(()=>window.__antesFecha===document.querySelector('.app'))).toBe(false);
  expect(await datos(page)).toBe(antes);expect(errores).toEqual([]);
});
test('Turbo paneles: desplazamiento nativo, asa arrastrable, apertura rápida sin tocar datos',async({page})=>{
  const errores=await iniciar(page),antes=await datos(page);
  for(let i=0;i<3;i++){
    await page.locator('#iApuntar').click();await expect(page.locator('#fApuntar')).toBeVisible();
    await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();
  }
  await page.locator('#iSimular').click();await expect(page.locator('#hoja')).toBeVisible();
  expect(await page.locator('#hoja .asa').evaluate(el=>getComputedStyle(el).touchAction)).toBe('none');
  await page.waitForTimeout(250);
  const asa=page.locator('#hoja .asa'),r=await asa.boundingBox();
  await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2,r.y+r.height/2+160,{steps:10});await page.mouse.up();
  await expect(page.locator('#hoja')).toHaveCount(0);
  await page.locator('#iSimular').click();await expect(page.locator('#hoja')).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('#hoja')).toHaveCount(0);
  expect(await datos(page)).toBe(antes);expect(errores).toEqual([]);
});
test('Turbo benchmark: navegación repetida con y sin reutilización, medición de JS + layout',async({page,browserName,context})=>{
  const d=fixture(180);d.movimientos.forEach((m,i)=>{m.importe=1;m.desc='Compra '+i;});d.inicial=500;
  await iniciar(page,d);const antes=await datos(page);
  if(browserName==='chromium'){const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
  const out=await page.evaluate(()=>{
    const real=recuperarPantalla, times={},orden=['movimientos','calendario','resumen','inicio'];
    const run=modo=>{
      recuperarPantalla=modo==='cache'?real:()=>null;
      const muestras=[];
      for(let ronda=0;ronda<8;ronda++){
        for(const v of orden){const t=performance.now();irA(v);void document.body.offsetHeight;if(ronda>=2)muestras.push(performance.now()-t);}
      }
      return muestras;
    };
    try{
      const base=run('reconstruir'),cache=run('cache'),med=a=>{const x=a.slice().sort((x,y)=>x-y);return +(x[x.length>>1]).toFixed(2);};
      return {reconstruir:med(base),cache:med(cache),maxNodos:pantallasRecientes.size,ejemplos:base.length};
    }finally{recuperarPantalla=real;}
  });
  console.log('TURBO BENCH '+browserName+' '+JSON.stringify(out));
  expect(out.maxNodos).toBeLessThanOrEqual(3);
  expect(await datos(page)).toBe(antes);
});
test('Turbo Android: pantalla estrecha, 6000 movimientos, navegación y almacenamiento',async({browser,browserName})=>{
  test.skip(browserName!=='chromium','Perfil Android/Chrome en Chromium.');
  const {devices}=require('@playwright/test');
  const contexto=await browser.newContext({...devices['Pixel 5'],viewport:{width:360,height:800},baseURL:'http://127.0.0.1:8765'});
  try{
    const p=await contexto.newPage(),d=fixture(6000),fecha=new Date();
    fecha.setDate(fecha.getDate()-1825);d.creado=fecha.toLocaleDateString('sv-SE');d.inicial=6016;
    d.movimientos.forEach((m,i)=>{const f=new Date();f.setDate(f.getDate()-(i%1826));m.fecha=f.toLocaleDateString('sv-SE');m.importe=1;});
    const errores=await iniciar(p,d),antes=await datos(p);
    for(const v of ['movimientos','calendario','resumen','inicio','movimientos','inicio']){
      await tab(p,v);await expect(p.locator('.app')).toHaveAttribute('data-vista',v);
      expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    }
    await p.locator('#iApuntar').click();await p.locator('#aImp').fill('5,50');
    await p.locator('#aCerrar').click();await expect(p.locator('#fApuntar')).toBeHidden();
    expect(await datos(p)).toBe(antes);expect(errores).toEqual([]);
  }finally{await contexto.close();}
});
