const {test,expect}=require('@playwright/test');
const iso=n=>{const x=new Date(2026,11,23);x.setDate(x.getDate()-n);return x.toLocaleDateString('sv-SE');};
const base=(movs,mas={})=>({version:1,creado:iso(120),nombre:'Alex',periodo:'semana',sobrante:'ahorro',diaMes:1,inicial:0,ingresos:[{id:'p',tipo:'semana',nombre:'Paga',emoji:'🛒',importe:100,frec:'semana',dia:1,cuenta:'a',desde:iso(120)}],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:500,saldoFecha:iso(1),saldoEn:+new Date(2026,11,22)}],catVersion:3,categorias:['Comida','Súper','Ocio','Transporte','Salud','Otros'],cambios:{},movimientos:movs,deudas:[],ultimaCuenta:'a',cuadrado:iso(1),...mas});
const g=(desc,importe,n,cat='Otros')=>({id:desc+n,tipo:'gasto',cat,importe,desc,cuenta:'a',fecha:iso(n),ts:+new Date(2026,11,23)-n*864e5});
async function abrir(page,d){
  // Contestar los cobros anteriores para que no haya preguntas pendientes
  for(let n=0;n<=120;n++){const x=new Date(2026,11,23);x.setDate(x.getDate()-n);if(x.getDay()===1)d.cambios['p|'+iso(n)]={importe:100,en:iso(n)};}
  const e=[];page.on('pageerror',x=>e.push(x.message));await page.clock.setFixedTime(new Date(2026,11,23,10));
  await page.addInitScript(x=>{if(!localStorage.getItem('presu'))localStorage.setItem('presu',JSON.stringify(x));},d);await page.goto('/');await page.locator('#iApuntar').waitFor();return e;}
