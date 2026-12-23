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
test('barra animada: conserva nodo, foco, estado activo y datos al cambiar de pestaña',async ({page})=>{
  const errores=await iniciar(page),antes=await estado(page);
  await page.evaluate(()=>{window.__testTab=document.querySelector('.barra');});
  const tab=page.locator('.barra button[data-v=movimientos]');
  await tab.focus();await page.keyboard.press('Enter');
  await expect(page.locator('.app h1')).toHaveText('Movimientos');
  await expect(tab).toHaveAttribute('aria-current','page');
  expect(await page.evaluate(()=>window.__testTab===document.querySelector('.barra'))).toBe(true);
  await expect(tab).toBeFocused();
  await expect(page.locator('.barra [aria-current=page]')).toHaveCount(1);
  await page.locator('.barra button[data-v=calendario]').click();
  await page.locator('.barra button[data-v=resumen]').click();
  await expect(page.locator('.app h1')).toHaveText('Resumen');
  expect(await page.evaluate(()=>document.querySelector('.barra').style.getPropertyValue('--tab-index').trim())).toBe('4');
  expect(await page.evaluate(()=>window.__testTab===document.querySelector('.barra'))).toBe(true);
  expect(await estado(page)).toBe(antes);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('.barra button[data-v=inicio]').click();
  expect(await page.evaluate(()=>getComputedStyle(document.querySelector('.barra'),'::before').transitionDuration)).toBe('0s');
  await expect(page.locator('.barra [aria-current=page]')).toHaveCount(1);
  expect(errores).toEqual([]);
});
test('feedback de presión sin disparar acciones al arrastrar o cancelar',async ({page})=>{
  const errores=await iniciar(page),antes=await estado(page);
  const target=page.locator('#iSimular');
  await target.dispatchEvent('pointerdown',{isPrimary:true,button:0,pointerId:42,clientX:40,clientY:100,pointerType:'touch'});
  await expect(target).toHaveAttribute('data-ux-press','button');
  await expect.poll(()=>target.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeLessThan(.99);
  await target.dispatchEvent('pointermove',{isPrimary:true,pointerId:42,clientX:40,clientY:130,pointerType:'touch'});
  await expect(target).not.toHaveAttribute('data-ux-press','button');
  await target.dispatchEvent('pointerdown',{isPrimary:true,button:0,pointerId:43,clientX:40,clientY:100,pointerType:'touch'});
  await target.dispatchEvent('pointercancel',{isPrimary:true,pointerId:43,pointerType:'touch'});
  await expect(target).not.toHaveAttribute('data-ux-press','button');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await estado(page)).toBe(antes);
  await target.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await estado(page)).toBe(antes);
  expect(errores).toEqual([]);
});
test('segmento animado sobre DOM renovado, estado seleccionado y movimiento reducido',async ({page})=>{
  const errores=await iniciar(page);
  // Desde presu-v15 solo salen los periodos con gastos distintos: hacen falta gastos de hace 10 y 100 días.
  await page.evaluate(()=>{const f=n=>{const y=new Date();y.setDate(y.getDate()-n);return y.toLocaleDateString('sv-SE');},d=JSON.parse(localStorage.getItem('presu'));d.creado=f(150);d.movimientos=[0,10,100].map(n=>({id:'s'+n,tipo:'gasto',cat:'Comida',importe:5,desc:'x',cuenta:'a',fecha:f(n),ts:1}));localStorage.setItem('presu',JSON.stringify(d));});
  await page.reload();await page.locator('#iApuntar').waitFor();const antes=await estado(page);
  await page.locator('.barra button[data-v=resumen]').click();
  await expect(page.locator('#rCat')).toBeVisible();
  await page.evaluate(()=>{
    window.__segmentosVistos=0;
    new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes)if(n.nodeType===1&&n.matches('.ux-seg-indicador'))window.__segmentosVistos++;}).observe(document.body,{subtree:true,childList:true});
  });
  await page.locator('#rCat button[data-v=ult]').click();
  await expect(page.locator('#rCat button[data-v=ult]')).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>page.evaluate(()=>window.__segmentosVistos)).toBeGreaterThan(0);
  await expect(page.locator('.ux-seg-indicador')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  const vistos=await page.evaluate(()=>window.__segmentosVistos);
  await page.locator('#rCat button[data-v=todo]').click();
  await expect(page.locator('#rCat button[data-v=todo]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.ux-seg-indicador')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__segmentosVistos)).toBe(vistos);
  expect(await estado(page)).toBe(antes);
  expect(errores).toEqual([]);
});
test('feedback de saldo presenta el importe real de inmediato y no duplica el guardado',async ({page})=>{
  const errores=await iniciar(page);
  await page.locator('#iApuntar').click();
  await page.locator('#aImp').fill('12,50');
  await page.locator('#aDesc').fill('Gasto de prueba');
  await page.evaluate(()=>{
    window.__saldoCambio=false;
    new MutationObserver(rs=>{if(rs.some(r=>r.target instanceof Element&&r.target.matches('.hero .grande.ux-value-changed')))window.__saldoCambio=true;}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
  });
  await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  await expect.poll(()=>page.evaluate(()=>window.__saldoCambio)).toBe(true);
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(1);
  await page.locator('#deshacer button').click();
  await expect(page.locator('.hero .grande')).toContainText('200');
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(0);
  expect(errores).toEqual([]);
});
test('arranque sin conexión desde shell único, gasto guardado offline y reapertura',async ({page,context,browserName})=>{
  test.skip(browserName==='webkit','Verificar además la PWA instalada y el SW en iPhone físico.');
  const errores=await iniciar(page);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  const keys=await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    const names=(await caches.keys()).filter(x=>x.startsWith('presu:'+reg.scope+':'));
    if(names.length!==1)throw Error('Debe haber una sola caché de esta PWA: '+names.length);
    return (await (await caches.open(names[0])).keys()).map(r=>new URL(r.url).pathname);
  });
  expect(keys.filter(p=>p.endsWith('/index.html'))).toHaveLength(1);
  expect(keys).not.toContain('/');
  await context.setOffline(true);
  await page.goto('/?prueba=offline');
  await expect(page.locator('.hero .grande')).toContainText('200');
  await page.locator('#iApuntar').click();
  await page.locator('#aImp').fill('12,50');
  await page.locator('#aDesc').fill('Movimiento offline');
  await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  await page.reload();
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(1);
  expect(errores).toEqual([]);
});
test('calendario con historial largo carga anteriores bajo demanda, sin modificar datos',async ({page})=>{
  const d=fixture(), hoy=new Date();
  const fecha=i=>{const x=new Date(hoy);x.setDate(x.getDate()-i);return x.toLocaleDateString('sv-SE');};
  d.creado=fecha(365*2);
  d.movimientos=Array.from({length:1800},(_,i)=>({id:'m'+i,tipo:'gasto',importe:1,fecha:fecha(i%720+1),desc:'Ejemplo '+i,cat:'Comida',cuenta:'a',ts:i}));
  const errores=[];page.on('pageerror',e=>errores.push(e.message));
  await page.addInitScript(v=>{localStorage.setItem('presu',JSON.stringify(v));},d);
  await page.goto('/');
  const antes=await estado(page);
  await page.locator('.barra button[data-v=calendario]').click();
  await expect(page.locator('.lv.pasado')).toHaveCount(0);
  for(let i=0;i<3;i++)await page.locator('#calMenos').click();
  await page.locator('.cl-t').nth(1).click();
  await expect(page.locator('.lv.pasado')).toHaveCount(1);
  const ultimo=page.locator('.lv.pasado').last();
  await ultimo.locator('.lv-ver').click();
  await expect(ultimo.locator('.lv-lista')).toBeVisible();
  expect(await estado(page)).toBe(antes);
  expect(errores).toEqual([]);
});
test('persistencia local solo bajo petición y sin cambiar los datos financieros',async ({page})=>{
  await page.addInitScript(()=>{
    window.__persistCalls=0;
    Object.defineProperty(navigator,'storage',{configurable:true,value:{persisted:async()=>false,persist:async()=>{window.__persistCalls++;return true;}}});
  });
  const errores=await iniciar(page),antes=await estado(page);
  await page.locator('#bAjustes').click();
  const boton=page.locator('#jPersistencia');
  await expect(boton).toBeVisible();
  expect(await page.evaluate(()=>window.__persistCalls)).toBe(0);
  await boton.click();
  await expect(boton).toBeDisabled();
  await expect(page.locator('#jPersistenciaEstado')).toContainText('ha concedido la persistencia');
  expect(await page.evaluate(()=>window.__persistCalls)).toBe(1);
  expect(await estado(page)).toBe(antes);
  expect(errores).toEqual([]);
});

