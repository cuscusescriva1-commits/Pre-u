const {test,expect}=require('@playwright/test');
const iso=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.toLocaleDateString('sv-SE');};
const datos=()=>({version:1,creado:iso(60),nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:900,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:900,saldoFecha:iso(0),saldoEn:Date.now()},{id:'b',nombre:'Efectivo',emoji:'💶',saldo:50,saldoFecha:iso(0),saldoEn:Date.now()}],catVersion:3,categorias:['Comida','Súper','Ocio','Transporte','Otros'],cambios:{},
  movimientos:Array.from({length:40},(_,i)=>({id:'m'+i,tipo:'gasto',cat:['Comida','Ocio','Súper'][i%3],importe:3+i%5,desc:'Gasto '+i,cuenta:'a',fecha:iso(i),ts:Date.now()-i*864e5})),deudas:[],ultimaCuenta:'a'});
async function abrir(page){const e=[];page.on('pageerror',x=>e.push(x.message));await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},datos());await page.goto('/');await page.locator('#iApuntar').waitFor();return e;}
const n=p=>p.evaluate(()=>JSON.parse(localStorage.presu).movimientos.length);
const y=p=>p.evaluate(()=>Math.round(scrollY));
for(const v of ['movimientos','calendario','resumen'])test('apuntar desde '+v+' guarda y se queda ahí',async({page})=>{
  await page.setViewportSize({width:390,height:480});
  const e=await abrir(page);await page.locator('.barra button[data-v="'+v+'"]').click();await page.waitForTimeout(1300);
  await page.evaluate(()=>scrollTo(0,140));await page.waitForTimeout(100);const alto=await y(page);expect(alto).toBeGreaterThan(50);
  await page.locator('#iApuntar').click();await expect(page.locator('#fApuntar')).toBeVisible();
  await expect(page.locator('.app')).toHaveAttribute('data-vista',v);await expect(page.locator('#fApuntar')).toHaveCount(1);
  await page.locator('#aImp').fill('7,25');await page.locator('#aTipo button[data-v="ingreso"]').click();await expect(page.locator('#fApuntar')).toBeVisible();await expect(page.locator('#aImp')).toHaveValue('7,25');
  await page.locator('#aTipo button[data-v="gasto"]').click();await page.locator('#aCats button[data-v="Ocio"]').click();await page.locator('#aDesc').fill('Desde aquí');
  await page.locator('#bGuardar').click();await expect(page.locator('#fApuntar:visible')).toHaveCount(0);await expect(page.locator('.mint-fantasma')).toHaveCount(0);
  await expect(page.locator('.app')).toHaveAttribute('data-vista',v);expect(await n(page)).toBe(41);expect(await y(page)).toBe(alto);
  expect(await page.evaluate(()=>[...document.querySelector('.app').children].filter(x=>x.inert).length+(document.querySelector('.barra').inert?1:0)+(document.body.classList.contains('mint-lock')?1:0))).toBe(0);
  if(v==='movimientos')await expect(page.locator('.app')).toContainText('Desde aquí');
  await page.locator('#deshacer button').click();expect(await n(page)).toBe(40);await expect(page.locator('.app')).toHaveAttribute('data-vista',v);
  // Cerrar sin guardar conserva página y borrador, también al ir a otra pestaña.
  await page.locator('#iApuntar').click();await page.locator('#aImp').fill('9');await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();await expect(page.locator('.app')).toHaveAttribute('data-vista',v);
  await page.locator('.barra button[data-v="inicio"]').click();await page.locator('#iApuntar').click();await expect(page.locator('#fApuntar')).toHaveCount(1);await expect(page.locator('#aImp')).toHaveValue('9');await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();
  await page.locator('.barra button[data-v="'+v+'"]').click();await page.locator('#iApuntar').click();await expect(page.locator('#aImp')).toHaveValue('9');
  expect(await n(page)).toBe(40);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(e).toEqual([]);
});
test('importe vacío avisa sin cerrar y un traspaso se guarda sin salir de Calendario',async({page})=>{
  const e=await abrir(page);await page.locator('.barra button[data-v="calendario"]').click();await page.locator('#iApuntar').click();
  await page.locator('#bGuardar').click();await expect(page.locator('#aError')).toBeVisible();expect(await n(page)).toBe(40);
  await page.locator('#aTipo button[data-v="traspaso"]').click();await page.locator('#aImp').fill('10');await page.locator('#bGuardar').click();
  await expect(page.locator('.app')).toHaveAttribute('data-vista','calendario');expect(await n(page)).toBe(41);expect(e).toEqual([]);
});
test('un gasto grande pregunta y, al contestar, sigues en Resumen',async({page})=>{
  const e=await abrir(page);await page.locator('.barra button[data-v="resumen"]').click();await page.locator('#iApuntar').click();
  await page.locator('#aImp').fill('880');await page.locator('#bGuardar').click();await expect(page.locator('#hoja')).toBeVisible();
  await expect(page.locator('.app')).toHaveAttribute('data-vista','resumen');expect(await n(page)).toBe(40);
  await page.keyboard.press('Escape');await expect(page.locator('#fApuntar')).toBeVisible();await expect(page.locator('#aImp')).toHaveValue('880');expect(e).toEqual([]);
});
test('abrir Apuntar tras guardar: el aviso no tapa Guardar y vuelve al cerrar',async({page})=>{
  const e=await abrir(page);await page.locator('.barra button[data-v="movimientos"]').click();
  await page.locator('#iApuntar').click();await page.locator('#aImp').fill('4');await page.locator('#bGuardar').click();await expect(page.locator('#deshacer')).toBeVisible();
  await page.locator('#iApuntar').click();await expect(page.locator('#deshacer')).toBeHidden();
  await page.locator('#aCerrar').click();await expect(page.locator('#deshacer')).toBeVisible();expect(e).toEqual([]);
});
