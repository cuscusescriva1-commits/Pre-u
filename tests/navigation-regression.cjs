// Regression tests for the optimized navigation render cache and calendar arithmetic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const script=[...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][1][1].replace(/\npintar\(\);\n/,'\n');
const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}};
const window={addEventListener(){},matchMedia(){return {matches:false}}};
function suite(){
 let checks=0,seed=12817;
 const eq=(a,b,m)=>{checks++;assert.deepStrictEqual(a,b,m);};
 const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
 const slow=(a,b,P)=>{let n=0;for(let p=a;p<=b;p=siguientePeriodo(p,P))n++;return n;};
 // All possible payday-of-month settings, leap years, arbitrary offsets, unequal endpoints, reverse ranges.
 for(let day=1;day<=31;day++){
  fijarDiaMes({diaMes:day});
  for(const P of ['semana','mes'])for(let i=0;i<160;i++){
   const a=masDias('2020-01-01',rand(3000)),b=masDias(a,rand(1600)-50);
   eq(contarPeriodos(a,b,P),slow(a,b,P),[a,b,P,day].join(' '));
   const aa=inicioPeriodo(a,P),bb=inicioPeriodo(b,P);
   eq(contarPeriodos(aa,bb,P),slow(aa,bb,P));
  }
 }
 let today='2026-12-18';hoyIso=()=>today;
 const base={version:1,creado:'2026-11-01',nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:500,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:500,saldoFecha:today,saldoEn:1}],catVersion:3,categorias:['Comida','Otros'],cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a',ultimaCopia:today};
 D=JSON.parse(JSON.stringify(base));F=formVacio();guardarDatos();
 const real=calcular;let calls=0;calcular=(...args)=>{calls++;return real(...args);};
 const render=fn=>conCacheVista(fn);
 const both=()=>{const hist=[];const c=calcularVista(D,today,undefined,hist);return {c,hist};};
 const expected=()=>{const hist=[];const c=real(D,today,undefined,hist);return {c,hist};};
 eq(render(both),expected());eq(calls,1);
 eq(render(both),expected());eq(calls,1);
 // Default and explicit equivalent period reuse exactly one calculation.
 render(()=>calcularVista(D,today,inicioPeriodo(today,D.periodo)));eq(calls,1);
 const preserved=JSON.stringify(D);
 for(const fn of [vistaInicio,vistaMovimientos,vistaCalendario,vistaResumen,vistaAjustes]){
   const uncached=fn().html;eq(render(fn).html,uncached);eq(render(fn).html,uncached);
 }
 eq(JSON.stringify(D),preserved,'only read during rendering');
 // Mutations without save must still invalidate the cache; persisted mutations too.
 D.movimientos.push({id:'m1',tipo:'gasto',importe:17,fecha:today,cuenta:'a',cat:'Comida',desc:'Ejemplo'});
 eq(render(both),expected());eq(render(both).c.queda,483);
 guardarDatos();eq(cacheVista,null);eq(render(both),expected());
 D.movimientos[0].importe=19;eq(render(both).c.queda,481);
 D.movimientos.pop();eq(render(both).c.queda,500);
 D.cambios['x|'+today]={importe:5};eq(render(both),expected());
 today=masDias(today,1);eq(render(both),expected());
 // Restore a distinct copy with different finance and calendar.
 D={...JSON.parse(JSON.stringify(base)),periodo:'mes',diaMes:27,inicial:240};F=formVacio();
 eq(render(both),expected());eq(render(both).c.queda,240);
 const old=calls;calcularVista(D);calcularVista(D);eq(calls,old+2,'outside render always fresh');
 render(()=>{for(let p=inicioPeriodo(today,D.periodo),i=0;i<20;i++,p=siguientePeriodo(p,D.periodo))calcularVista(D,today,p);});
 eq(cacheVista.valores.size<=8,true);
 console.log('NAVEGACIÓN: '+checks+' aserciones OK (periodos, historiales, saldo, fecha, restauración, HTML y límite de caché).');
}
new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout','assert',script+'\n('+suite.toString()+')();')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{},assert);