const D=p=>p.evaluate(()=>JSON.parse(localStorage.presu));
const det=(p,l,mas)=>p.evaluate(([l,mas])=>{const antes=D;D=Object.assign({},D,{movimientos:l,fijos:[],fijoNo:{}},mas||{});try{const r=fijoDetectado('2026-12-23');return r&&[r.k,r.frec,r.dia,r.importe];}finally{D=antes;}},[l,mas]);
test('la categoría se marca sola al escribir y lo que tocas tú manda',async({page})=>{
  const e=await abrir(page,base([g('Bar Paco',9,3,'Ocio')]));const on=page.locator('#aCats .cat-t.on');
  await page.locator('#iApuntar').click();await page.locator('#aDesc').fill('Mercadona');await expect(on).toHaveAttribute('data-v','Súper');
  await page.locator('#aDesc').fill('bar paco');await expect(on).toHaveAttribute('data-v','Ocio');
  await page.locator('#aDesc').fill('zzz raro');await expect(on).toHaveCount(0);
  await page.locator('#aDesc').fill('cena con amigos');await expect(on).toHaveAttribute('data-v','Comida');
  await page.locator('#aCats .cat-t[data-v="Ocio"]').click();await page.locator('#aDesc').fill('gasolina');await expect(on).toHaveAttribute('data-v','Ocio');
  await page.locator('#aImp').fill('5');await page.locator('#bGuardar').click();expect((await D(page)).movimientos.at(-1).cat).toBe('Ocio');
  await page.locator('#iApuntar').click();await page.locator('#aDesc').fill('gasolina');await expect(on).toHaveAttribute('data-v','Ocio');expect(e).toEqual([]);
});
test('detecta solo lo que de verdad se repite',async({page})=>{
  const e=await abrir(page,base([]));
  expect(await det(page,[g('Gimnasio',30,50),g('Gimnasio',30,20)])).toEqual(['gimnasio','mes',3,30]);
  expect(await det(page,[g('Luz',40,80),g('Luz',44,50),g('Luz',42,20)])).toEqual(['luz','mes',3,42]);
  expect(await det(page,[g('Clase',12,23),g('Clase',12,16),g('Clase',12,9),g('Clase',12,2)])).toEqual(['clase','semana',1,12]);
  for(const l of [[g('Cena',15,50),g('Cena',22,20)],[g('Café',2,5),g('Café',2,3),g('Café',2,1)],[g('Gimnasio',30,20)],[g('Gimnasio',30,110),g('Gimnasio',30,80)],[g('Gimnasio',30,50),g('Gimnasio',30,35),g('Gimnasio',30,20)]])expect(await det(page,l)).toBeNull();
  const ok=[g('Gimnasio',30,50),g('Gimnasio',30,20)];
  expect(await det(page,ok,{fijoNo:{gimnasio:true}})).toBeNull();expect(await det(page,ok,{fijos:[{id:'f',nombre:'Gimnasio',importe:30,frec:'mes',dia:3}]})).toBeNull();expect(e).toEqual([]);
});
test('decir que sí crea el fijo una vez, sin contar dos veces lo ya pagado',async({page})=>{
  const e=await abrir(page,base([g('Gimnasio',30,50,'Salud'),g('Gimnasio',30,20,'Salud')]));
  await expect(page.locator('#iFijoCaja')).toContainText('Gimnasio');const antes=await page.locator('.hero .grande').textContent();expect((await D(page)).fijos).toHaveLength(0);
  await page.locator('#iFijoSi').click();await expect(page.locator('#iFijoCaja')).toHaveCount(0);const d=await D(page);
  expect(d.fijos).toHaveLength(1);expect(d.fijos[0]).toMatchObject({nombre:'Gimnasio',importe:30,frec:'mes',dia:3,desde:'2026-12-23'});expect(d.movimientos).toHaveLength(2);
  expect(await page.locator('.hero .grande').textContent()).toBe(antes);
  expect(await page.evaluate(()=>validarDatosCopia(D))).toBe(true);await page.reload();await expect(page.locator('#iFijoCaja')).toHaveCount(0);expect(e).toEqual([]);
});
test('decir que no lo calla para siempre y no toca el dinero',async({page})=>{
  const e=await abrir(page,base([g('Gimnasio',30,50),g('Gimnasio',30,20)]));await page.locator('#iFijoNo').click();await page.reload();await expect(page.locator('#iFijoCaja')).toHaveCount(0);expect((await D(page)).fijos).toHaveLength(0);expect(e).toEqual([]);
});
test('una costumbre no es una cuota: kebab, cenas, súper o copas nunca se proponen',async({page})=>{
  const e=await abrir(page,base([]));const mes=(d,c,i=8)=>[g(d,i,80,c),g(d,i,50,c),g(d,i,20,c)],sem=(d,c)=>[23,16,9,2].map(n=>g(d,8,n,c));
  for(const [d,c] of [['Kebab','Comida'],['Kebab','Otros'],['kebab con amigos','Otros'],['Cena','Comida'],['Mercadona','Súper'],['Mercadona','Otros'],['Copas','Fiesta'],['Cine','Ocio'],['Gasolina','Transporte'],['Zara','Ropa'],['Chuches','Comida']]){
    expect(await det(page,mes(d,c)),d+' '+c).toBeNull();expect(await det(page,sem(d,c)),d+' '+c).toBeNull();expect(await det(page,[g(d,8,50,c),g(d,8,20,c)]),d+' '+c).toBeNull();
  }
  // Las cuotas de verdad sí, aunque estén en Ocio, Comida u Otros
  for(const [d,c] of [['Netflix','Ocio'],['Spotify','Otros'],['Abono transporte','Transporte'],['Alquiler','Casa'],['Dentista','Salud'],['Seguro moto','Otros']])expect((await det(page,[g(d,20,50,c),g(d,20,20,c)]))?.[1],d).toBe('mes');
  // Si no se sabe qué es: con 2 no basta, con 3 iguales sí, con 3 parecidos no
  expect(await det(page,[g('Pepe',20,50),g('Pepe',20,20)])).toBeNull();expect((await det(page,mes('Pepe','Otros',20)))?.[1]).toBe('mes');expect(await det(page,[g('Pepe',20,80),g('Pepe',21,50),g('Pepe',20,20)])).toBeNull();
  expect(e).toEqual([]);
});
test('pagos: reconoce más comercios y no cuenta dos veces un pago repetido con otra tarjeta',async({page})=>{
  const e=await abrir(page,base([]));const leer=l=>page.evaluate(t=>leerPagos(t).map(x=>[x.comercio,x.cat,x.si]),l.map(x=>'PRESU; '+x).join('\n'));
  const cat=async c=>(await leer(['20 dic 2026, 10:00; 5,00 €; '+c+' ; Revolut Visa']))[0][1];
  for(const [c,k] of [['Mc Donalds Centro','Comida'],['Kebap Sol','Comida'],['El Forn Nou','Comida'],['Dialprix','Súper'],['Charter Norte','Súper'],['Ballenoil Norte','Transporte'],['Plenergy','Transporte'],['Eess Norte','Transporte'],['Tienda Rara','Otros']])expect(await cat(c),c).toBe(k);
  const a='20 dic 2026, 10:00; 50,00 €; Plenergy Norte 12 ; Revolut Visa',b=(h,i,c,t)=>`20 dic 2026, ${h}; ${i} €; ${c} ; ${t}`,si=async l=>(await leer(l)).map(x=>x[2]);
  expect(await si([a,b('10:01','50,00','Plenergy','Visa Electrón')])).toEqual([true,false]);
  expect(await si([a,b('10:01','50,00','Plenergy','Revolut Visa')])).toEqual([true,true]);   // misma tarjeta y otro nombre: no se toca
  expect(await si([a,b('10:01','49,00','Plenergy','Visa Electrón')])).toEqual([true,true]);
  expect(await si([a,b('10:20','50,00','Plenergy','Visa Electrón')])).toEqual([true,true]);
  expect(await si([a,b('10:01','50,00','Bar Sol','Visa Electrón')])).toEqual([true,true]);
  expect(e).toEqual([]);
});
