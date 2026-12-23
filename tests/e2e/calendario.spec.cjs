const {test,expect}=require('@playwright/test');
const iso=n=>{const x=new Date(2026,11,23);x.setDate(x.getDate()-n);return x.toLocaleDateString('sv-SE');};
const g=(id,importe,n,mas={})=>({id,tipo:'gasto',cat:'Comida',importe,desc:'Gasto '+id,cuenta:'a',fecha:iso(n),ts:+new Date(2026,11,23)-n*864e5,...mas});
const base=(P='semana',mas={})=>{const d={version:1,creado:iso(80),nombre:'Alex',periodo:P,sobrante:'ahorro',diaMes:1,inicial:0,ingresos:[{id:'p',tipo:P,nombre:'Paga',emoji:'🛒',importe:140,frec:P,dia:1,cuenta:'a',desde:iso(80)}],fijos:[{id:'s',nombre:'Música',emoji:'🎵',importe:10,frec:'mes',dia:28,cuenta:'a',desde:iso(80),cat:'Ocio'}],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:900,saldoFecha:iso(0),saldoEn:+new Date(2026,11,23)}],catVersion:3,categorias:['Comida','Súper','Ocio','Transporte','Salud','Otros'],cambios:{},movimientos:[g('1',5,1),g('2',60,6),g('3',8,8),g('c',90,-20,{desc:'Concierto',origen:'programado'})],deudas:[],ultimaCuenta:'a',cuadrado:iso(0),...mas};
  for(let n=0;n<=80;n++){const x=new Date(2026,11,23);x.setDate(x.getDate()-n);if(P==='semana'?x.getDay()===1:x.getDate()===1)d.cambios['p|'+iso(n)]={importe:140,en:iso(n)};}return d;};
