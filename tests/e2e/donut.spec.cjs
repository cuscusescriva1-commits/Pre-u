const {test,expect}=require('@playwright/test');
const iso=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toLocaleDateString('sv-SE');};
const datos=()=>{const h=iso(0),m=(id,cat,importe,n)=>({id,tipo:'gasto',cat,importe,desc:cat,cuenta:'a',fecha:iso(n),ts:Date.now()-n*864e5});
  return {version:1,creado:iso(30),nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:500,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:500,saldoFecha:h,saldoEn:Date.now()}],catVersion:3,categorias:['Comida','Súper','Ocio','Transporte','Otros'],cambios:{},
  movimientos:[m('1','Comida',30,0),m('2','Súper',25,0),m('3','Ocio',20,0),m('4','Comida',10,8),m('5','Ocio',50,8),m('6','Transporte',30,8)],deudas:[],ultimaCuenta:'a'};};
async function abrir(page){const e=[];page.on('pageerror',x=>e.push(x.message));await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},datos());await page.goto('/');await page.locator('#iApuntar').waitFor();return e;}
const anim=p=>p.evaluate(()=>[...document.querySelectorAll('.donut .trozo')].filter(t=>t.getAnimations().some(a=>!(a instanceof CSSTransition))).length);
const total=p=>p.evaluate(()=>[...document.querySelectorAll('.donut .trozo')].reduce((s,t)=>s+parseFloat(getComputedStyle(t).strokeDasharray),0));
test('anillo de gastos: se dibuja, se transforma y acaba exacto',async({page})=>{
  const e=await abrir(page),antes=await page.evaluate(()=>localStorage.presu);
  await page.locator('.barra button[data-v="resumen"]').click();expect(await anim(page)).toBe(3);
  await page.waitForTimeout(1000);expect(await anim(page)).toBe(0);
  const L=2*Math.PI*78;expect(Math.abs(await total(page)-(L-3*2.2))).toBeLessThan(.2);
  await page.locator('#rcAnt').click();expect(await anim(page)).toBeGreaterThan(0);await page.waitForTimeout(700);expect(await anim(page)).toBe(0);
  await page.locator('#rCat button[data-v="ult"]').click();expect(await anim(page)).toBeGreaterThan(0);await page.waitForTimeout(700);
  await page.locator('#rcLista li button').first().click();await expect(page.locator('.donut .trozo.on')).toHaveCount(1);
  expect(await page.evaluate(()=>getComputedStyle(document.querySelector('.donut .trozo.on')).transform)).not.toBe('none');
  await page.locator('.barra button[data-v="movimientos"]').click();await page.locator('.barra button[data-v="resumen"]').click();expect(await anim(page)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>localStorage.presu)).toBe(antes);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(e).toEqual([]);
});
test('anillo de gastos quieto con movimiento reducido',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});const e=await abrir(page);
  await page.locator('.barra button[data-v="resumen"]').click();expect(await anim(page)).toBe(0);await page.locator('#rcAnt').click();expect(await anim(page)).toBe(0);expect(e).toEqual([]);
});
test('Resumen: sin objetivos va antes el banco; con objetivos, primero los objetivos',async({page})=>{
  const e=await abrir(page);const orden=()=>page.evaluate(()=>document.querySelector('#rBanco').getBoundingClientRect().top<document.querySelector('#rObjetivos').getBoundingClientRect().top);
  await page.locator('.barra button[data-v="resumen"]').click();expect(await orden()).toBe(true);await expect(page.locator('#rObjetivos')).toHaveCount(1);
  await page.locator('#rObjNuevo').click();await expect(page.locator('#hoja')).toBeVisible();
  await page.evaluate(()=>{const d=JSON.parse(localStorage.presu);d.objetivos=[{id:'o1',nombre:'Viaje',emoji:'✈️',meta:300,fecha:'',creado:d.creado}];localStorage.presu=JSON.stringify(d);});
  await page.reload();await page.locator('.barra button[data-v="resumen"]').click();expect(await orden()).toBe(false);await expect(page.locator('#rObjetivos')).toHaveCount(1);expect(e).toEqual([]);
});
test('gráfico: solo salen los periodos que enseñan algo distinto y no se borra nada',async({page})=>{
  const e=await abrir(page);const botones=()=>page.locator('#rCat button').evaluateAll(b=>b.map(x=>x.dataset.v));
  const con=async(creado,movs)=>{await page.evaluate(([c,m])=>{const d=JSON.parse(localStorage.presu);d.creado=c;d.movimientos=m;localStorage.presu=JSON.stringify(d);},[iso(creado),movs.map(n=>({id:'x'+n,tipo:'gasto',cat:'Ocio',importe:10,desc:'x',cuenta:'a',fecha:iso(n),ts:1}))]);await page.reload();await page.locator('.barra button[data-v="resumen"]').click();};
  await con(150,[0]);expect(await botones()).toEqual([]);
  await con(150,[0,10]);expect(await botones()).toEqual(['periodo','ult']);
  await con(150,[0,10,100]);expect(await botones()).toEqual(['periodo','ult','todo']);
  await page.locator('#rCat button[data-v="todo"]').click();await expect(page.locator('#rcCentro')).toContainText('30,00');
  await page.locator('#rCat button[data-v="ult"]').click();await expect(page.locator('#rcCentro')).toContainText('20,00');
  expect(await page.evaluate(()=>JSON.parse(localStorage.presu).movimientos.length)).toBe(3);expect(e).toEqual([]);
});