test('reparación del reparto antiguo, ida y vuelta semanal/mensual y persistencia',async ({page})=>{
  const errores=[];
  page.on('pageerror',e=>errores.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.clock.setFixedTime(new Date('2026-12-18T12:00:00+01:00'));
  const d={...fixture(),creado:'2026-10-19',inicial:null,gastarHasta:'2027-06-30',
    repartoAhorro:[{desde:'2026-10-19',ultimo:'2027-07-26',n:41,total:370}],
    movimientos:[{id:'m1',tipo:'gasto',importe:5,fecha:'2026-12-15',cuenta:'a',desc:'Ejemplo',cat:'Comida'}],
    arregloBorrados:true,arregloUsos:true,cuadrado:'2026-12-18',ultimaCopia:'2026-12-18'};
  await page.addInitScript(d=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(d));},d);
  await page.goto('/');
  const hero=page.locator('.hero .grande');
  await expect(hero).toContainText('85');
  let datos=JSON.parse(await estado(page));
  expect(datos.repartoAhorro[0]).toEqual({desde:'2026-10-19',ultimo:'2027-06-28',n:37,total:370});
  expect(datos.movimientos).toEqual(d.movimientos);
  const reparados=datos.repartoAhorro;
  await page.locator('#bAjustes').click();
  await page.locator('#jPeriodo button[data-v=mes]').click();
  expect(JSON.parse(await estado(page)).periodo).toBe('mes');
  await page.reload();
  await page.locator('#bAjustes').click();
  await page.locator('#jPeriodo button[data-v=semana]').click();
  await page.locator('#bVolver').click();
  await expect(hero).toContainText('85');
  datos=JSON.parse(await estado(page));
  expect(datos.repartoAhorro).toEqual(reparados);
  expect(datos.movimientos).toEqual(d.movimientos);
  expect(datos.cuentas).toEqual(d.cuentas);
  expect(errores).toEqual([]);
});