async function abrir(page,d){const e=[];page.on('pageerror',x=>e.push(x.message));await page.clock.setFixedTime(new Date(2026,11,23,10));await page.addInitScript(x=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(x));},d);await page.goto('/');await page.locator('.barra button[data-v=calendario]').click();await page.locator('.cl').waitFor();return e;}
const guardado=p=>p.evaluate(()=>localStorage.presu);
const tocar=async(page,i)=>{const b=await page.locator('#clGraf').boundingBox();await page.mouse.click(b.x+(11+i*316/14)/338*b.width,b.y+90);};
test('calendario: la línea coincide al céntimo con «Deberías tener», hacia atrás y hacia delante',async({page})=>{
  const e=await abrir(page,base());
  const malos=await page.evaluate(()=>{
    const real=hoyIso,D0=D,h=real(),malos=[];let sem=7,n=0;const az=k=>{sem=(sem*16807)%2147483647;return sem%k;};
    for(let c=0;c<60;c++){
      const cuentas=[{id:'a',nombre:'Banco',emoji:'💳',saldo:300+az(900),saldoFecha:masDias(h,-az(20)),saldoEn:1},{id:'b',nombre:'Efectivo',emoji:'💵',saldo:az(200),saldoFecha:masDias(h,-az(20)),saldoEn:1},{id:'z',nombre:'Sin saldo',emoji:'💳'}];
      const cta=()=>['a','b','z'][az(3)],d=JSON.parse(JSON.stringify(D0));
      Object.assign(d,{creado:masDias(h,-40),cuentas,cambios:{},deudas:[{id:'x',tipo:'meDeben',persona:'P',importe:20,cuenta:'a',fecha:masDias(h,-az(30)),ts:9,pagos:[{modo:'dinero',cuenta:'b',importe:5,fecha:masDias(h,-az(5)),ts:9}]}],
        ingresos:[{id:'p',tipo:'semana',nombre:'P',emoji:'🛒',importe:100+az(90),frec:'semana',dia:1+az(7),cuenta:'a',desde:masDias(h,-40)},{id:'q',tipo:'mes',nombre:'Q',emoji:'💶',importe:200,frec:'mes',dia:1+az(28),cuenta:cta(),desde:masDias(h,-40)}],
        fijos:[{id:'f',nombre:'F',emoji:'🏠',importe:40+az(99),frec:'mes',dia:1+az(28),cuenta:cta(),desde:masDias(h,-40)},{id:'g',nombre:'G',emoji:'🎵',importe:3.33,frec:'semana',dia:1+az(7),cuenta:cta(),desde:masDias(h,-40)}],
        movimientos:Array.from({length:40},(_,i)=>({id:'m'+i,tipo:['gasto','gasto','ingreso','traspaso'][az(4)],importe:r2(az(5000)/100+.01),desc:'x',cat:'Comida',cuenta:cta(),a:cta(),fecha:masDias(h,az(60)-38),ts:9,sinCuenta:az(9)===0}))});
      D=d;
      // cobros y fijos: unos llegaron, otros con otra cantidad y otros no
      d.ingresos.forEach(it=>fechasDe(it,d.creado,h).forEach(f=>{const k=az(5);if(k===4)return;d.cambios[clave(it,f)]=k===0?{no:true}:{importe:k===1?77:it.importe,llego:k===2?masDias(f,-1):undefined,llegoEn:9};}));
      d.fijos.forEach(it=>fechasDe(it,d.creado,masDias(h,25)).forEach(f=>{const k=az(8);if(k===0)d.cambios[clave(it,f)]={no:true};if(k===1)d.cambios[clave(it,f)]={importe:12};}));
      const B=dineroBanco(),ini=cuentas.slice(0,2).map(k=>k.saldoFecha).sort().at(-1),dias=diasEntre(ini,h)+28,S=saldosPorDia(B,ini,dias);
      for(let i=1;i<dias;i++){const f=masDias(ini,i);hoyIso=()=>f;const puestos=[];
        if(f>h)d.ingresos.forEach(it=>fechasDe(it,masDias(h,1),f).forEach(x=>{const q=clave(it,x);if(!d.cambios[q]){d.cambios[q]={importe:it.importe,llegoEn:9};puestos.push(q);}}));
        const v=r2(saldoCuenta(cuentas[0])+saldoCuenta(cuentas[1]));puestos.forEach(q=>delete d.cambios[q]);hoyIso=real;n++;if(Math.abs(v-S[i])>.004)malos.push([c,f,v,S[i]]);}
    }
    hoyIso=real;D=D0;return{n,malos:malos.slice(0,5),t:malos.length};});
  expect(malos.malos).toEqual([]);expect(malos.n).toBeGreaterThan(1500);expect(e).toEqual([]);
});
test('calendario: recorrer la línea, tocar un día, moverse y volver a hoy',async({page})=>{
  const e=await abrir(page,base()),antes=await guardado(page),num=page.locator('#clNum');
  await expect(num).toHaveText(/^900,00/);await expect(page.locator('#clDice')).toHaveText('en el banco hoy');await expect(page.locator('.cl-queda')).toContainText(await page.evaluate(()=>eur(calcular(D).queda)));await expect(page.locator('.lv-viene .lv-f')).toHaveCount(3);
  // día 28: entra la paga (140) y sale la música (10)
  await tocar(page,8);await expect(num).toHaveText(/^1\.030,00/);await expect(page.locator('#clDice')).toHaveText('tendrás en el banco el lun 28 dic');await expect(page.locator('[data-dia="2026-12-28"] .lv-f')).toHaveCount(2);
  await page.locator('#calVuelve').click();await expect(num).toHaveText(/^900,00/);
  await tocar(page,2);await expect(num).toHaveText(/^900,00/);await expect(page.locator('#clDice')).toContainText('tenías');await expect(page.locator('[data-dia="2026-12-22"] .lv-cifra')).toContainText('5,00');
  await tocar(page,1);await expect(num).toHaveText(/^905,00/);
  // arrastrar: el número cambia sin soltar
  const b=await page.locator('#clGraf').boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+90);await page.mouse.down();await page.mouse.move(b.x+b.width*.97,b.y+92,{steps:8});await expect(page.locator('#clDice')).toContainText('3 ene');await expect(page.locator('[data-dia="2026-12-21"]')).toHaveCount(1);await page.mouse.up();await expect(page.locator('[data-dia="2027-01-03"]')).toHaveCount(1);
  await page.locator('#clGraf').focus();await page.keyboard.press('ArrowLeft');await expect(page.locator('#clDice')).toContainText('2 ene');await expect(page.locator('#clGraf')).toBeFocused();
  await page.locator('#calHoy').click();await expect(page.locator('#clDice')).toHaveText('en el banco hoy');
  await page.locator('#calMas').click();await expect(page.locator('.lv-viene')).toContainText('Concierto');await expect(page.locator('#calHoy')).toBeVisible();await page.locator('#calHoy').click();
  for(let i=0;i<6;i++)if(await page.locator('#calMenos').isEnabled())await page.locator('#calMenos').click();await expect(page.locator('#calMenos')).toBeDisabled();await expect(page.locator('.lv-viene')).toHaveCount(0);
  await page.locator('#calHoy').click();for(let i=0;i<26;i++)if(await page.locator('#calMas').isEnabled())await page.locator('#calMas').click();await expect(page.locator('#calMas')).toBeDisabled();
  expect(await page.locator('.app').innerHTML()).not.toMatch(/NaN|undefined|Infinity/);expect(await guardado(page)).toBe(antes);expect(e).toEqual([]);
});
test('calendario: tus semanas se abren y se cierran, y las pasadas siguen ahí',async({page})=>{
  const e=await abrir(page,base());await expect(page.locator('.cl-t')).toHaveCount(3);await page.locator('.cl-t').nth(1).click();await expect(page.locator('#calDetalle .lv')).toContainText('Esta semana');await page.locator('.cl-t').first().click();await expect(page.locator('#calDetalle .lv')).toContainText('La semana pasada');await page.locator('.lv-ver').click();await expect(page.locator('#calDetalle .lv-lista')).toBeVisible();
  await page.locator('.cl-t').first().click();await expect(page.locator('#calDetalle .lv')).toHaveCount(0);expect(e).toEqual([]);
});
test('calendario: programar desde un día lo guarda ese día y baja la línea',async({page})=>{
  const e=await abrir(page,base());await tocar(page,10);await expect(page.locator('[data-dia="2026-12-30"]')).toContainText('Nada previsto');await page.locator('.cal-det [data-f]').click();
  await expect(page.locator('#eFecha')).toHaveValue('2026-12-30');await page.locator('#eImp').fill('15');await page.locator('#eDesc').fill('Regalo');await page.locator('#eCats .chip').first().click();await page.locator('#hGuardar').click();
  await expect(page.locator('[data-dia="2026-12-30"]')).toContainText('Regalo');await expect(page.locator('#clNum')).toHaveText(/^1\.015,00/);expect(e).toEqual([]);
});
test('calendario: avisa si te quedarás en negativo y sin saldo puesto pide ponerlo',async({page})=>{
  const e=await abrir(page,base('semana',{cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:4,saldoFecha:iso(0),saldoEn:+new Date(2026,11,23)}],ingresos:[]}));
  await expect(page.locator('.cl-ojo')).toContainText('28 dic');await expect(page.locator('.cl-ojo')).toContainText('6,00');await expect(page.locator('.cl-cero')).toHaveCount(1);
  await page.evaluate(()=>{D.cuentas=[{id:'a',nombre:'Banco',emoji:'💳'}];pintarApp();});await expect(page.locator('#clGraf')).toHaveCount(0);await expect(page.locator('.lv-viene')).toBeVisible();await page.locator('#calPoner').click();await expect(page.locator('.app h1')).toHaveText('Resumen');expect(e).toEqual([]);
});
test('calendario por meses',async({page})=>{
  const e=await abrir(page,base('mes'));await expect(page.locator('.cl-queda')).toContainText('este mes');await expect(page.locator('.cl-t').first()).toContainText('Este mes');await page.locator('.cl-t').nth(1).click();await expect(page.locator('#calDetalle')).toContainText('El mes que viene');expect(e).toEqual([]);
});
for(const [w,h,b] of [[320,568,0],[360,740,0],[375,667,0],[375,812,34],[390,844,34],[440,956,34]])test(`menú bajo y calendario sin desbordes en ${w}×${h}`,async({page,context})=>{
  await page.setViewportSize({width:w,height:h});const s=await context.newCDPSession(page);await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:b?47:20,bottom:b,left:0,right:0}});
  const e=await abrir(page,base('semana',{ingresos:[{id:'p',tipo:'semana',nombre:'Paga',emoji:'🛒',importe:1450,frec:'semana',dia:1,cuenta:'a',desde:iso(80)}]}));
  for(const tema of ['light','dark'])for(const v of ['calendario','inicio','movimientos','resumen']){
    await page.emulateMedia({colorScheme:tema});await page.locator(`.barra button[data-v=${v}]`).click();
    const r=await page.evaluate(()=>{const n=document.querySelector('.barra'),a=n.getBoundingClientRect(),bs=[...n.querySelectorAll('button')].map(x=>x.getBoundingClientRect());return{alto:a.height,abajo:innerHeight-a.bottom,minimo:Math.min(...bs.map(x=>x.height)),libre:innerHeight-Math.max(...bs.map(x=>x.bottom)),ancho:document.documentElement.scrollWidth,corta:[...document.querySelectorAll('.cl-t b,.lv-f .t b,.cl-num')].filter(x=>x.scrollWidth>x.clientWidth+1).length};});
    expect(r.alto).toBeLessThanOrEqual(b?78:65);expect(r.abajo).toBe(0);expect(r.minimo).toBeGreaterThanOrEqual(44);expect(r.libre).toBeGreaterThanOrEqual(b?18:6);expect(r.ancho).toBeLessThanOrEqual(w);expect(r.corta).toBe(0);
    await page.evaluate(()=>scrollTo(0,1e6));const tapa=await page.evaluate(()=>{const u=[...document.querySelector('.app').children].filter(x=>x.offsetHeight&&getComputedStyle(x).position!=='fixed').at(-1);return u.getBoundingClientRect().bottom-document.querySelector('.barra').getBoundingClientRect().top;});expect(tapa,v).toBeLessThanOrEqual(0);
  }
  expect(e).toEqual([]);
});
