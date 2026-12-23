const {test,expect}=require('@playwright/test');
for(const periodo of ['mes','semana'])for(const sobrante of ['ahorro','siguiente'])for(const tema of ['light','dark'])
test(`meter en Ahorrado (${periodo}, ${sobrante}, ${tema})`,async({page})=>{
  const err=[];page.on('pageerror',x=>err.push(x.message));
  await page.emulateMedia({colorScheme:tema});await page.setViewportSize({width:360,height:740});
  await page.clock.setFixedTime(new Date(2026,11,23,10));
  const d={version:1,creado:'2026-12-21',nombre:'Ana',periodo,sobrante,diaMes:1,inicial:300,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:300,saldoFecha:'2026-12-23',saldoEn:+new Date(2026,11,23)}],catVersion:3,categorias:['Comida','Otros'],cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a',cuadrado:'2026-12-23'};
  await page.addInitScript(x=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(x));},d);
  await page.goto('/');const est=()=>page.evaluate(()=>{const c=calcular(D);return[c.queda,c.ahorrado,saldoCuenta(D.cuentas[0])]});
  const ir=()=>page.locator('.barra button[data-v=resumen]').click();await ir();
  const [q0,a0,s0]=await est();expect(q0).toBeGreaterThan(50);
  await page.locator('#rMeter').click();await page.locator('#mtImp').fill(String(q0+1));await page.locator('#hGuardar').click();expect((await est())[1]).toBe(a0);
  await page.locator('#mtImp').fill('50');await page.screenshot({path:`/tmp/meter-${periodo}-${tema}.png`});await page.locator('#hGuardar').click();
  expect(await est()).toEqual([Math.round((q0-50)*100)/100,a0+50,s0]);
  await page.screenshot({path:`/tmp/resumen-${periodo}-${tema}.png`,fullPage:true});
  await page.locator('#rMeter').click();await page.locator('#mtTodo').click();await page.locator('#hGuardar').click();
  expect(await est()).toEqual([0,Math.round((a0+q0)*100)/100,s0]);
  // el periodo siguiente: lo guardado sigue ahí y no se cuenta dos veces
  const fut=await page.evaluate(()=>{const c=calcular(D,'2027-02-10');return c.ahorrado});expect(fut).toBeCloseTo(a0+q0,2);
  // borrar devuelve el dinero
  page.on('dialog',x=>x.accept());await page.evaluate(()=>D.movimientos.slice().forEach(m=>borrarMovimiento(m.id)));
  expect(await est()).toEqual([q0,a0,s0]);
  expect(await page.locator('body').innerText()).not.toMatch(/NaN|undefined/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);expect(err).toEqual([]);
});