test('navegación repetida conserva datos, foco y calcula tras guardar',async ({page})=>{
  const errores=await iniciar(page),antes=await estado(page);
  // Real taps across the four views, then rapid programmatic clicks to exercise interruption.
  for(let i=0;i<2;i++)for(const v of ['movimientos','calendario','resumen','inicio']){
    await page.locator('.barra button[data-v="'+v+'"]').click();
    await expect(page.locator('.app')).toHaveAttribute('data-vista',v);
    await expect(page.locator('.barra [aria-current=page]')).toHaveCount(1);
  }
  await page.evaluate(()=>{for(const v of ['calendario','resumen','movimientos','inicio'])document.querySelector('.barra button[data-v="'+v+'"]').click();});
  await expect(page.locator('.app')).toHaveAttribute('data-vista','inicio');
  const styles=await page.locator('.barra').evaluate(el=>({filter:getComputedStyle(el).backdropFilter||getComputedStyle(el).webkitBackdropFilter,animation:getComputedStyle(document.querySelector('.app')).animationName}));
  expect(styles.filter).toBe('none');expect(styles.animation).toBe('none');
  expect(await estado(page)).toBe(antes);
  await page.locator('#iApuntar').click();await page.locator('#aImp').fill('12,50');
  await page.locator('#aDesc').fill('Prueba de navegación');await page.locator('#bGuardar').click();
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  for(const v of ['calendario','resumen','movimientos','inicio']){
    await page.locator('.barra button[data-v="'+v+'"]').click();
    await expect(page.locator('.app')).toHaveAttribute('data-vista',v);
  }
  await expect(page.locator('.hero .grande')).toContainText('187,50');
  await expect(page.locator('.inicio-recientes')).toContainText('Prueba de navegación');
  expect(JSON.parse(await estado(page)).movimientos).toHaveLength(1);
  expect(errores).toEqual([]);
});

test('Motion Mint: actualización conserva 16 euros, panel desde cualquier pestaña y anchuras móviles',async({page})=>{
  const d=fixture();d.movimientos=[{id:'m16',tipo:'gasto',importe:184,fecha:d.creado,cuenta:'a',desc:'Ejemplo',cat:'Comida'}];d.arregloBorrados=true;d.arregloUsos=true;
  await page.addInitScript(v=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(v));},d);
  await page.goto('/');await expect(page.locator('.hero .grande')).toContainText('16');
  const antes=await estado(page);
  for(const width of [320,375,390,412]){
    await page.setViewportSize({width,height:844});
    for(const v of ['movimientos','calendario','resumen','inicio']){
      await page.locator('.barra button[data-v="'+v+'"]').click();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
    }
    await page.locator('.barra button[data-v="resumen"]').click();
    await page.locator('#iApuntar').click();
    await expect(page.locator('#fApuntar')).toBeVisible();
    await page.locator('.mint-presets [data-importe="10"]').click();
    await expect(page.locator('#aImp')).toHaveValue('10');
    await page.locator('#aCerrar').click();await expect(page.locator('#fApuntar')).toBeHidden();
    expect(await estado(page)).toBe(antes);
  }
  await page.reload();await expect(page.locator('.hero .grande')).toContainText('16');expect(await estado(page)).toBe(antes);
});
test('Motion Mint: cuestionario nuevo mantiene pasos y borrador',async({page})=>{
  await page.goto('/');await expect(page.locator('.paso h1')).toContainText('Esto es Pre$u');
  await expect(page.locator('.mint-brand')).toHaveText('Pre$u');
  await page.locator('#bSeguir').click();await expect(page.locator('.paso')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('presu'))).toBeNull();
});
