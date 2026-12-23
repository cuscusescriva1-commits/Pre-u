const {test,expect}=require('@playwright/test');
// Sueldo que cambia de día: datos inventados
const base=()=>({version:1,creado:'2026-10-23',nombre:'Ana',periodo:'mes',sobrante:'ahorro',diaMes:28,inicial:0,ingresos:[{id:'s',tipo:'sueldo',nombre:'Sueldo',emoji:'💼',importe:1700,frec:'mes',dia:28,cuenta:'a'}],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:0,saldoFecha:'2026-10-23',saldoEn:1}],catVersion:3,categorias:['Comida','Otros'],
 cambios:{'s|2026-10-28':{importe:1700,llego:'2026-10-28',llegoEn:5},'s|2026-11-28':{importe:1700,llego:'2026-11-28',llegoEn:5}},
 movimientos:[{id:'g',tipo:'gasto',cat:'Comida',importe:1000,desc:'x',cuenta:'a',fecha:'2026-11-30',ts:9},{id:'h',tipo:'gasto',cat:'Comida',importe:700,desc:'y',cuenta:'a',fecha:'2026-10-30',ts:9}],deudas:[],ultimaCuenta:'a',cuadrado:'2026-12-23'});
const est=p=>p.evaluate(()=>{fijarDiaMes(D);const c=calcular(D);return{ini:c.ini,fin:c.fin,entra:c.entra,queda:c.queda,aho:c.ahorrado,banco:saldoCuenta(D.cuentas[0])};});
const abrir=async(page,dia,d=base())=>{const e=[];page.on('pageerror',x=>e.push(x.message));await page.clock.setFixedTime(dia);await page.addInitScript(x=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(x));},d);await page.goto('/');return e;};
const ajustes=page=>page.evaluate(()=>activarCobroLibre());
test('adelantado: el mes empieza el día que cobras y lo que sobró va a lo ahorrado',async({page})=>{
  const e=await abrir(page,new Date(2026,11,22,10));const antes=await est(page);await ajustes(page);expect(await est(page)).toEqual(antes);
  await page.locator('#iCobrado').click();await page.locator('#hGuardar').click();
  const x=await est(page);expect(x).toEqual({ini:'2026-12-22',fin:'2027-01-27',entra:1700,queda:1700,aho:1700,banco:antes.banco+1700});
  await expect(page.locator('#iCobrado')).toHaveCount(0);await page.reload();expect(await est(page)).toEqual(x);expect(e).toEqual([]);
});
test('con retraso: el mes anterior se alarga hasta que cobras (31 dic y 2 ene)',async({page})=>{
  for(const [y,m,d,iso] of [[2026,11,31,'2026-12-31'],[2027,0,2,'2027-01-02']]){
    await page.evaluate(()=>localStorage.clear()).catch(()=>{});await page.clock.setFixedTime(new Date(2026,11,23,10));
    const e=await abrir(page,new Date(2026,11,23,10));await ajustes(page);await page.clock.setFixedTime(new Date(y,m,d,10));await page.reload();
    let x=await est(page);expect([x.ini,x.fin,x.entra,x.queda]).toEqual(['2026-11-28',iso,1700,700]);
    await page.locator('#iCobrado').click();await page.locator('#hGuardar').click();
    x=await est(page);expect([x.ini,x.entra,x.queda,x.aho]).toEqual([iso,1700,1700,1700]);expect(x.fin).toBe('2027-01-27');expect(e).toEqual([]);
  }
});
test('ya contestado antes de activar, segundo mes y apagar sin perder dinero',async({page})=>{
  const d=base();d.cambios['s|2026-12-28']={importe:1700,llego:'2026-12-22',llegoEn:7};
  d.movimientos.push({id:'ap',tipo:'apartar',destino:'ahorrado',sinCuenta:true,importe:300,desc:'💰',cuenta:'a',fecha:'2026-12-23',ts:9});
  const e=await abrir(page,new Date(2026,11,23,10),d);const banco=(await est(page)).banco;await ajustes(page);
  expect(await est(page)).toEqual({ini:'2026-12-22',fin:'2027-01-27',entra:1700,queda:1700,aho:1700,banco});
  await page.clock.setFixedTime(new Date(2027,0,26,10));await page.reload();await page.locator('#iCobrado').click();await page.locator('#hGuardar').click();
  let x=await est(page);expect([x.ini,x.fin,x.queda,x.aho,x.banco]).toEqual(['2027-01-26','2027-02-27',1700,3400,banco+1700]);
  await page.evaluate(()=>desactivarCobroLibre());expect(await est(page)).toEqual(x);
  for(const v of ['movimientos','calendario','resumen','inicio'])await page.locator('.barra button[data-v='+v+']').click();
  expect(await page.locator('body').innerText()).not.toMatch(/NaN|undefined/);expect(e).toEqual([]);
});
test('interruptor en Ajustes a 360 px, claro y oscuro, todas las vistas',async({page})=>{
  await page.setViewportSize({width:360,height:740});const e=await abrir(page,new Date(2026,11,23,10));
  for(const t of ['light','dark']){await page.emulateMedia({colorScheme:t});await page.evaluate(()=>{D.cobroLibre=null;fijarDiaMes(D);pintarApp();});
    await page.locator('[aria-label*="juste" i]').first().click();await page.locator('#jLibre').click();await expect(page.locator('#jCobrado')).toBeVisible();
    await page.screenshot({path:`/tmp/aj-${t}.png`});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);await page.reload();}
  expect(e).toEqual([]);
});
