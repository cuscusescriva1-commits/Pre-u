const {test,expect}=require('@playwright/test');
const datos=(tipo)=>{const h=new Date().toLocaleDateString('sv-SE');return {version:1,creado:h,nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:200,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:200,saldoFecha:h,saldoEn:Date.now()}],catVersion:3,categorias:['Comida','Otros'],cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a'};};
async function abrir(page){const e=[];page.on('pageerror',x=>e.push(x.message));await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},datos());await page.goto('/');await expect(page.locator('.hero .grande')).toContainText('200');return e;}
test('anillo: parpadea, abre una sola vez y guarda un gasto',async({page})=>{
  const e=await abrir(page),antes=await page.evaluate(()=>localStorage.presu);
  await page.waitForTimeout(1000);
  await page.locator('#iAnillo').click();
  expect(await page.evaluate(()=>document.querySelector('.mint-luz').getAnimations().length)).toBeGreaterThan(1);
  await expect(page.locator('#fApuntar')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.presu)).toBe(antes);
  await page.locator('#aImp').fill('25');await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('175');
  expect(await page.evaluate(()=>JSON.parse(localStorage.presu).movimientos.length)).toBe(1);
  await expect(page.locator('.mint-fantasma,.mint-onda')).toHaveCount(0);expect(e).toEqual([]);
});
test('anillo: siempre abre en Gasto y conserva el importe',async({page})=>{
  const e=await abrir(page);
  await page.locator('#iApuntar').click();await page.locator('#aTipo button[data-v="ingreso"]').click();await page.locator('#aImp').fill('9');await page.locator('#aCerrar').click();
  await expect(page.locator('#fApuntar')).toBeHidden();
  await page.locator('#iAnillo').click();await expect(page.locator('#fApuntar')).toBeVisible();
  await expect(page.locator('#aTipo button.on')).toHaveAttribute('data-v','gasto');await expect(page.locator('#aImp')).toHaveValue('9');expect(e).toEqual([]);
});
test('anillo: si cambias de pestaña enseguida no se abre',async({page})=>{
  const e=await abrir(page);
  await page.evaluate(()=>{document.querySelector('#iAnillo').click();document.querySelector('.barra button[data-v="resumen"]').click();});
  await page.waitForTimeout(500);await expect(page.locator('.app')).toHaveAttribute('data-vista','resumen');await expect(page.locator('#fApuntar')).toHaveCount(0);expect(e).toEqual([]);
});
test('anillo con teclado y movimiento reducido',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:360,height:667});const e=await abrir(page);
  const m=await page.evaluate(()=>{const c=q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};return {a:c('.mint-dial'),b:c('#iAnillo'),l:c('.mint-luz'),ancho:document.documentElement.scrollWidth}});
  expect(m.ancho).toBeLessThanOrEqual(360);for(const q of ['b','l'])for(const i of [0,1])expect(Math.abs(m.a[i]-m[q][i])).toBeLessThan(2);
  await page.locator('#iAnillo').focus();await page.keyboard.press('Enter');await expect(page.locator('#fApuntar')).toBeVisible();expect(e).toEqual([]);
});
test('arrastre corto vuelve arriba; gesto rápido cierra',async({page})=>{
  const e=await abrir(page);await page.locator('#iApuntar').click();await page.waitForTimeout(500);
  const asa=page.locator('.mint-asa'),y0=(await page.locator('#fApuntar').boundingBox()).y;let b=await asa.boundingBox();
  const x=b.x+b.width/2,y=b.y+b.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+50,{steps:4});await page.waitForTimeout(200);await page.mouse.up();
  await page.waitForTimeout(500);expect(Math.abs((await page.locator('#fApuntar').boundingBox()).y-y0)).toBeLessThan(2);
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+220,{steps:5});await page.mouse.up();
  await expect(page.locator('#fApuntar')).toBeHidden();expect(e).toEqual([]);
});
