const { test, expect } = require('@playwright/test');
test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36' });

// Sueldo que cambia de día: datos inventados
const base=()=>({version:1,creado:'2026-10-23',nombre:'Ana',periodo:'mes',sobrante:'ahorro',diaMes:28,inicial:0,ingresos:[{id:'s',tipo:'sueldo',nombre:'Sueldo',emoji:'💼',importe:1700,frec:'mes',dia:28,cuenta:'a'}],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:0,saldoFecha:'2026-10-23',saldoEn:1}],catVersion:3,categorias:['Comida','Otros'],
 cambios:{'s|2026-10-28':{importe:1700,llego:'2026-10-28',llegoEn:5},'s|2026-11-28':{importe:1700,llego:'2026-11-28',llegoEn:5}},
 movimientos:[{id:'g',tipo:'gasto',cat:'Comida',importe:1000,desc:'x',cuenta:'a',fecha:'2026-11-30',ts:9},{id:'h',tipo:'gasto',cat:'Comida',importe:700,desc:'y',cuenta:'a',fecha:'2026-10-30',ts:9}],deudas:[],ultimaCuenta:'a',cuadrado:'2026-12-23'});
const datos = base();
const estado = page => page.evaluate(() => [vista, subAj, !!document.getElementById('hoja'), entradaAbierta]);
const espera = (page, v) => expect.poll(() => estado(page)).toEqual(v);

test('el botón atrás vuelve un paso cada vez', async ({ page }) => {
  await page.addInitScript(d => localStorage.setItem('presu', JSON.stringify(d)), datos);
  await page.goto('/');
  await page.locator('.barra button[data-v="resumen"]').click();
  await page.locator('#rMeter').click();
  await espera(page, ['resumen', '', true, false]);
  await page.goBack(); await espera(page, ['resumen', '', false, false]);
  await page.goBack(); await espera(page, ['inicio', '', false, false]);
});

test('Apuntar, Ajustes y sus apartados', async ({ page }) => {
  await page.addInitScript(d => localStorage.setItem('presu', JSON.stringify(d)), datos);
  await page.goto('/');
  await page.locator('#iApuntar').click();
  await espera(page, ['inicio', '', false, true]);
  await page.goBack(); await espera(page, ['inicio', '', false, false]);
  await page.evaluate(() => irA('ajustes'));
  await page.evaluate(() => irAjuste('perfil'));
  await page.locator('body').click({ position: { x: 3, y: 300 } });
  await expect.poll(() => page.evaluate(() => history.state && history.state.presu)).toBe(2);
  await page.goBack(); await espera(page, ['ajustes', '', false, false]);
  await page.goBack(); await espera(page, ['inicio', '', false, false]);
});

test('si se cierra con el botón de la app, atrás no se queda colgado', async ({ page }) => {
  await page.addInitScript(d => localStorage.setItem('presu', JSON.stringify(d)), datos);
  await page.goto('/');
  await page.locator('.barra button[data-v="resumen"]').click();
  await page.locator('#rMeter').click();
  await page.locator('#hoja #hCancelar, #hoja .hoja-cerrar').first().click();
  await expect.poll(() => page.evaluate(() => history.state.presu)).toBe(1);
  await page.goBack(); await espera(page, ['inicio', '', false, false]);
});

test('en las preguntas del principio vuelve a la anterior', async ({ page }) => {
  await page.goto('/');
  const paso = () => page.evaluate(() => B.paso);
  await page.locator('#bSeguir').click();
  await expect.poll(paso).toBe(1);
  await page.goBack(); await expect.poll(paso).toBe(0);
});
