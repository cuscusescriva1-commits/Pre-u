// Pre$u Motion Mint: protección de datos, arranque y cuestionario, con datos ficticios.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][1][1].replace(/\npintar\(\);\n/,'\n');
const storage=new Map(),escrituras=[];
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>{escrituras.push(k);storage.set(k,String(v));},removeItem:k=>{escrituras.push(k);storage.delete(k);}};
const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}};
const window={addEventListener(){},matchMedia(){return {matches:false}}};
function suite(){
 const h='2026-12-18';hoyIso=()=>h;let checks=0;
 const eq=(x,y,m)=>{checks++;assert.deepStrictEqual(x,y,m)};
 const yes=(x,m)=>{checks++;assert.ok(x,m)};
 const fixture=(periodo='semana',diaMes=1)=>({
   version:1,nombre:'Prueba',creado:h,periodo,diaMes,sobrante:'siguiente',inicial:200,
   ingresos:[],fijos:[],ahorro:null,objetivos:[],cambios:{},movimientos:[{id:'m1',tipo:'gasto',importe:184,fecha:h,cuenta:'a',desc:'Ejemplo',cat:'Comida'}],
   deudas:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:200,saldoFecha:h,saldoEn:1},{id:'b',nombre:'Efectivo',emoji:'💶',saldo:10,saldoFecha:h,saldoEn:1}],
   categorias:CATEGORIAS.slice(),catVersion:CAT_VERSION,ultimaCuenta:'a',ultimaCopia:h,arregloBorrados:true,arregloUsos:true
 });
 const montarOriginal=pintarApp;let detalles;
 pintarApp=()=>{detalles=conCacheVista(()=>vistaInicio().html);};
 // Simular el arranque de una PWA ya configurada con exactamente 16 €.
 D=fixture();fijarDiaMes(D);eq(calcular(D).queda,16);
 const guardado=JSON.stringify(D);storage.set('presu',guardado);
 const draft=JSON.stringify({paso:3,nombre:'Prueba',periodo:'semana'});
 storage.set('presu_borrador',draft);const antesEscrituras=escrituras.length;
 pintarInicio();eq(calcular(D).queda,16,'saldo en arranque');
 eq(localStorage.getItem('presu'),guardado,'JSON completo intacto');eq(localStorage.getItem('presu_borrador'),draft);
 eq(escrituras.length,antesEscrituras,'sin escrituras por el rediseño al arrancar');
 yes(detalles.includes(eur(16)));yes(detalles.includes('mint-dial-fill'));yes(detalles.includes('Ver desglose del presupuesto'));
 // Presupuesto semanal y mensual, fechas de cobro 1–31, todos los saldos y ajustes intactos.
 for(const P of ['semana','mes'])for(const d of [1,15,27,28,29,30,31]){
   D=fixture(P,d);fijarDiaMes(D);F=formVacio();const original=JSON.stringify(D),saldo=calcular(D).queda;
   storage.set('presu',original);const n=escrituras.length;
   for(let i=0;i<5;i++){
     for(const fn of [vistaInicio,vistaMovimientos,vistaCalendario,vistaResumen,vistaAjustes])yes(conCacheVista(fn).html.length>0);
     eq(calcular(D).queda,saldo);eq(JSON.stringify(D),original);eq(localStorage.getItem('presu'),original);
   }
   eq(escrituras.length,n,'render y navegación no escriben datos');
 }
 // Control de indicador: nunca modifica los valores del motor.
 eq(mintPorcentaje(16,200),8);eq(mintPorcentaje(-10,200),0);eq(mintPorcentaje(200,0),0);eq(mintPorcentaje(300,200),100);
 yes(mintIndicador(-5,200).includes('Presupuesto superado'));yes(mintIndicador(16,200).includes('aria-valuenow="8"'));
 // Todos los pasos originales del cuestionario siguen generando su HTML.
 storage.delete('presu');B=VACIO();
 const pasosBase=pasos();yes(pasosBase.length>5);yes(PANTALLAS.bienvenida().html.includes('Esto es Pre$u'));
 eq(pasos(),pasosBase);eq(localStorage.getItem('presu_borrador'),draft);
 pintarApp=montarOriginal;
 console.log('MOTION MINT: '+checks+' aserciones OK; saldo inicial de 16 €, datos íntegros, vistas y cuestionario.');
}
new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout','assert','storage','escrituras',script+'\n('+suite.toString()+')();')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{},assert,storage,escrituras);
