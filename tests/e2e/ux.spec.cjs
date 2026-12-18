const {test,expect}=require('@playwright/test');
const fixture = () => {
  const h=new Date().toLocaleDateString('sv-SE');
  return {version:1,creado:h,nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:200,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:200,saldoFecha:h,saldoEn:Date.now()}],catVersion:3,categorias:['Comida','Súper','Transporte','Otros'],cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a'};
};
async function iniciar(page){
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},fixture());
  await page.goto('/');
  await expect(page.locator('.hero .grande')).toContainText('200');
  return errores;
}
const estado=page=>page.evaluate(()=>localStorage.getItem('presu'));
test('simulador no registra datos, actualiza al escribir y al pulsar una cantidad',async ({page})=>{
  const errores=await iniciar(page),antes=await estado(page);
  await page.locator('#iSimular').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.locator('#simImporte').fill('12,50');
  await expect(page.locator('#simSaldo')).toContainText('187,50');
  await page.locator('.sim-presets [data-importe="50"]').click();
  await expect(page.locator('#simSaldo')).toContainText('150');
  await page.locator('#simImporte').fill('210');
  await expect(page.locator('#simEtiqueta')).toContainText('Te faltarían');
  await expect(page.locator('#simSaldo')).toContainText('10');
  await page.getByRole('button',{name:'Listo',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await estado(page)).toBe(antes);
  expect(errores).toEqual([]);
});
test('gasto real, confirmación y deshacer después de guardar',async ({page})=>{
  const errores=await iniciar(page);
  await expect.poll(()=>page.evaluate(()=>typeof window.PresuMotion?.animate)).toBe('function');
  await page.locator('#iApuntar').click();
  await page.locator('#aImp').fill('12,50');
  await page.locator('#aDesc').fill('Ejemplo');
  await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  await expect(page.locator('#deshacer')).toContainText('Gasto apuntado');
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(1);
  await page.locator('#deshacer button').click();
  await expect(page.locator('.hero .grande')).toContainText('200');
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(0);
  await page.reload();
  await expect(page.locator('.hero .grande')).toContainText('200');
  expect(errores).toEqual([]);
});
test('modo oscuro, movimiento reducido, viewport pequeño y paisaje',async ({page})=>{
  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});
  await page.setViewportSize({width:375,height:667});
  const errores=await iniciar(page);
  await page.locator('#iSimular').click();
  await page.locator('#simImporte').fill('25');
  await expect(page.locator('#simSaldo')).toContainText('175');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.setViewportSize({width:667,height:375});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.getByRole('button',{name:'Listo',exact:true}).click();
  expect(errores).toEqual([]);
});
test('PWA sin conexión conserva simulador y datos',async ({page,context,browserName})=>{
  test.skip(browserName==='webkit','Comprobar SW offline instalado en iPhone físico además del navegador Chromium.');
  const errores=await iniciar(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.hero .grande')).toContainText('200');
  await page.locator('#iSimular').click();
  await page.locator('#simImporte').fill('25');
  await expect(page.locator('#simSaldo')).toContainText('175');
  expect(errores).toEqual([]);
});
