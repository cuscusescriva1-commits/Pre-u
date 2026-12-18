// Motor real de Pre$u. Datos sintéticos, deterministas y sin información personal.
// Ejecutar: node tests/finance-regression.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const src = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts = [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const script = scripts[1].replace(/\npintar\(\);\n/,'\n');
const storage = new Map();
const localStorage = {getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const document = {addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}};
const window = {addEventListener(){},matchMedia(){return {matches:false}}};
function suite(assert,privateCopy) {
  const fixHoy = '2026-12-18';
  hoyIso = () => fixHoy;
  let cases = 0, checks = 0;
  const eq = (a,b,msg) => { checks++; assert.deepStrictEqual(a,b,msg); };
  const yes = (a,msg) => { checks++; assert.ok(a,msg); };
  const clone = x => JSON.parse(JSON.stringify(x));
  const base = (P='semana',diaMes=1,creado='2026-10-20') => ({
    version:1,nombre:'Prueba',creado,periodo:P,diaMes,sobrante:'siguiente',inicial:null,
    ingresos:[],fijos:[],ahorro:null,objetivos:[],cambios:{},movimientos:[],deudas:[],
    cuentas:[{id:'a',nombre:'Banco',saldo:1000,saldoFecha:creado,saldoEn:1},{id:'b',nombre:'Efectivo',saldo:20,saldoFecha:creado,saldoEn:1}],
    categorias:CATEGORIAS.slice(),catVersion:CAT_VERSION,ultimaCuenta:'a',arregloBorrados:true,arregloUsos:true
  });
  const tramo=(a,b,total,P)=>({desde:a,ultimo:b,n:contarPeriodos(a,b,P),total});
  const totalTramos=(ts,P)=>r2(ts.reduce((s,t)=>s+sumaTramo(t,P),0));
  const motor=(d,h=fixHoy)=>{let hist=[];const c=calcular(d,h,undefined,hist);return {c,hist};};
  const inm = d => JSON.stringify([d.movimientos,d.ingresos,d.fijos,d.cambios,d.cuentas,d.deudas,d.ahorro,d.gastarHasta,d.inicialHasta,d.sobranteHist]);
  // Caso sintético que reproduce el patrón de fechas del fallo de producción.
  {
    D=base('semana',1,'2025-10-21');
    D.gastarHasta='2026-06-30';
    const a=inicioPeriodo(D.creado,D.periodo),b=inicioPeriodo(D.gastarHasta,D.periodo);
    const otro=inicioPeriodo(finPeriodo(b,'semana'),'mes'), corrupto=inicioPeriodo(finPeriodo(otro,'mes'),'semana');
    D.repartoAhorro=[tramo(a,corrupto,1234.56,'semana')];
    const antes=inm(D);
    eq(repararRepartosDesbordados(D).length,1,'migración del error histórico');
    eq(D.repartoAhorro,[tramo(a,b,1234.56,'semana')]);
    eq(inm(D),antes,'migración no toca efectivo ni movimientos');
    eq(repararRepartosDesbordados(D).length,0,'migración idempotente');
    const serial=clone(D);eq(repararRepartosDesbordados(serial).length,0);
    const s=clone(D); delete s.reparacionRepartoV2;
    s.repartoAhorro=[tramo(a,masDias(a,7),50,'semana'),tramo(masDias(a,14),corrupto,100,'semana')];
    const prev=clone(s.repartoAhorro);eq(repararRepartosDesbordados(s).length,0);eq(s.repartoAhorro,prev);
    cases++;
  }
  // Cuotas exactas: distintos tamaños, divisiones y céntimos sobrantes.
  for(let n=1;n<=120;n++)for(const cent of [0,1,2,7,9,99,100,101,999,10301,1234567]) {
    const parts=Array.from({length:n},(_,i)=>Math.round(parteDe(cent/100,n,i)*100));
    eq(parts.reduce((a,b)=>a+b,0),cent);
    yes(Math.max(...parts)-Math.min(...parts)<=1);
    cases++;
  }
  // Calendarios, fin inclusivo, años bisiestos y días 28–31: continuidad sin huecos.
  for(const dia of [1,2,15,27,28,29,30,31])for(const P of ['semana','mes']){
    fijarDiaMes({diaMes:dia}); let p=inicioPeriodo('2023-12-31',P);
    for(let i=0;i<70;i++){const f=finPeriodo(p,P),sig=siguientePeriodo(p,P); eq(masDias(f,1),sig);eq(inicioPeriodo(f,P),p);yes(sig>p);p=sig;cases++;}
  }
  // Casos de ida y vuelta con cambios de vista, varias fechas de cobro, tramos
  // cortados, objetivos abiertos/cerrados/históricos, fijos, deudas y movimientos.
  let seed=217817;
  const rand = n => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
  for(let i=0;i<240;i++){
    const P=i%2?'mes':'semana',Q=P==='mes'?'semana':'mes',dia=[1,15,27,28,29,30,31][i%7];
    D=base(P,dia,masDias('2026-01-01',rand(200)));fijarDiaMes(D);
    const a=inicioPeriodo(D.creado,P),act=inicioPeriodo(fixHoy,P),b=inicioPeriodo(masDias(fixHoy,30+rand(250)),P);
    D.gastarHasta=masDias(b,rand(P==='mes'?Math.min(10,Math.round((aUTC(finPeriodo(b,P))-aUTC(b))/864e5)+1):7));
    D.repartoAhorro=[tramo(a,b,100+rand(250000)/100,P)];
    if(i%3===0){const split=siguientePeriodo(a,P);D.repartoAhorro[0].ultimo=a;D.repartoAhorro.push(tramo(split,b,80+rand(70000)/100,P));}
    if(i%2===0){D.inicial=500;D.inicialHasta=D.gastarHasta;D.repartoInicial=[tramo(a,b,500,P)];}
    D.ahorro={modo:'hucha',importe:200};
    D.ingresos=[{id:'p',importe:31.17,frec:'semana',dia:7,cuenta:'a'},{id:'q',importe:231.79,frec:'mes',dia,cuenta:'a'}];
    D.fijos=[{id:'f',importe:12.21,frec:'mes',dia:31,cuenta:'a'},{id:'año',importe:101.03,frec:'año',mes:2,dia:29,cuenta:'a'}];
    for(const it of D.ingresos)for(const f of fechasDe(it,D.creado,fixHoy))D.cambios[clave(it,f)]={importe:it.importe};
    D.objetivos=[
      {id:'o1',creado:D.creado,modo:'fecha',hasta:D.gastarHasta,meta:85.02,inicial:5,planes:[{...tramo(a,b,80.02,P),modo:'fecha'}]},
      {id:'o2',creado:D.creado,modo:'semanal',cuota:1.13,meta:null,inicial:0,planes:[{desde:a,modo:'semanal',cuota:0.73},{desde:siguientePeriodo(a,P),modo:'semanal',cuota:1.13}]},
      {id:'o3',creado:D.creado,modo:'semanal',cuota:2,meta:null,inicial:0,planes:[{desde:a,modo:'semanal',cuota:2}],cerrado:siguientePeriodo(a,P),cerradoEn:finPeriodo(a,P),borrado:true}
    ];
    for(let j=0;j<20;j++){
      const fecha=masDias(D.creado,rand(Math.round((aUTC(fixHoy)-aUTC(D.creado))/864e5)+1));
      const tipo=['gasto','ingreso','traspaso','gasto','gasto'][j%5];
      D.movimientos.push({id:'m'+j,tipo,fecha,importe:(rand(3000)+1)/100,cuenta:'a',a:'b',...(j%5===3?{hucha:true}:j%5===4?{repartirHasta:masDias(fecha,21)}:{})});
    }
    const before=motor(D), raw=inm(D), ts=clone(D.repartoAhorro), os=clone(D.objetivos);
    const sum=totalTramos(tramosAhorro(D),P), inis=totalTramos(tramosInicial(D),P);
    yes(convertirCalendario(D,Q,dia,fixHoy));eq(totalTramos(tramosAhorro(D),Q),sum);eq(totalTramos(tramosInicial(D),Q),inis);eq(inm(D),raw);
    const alt=motor(D);yes(Number.isFinite(alt.c.queda));yes(Number.isFinite(alt.c.hucha));
    D=clone(D); // simula cerrar y volver a abrir (persistencia JSON)
    yes(convertirCalendario(D,P,dia,fixHoy));eq(D.repartoAhorro,ts);eq(D.objetivos,os);eq(motor(D),before);eq(inm(D),raw);
    // Volver a cambiar con un gasto apuntado en la otra vista: no se pierde.
    convertirCalendario(D,Q,dia,fixHoy);D.movimientos.push({id:'nuevo',tipo:'gasto',importe:2.31,fecha:fixHoy,cuenta:'a'});
    convertirCalendario(D,P,dia,fixHoy);eq(D.movimientos.at(-1).id,'nuevo');eq(calcular(D,fixHoy).queda,r2(before.c.queda-2.31));eq(D.repartoAhorro,ts);
    cases++;
  }
  // Cambio de día de cobro (mes): ida y vuelta incl. 31 -> 28.
  for(const dia of [1,15,27,28,29,30,31]){
    D=base('mes',dia,'2024-01-25');fijarDiaMes(D);
    const a=inicioPeriodo(D.creado,'mes'),b=inicioPeriodo('2027-01-18','mes');
    D.gastarHasta='2027-01-18';D.repartoAhorro=[tramo(a,b,1001.01,'mes')];
    const before=motor(D), sum=totalTramos(tramosAhorro(D),'mes');
    convertirCalendario(D,'mes',dia===31?1:31,fixHoy);eq(totalTramos(tramosAhorro(D),'mes'),sum);
    convertirCalendario(D,'mes',dia,fixHoy);eq(motor(D),before);cases++;
  }
  // Un objetivo con fecha futura no puede dejar de aportar al cambiar entre tres calendarios.
  D=base('semana',1,'2026-10-19');fijarDiaMes(D);
  D.objetivos=[{id:'finito',creado:D.creado,modo:'fecha',hasta:'2027-06-30',meta:123.45,inicial:0,planes:[{...tramo(inicioPeriodo(D.creado,'semana'),inicioPeriodo('2027-06-30','semana'),123.45,'semana'),modo:'fecha'}]}];
  eq(calcular(D,'2027-07-31').objAcc.finito,123.45);
  convertirCalendario(D,'mes',1,fixHoy);eq(calcular(D,'2027-07-31').objAcc.finito,123.45);
  convertirCalendario(D,'mes',15,fixHoy);eq(calcular(D,'2027-07-31').objAcc.finito,123.45);
  convertirCalendario(D,'semana',15,fixHoy);eq(calcular(D,'2027-07-31').objAcc.finito,123.45);cases++;
  // Un cambio real del plan en la segunda vista no se descarta al volver.
  D=base();fijarDiaMes(D);
  D.gastarHasta='2027-03-15';D.repartoAhorro=[tramo(inicioPeriodo(D.creado,'semana'),inicioPeriodo(D.gastarHasta,'semana'),333.33,'semana')];
  convertirCalendario(D,'mes',1,fixHoy);
  D.gastarHasta='2027-04-30';D.repartoAhorro=[tramo(inicioPeriodo(D.creado,'mes'),inicioPeriodo(D.gastarHasta,'mes'),444.44,'mes')];
  convertirCalendario(D,'semana',1,fixHoy);eq(totalTramos(tramosAhorro(D),'semana'),444.44);eq(D.gastarHasta,'2027-04-30');cases++;
  // Editar el futuro desde la vista mensual no cambia las cuotas semanales ya cerradas.
  D=base('semana',1,'2026-04-06');fijarDiaMes(D);
  D.gastarHasta='2027-05-30';D.repartoAhorro=[tramo(inicioPeriodo(D.creado,'semana'),inicioPeriodo(D.gastarHasta,'semana'),1201.13,'semana')];
  const historia=motor(D).hist.filter(x=>x.fin<'2026-12-01').map(x=>[x.ini,x.deAhorros]);
  convertirCalendario(D,'mes',1,fixHoy);
  D.repartoAhorro=D.repartoAhorro.filter(x=>x.desde<'2027-01-01').concat([tramo('2027-01-01','2027-06-01',444.44,'mes')]);
  D.gastarHasta='2027-06-30';
  convertirCalendario(D,'semana',1,fixHoy);
  eq(motor(D).hist.filter(x=>x.fin<'2026-12-01').map(x=>[x.ini,x.deAhorros]),historia);
  cases++;
  // Rechazar copias dañadas, sin tocar el estado real de la aplicación.
  D=base();yes(validarDatosCopia(D));const sinCambios=JSON.stringify(D);
  for(const mal of [{...D,periodo:'otro'},{...D,creado:'2026-02-31'},{...D,diaMes:0},{...D,movimientos:[{tipo:'gasto',fecha:fixHoy,importe:'Infinity'}]},{...D,repartoAhorro:[{desde:'2026-12-14',ultimo:'2027-01-04',n:0,total:10}]}]){eq(validarDatosCopia(mal),false);eq(JSON.stringify(D),sinCambios);cases++;}
  // Repartos de grandes gastos e ingresos, deuda, saldo de cuenta y transferencias.
  D=base('semana',1,'2026-12-14');D.inicial=1000;fijarDiaMes(D);
  let mov={id:'g',tipo:'gasto',fecha:'2026-12-14',importe:100.01,repartirHasta:'2026-12-28',cuenta:'a'};
  D.movimientos=[mov,{id:'i',tipo:'ingreso',fecha:'2026-12-14',importe:50.02,destino:'repartir',hasta:'2026-12-28',cuenta:'a'}];
  let c=calcular(D,fixHoy);eq(r2(c.aRepartos+c.gastosRepQueda),100.01);eq(r2(c.deRepartos+c.repartosQueda),50.02);
  D.movimientos=[];const saldo=saldoCuenta(D.cuentas[0])+saldoCuenta(D.cuentas[1]);
  D.movimientos.push({id:'t',tipo:'traspaso',importe:17.98,fecha:fixHoy,cuenta:'a',a:'b',ts:3});
  eq(r2(saldoCuenta(D.cuentas[0])+saldoCuenta(D.cuentas[1])),r2(saldo));eq(calcular(D,fixHoy).queda,1000);
  const x={id:'d',tipo:'debo',persona:'Ejemplo',importe:21.5,fecha:fixHoy,cuenta:'a',pagos:[]};D.deudas=[x];
  eq(pagarDeuda(x,0.001,'dinero','a'),false);eq(pagarDeuda(x,22,'dinero','a'),false);eq(x.pagos.length,0);
  eq(pagarDeuda(x,10,'dinero','a'),true);eq(faltaDe(x),11.5);eq(calcular(D,fixHoy).queda,990);
  deshacerPago(x,x.pagos[0]);eq(faltaDe(x),21.5);eq(calcular(D,fixHoy).queda,1000);cases++;
  // Confirmaciones cronológicas el mismo día que la foto del saldo.
  D=base('semana',1,'2026-12-01');D.cuentas[0].saldoFecha=fixHoy;D.cuentas[0].saldoEn=100;
  D.ingresos=[{id:'i',importe:40,frec:'semana',dia:5,cuenta:'a'}];D.fijos=[{id:'f',importe:10,frec:'mes',dia:18,cuenta:'a'}];
  D.cambios={'i|2026-12-18':{importe:40,llego:fixHoy,llegoEn:101},'f|2026-12-18':{importe:10,llego:fixHoy,llegoEn:102}};
  eq(saldoCuenta(D.cuentas[0]),1030);D.cuentas[0].saldoEn=103;eq(saldoCuenta(D.cuentas[0]),1000);cases++;
  // Importes monetarios: no truncar ni aceptar basura ni desbordar.
  for(const [v,n] of [['1.234,56',1234.56],['1234.56',1234.56],['1 234,56',1234.56],['0,01',.01],['-12,50',-12.5],['1.000',1000],['12,',NaN],['12abc',NaN],['1,2,3',NaN],['Infinity',NaN],['1e9',NaN],['0.001',NaN],['999999999999999999999',NaN]]) {eq(num(v),n);cases++;}
  D=base();eq(partesLinea('PRESU|2026-12-18 10:01|1234.56 €|Tienda').importe,1234.56);
  eq(partesLinea('PRESU|2026-12-18 10:01|1.234,56 €|Tienda').importe,1234.56);
  const linea='PRESU|2026-12-18 10:01|12,56 €|Tienda';let pagos=leerPagos(linea);eq(pagos.length,1);D.applePayHasta=pagos[0].momento;D.importados=[pagos[0].id];eq(leerPagos(linea).length,0);cases++;
  // Private optional validation deliberately NEVER prints or commits the backup.
  if(privateCopy){
    D=clone(privateCopy.datos);yes(validarDatosCopia(D));const original=inm(D);const before=calcular(D,fixHoy).queda;
    // Ejecutar la misma ruta de arranque/recuperación que utiliza la PWA.
    const realPintar=pintarApp,realAviso=aviso;
    guardarDatos();pintarApp=()=>{};aviso=()=>{};
    try{pintarInicio();}finally{pintarApp=realPintar;aviso=realAviso;}
    const after=calcular(D,fixHoy).queda;yes(!!D.reparacionRepartoV2);
    yes(vistaInicio().html.includes(eur(after)));eq(inm(D),original);
    eq(leer('presu').repartoAhorro,D.repartoAhorro);
    const saved=clone(D),result=motor(D);
    convertirCalendario(D,'mes',D.diaMes,fixHoy);convertirCalendario(D,'semana',D.diaMes,fixHoy);
    eq(motor(D),result);eq(inm(D),original);
    console.log('Validación privada local: saldo anterior',before,'saldo reparado',after,'movimientos conservados',saved.movimientos.length);
    cases++;
  }
  console.log('FINANZAS: '+cases+' escenarios, '+checks+' aserciones OK.');
}
const privateCopy=process.env.PRESU_PRIVATE_TEST ? JSON.parse(fs.readFileSync(process.env.PRESU_PRIVATE_TEST,'utf8')) : null;
new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout','assert','privateCopy',script+'\nreturn ('+suite.toString()+')(assert,privateCopy);')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{},assert,privateCopy);
