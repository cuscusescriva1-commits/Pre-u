const fs=require('fs'),crypto=require('crypto'),{performance}=require('perf_hooks');
// All fixtures are synthetic. Optional argument: an earlier index.html to compare.
const file=process.argv[2]||require('node:path').resolve(__dirname,'../index.html');
const html=fs.readFileSync(file,'utf8');
const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][1][1].replace(/\npintar\(\);\n/,'\n');
const storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}};
const window={addEventListener(){},matchMedia(){return {matches:false}}};
function run(){
 const h=hoyIso(),results=[];
 const fixture=(num,years,periodo,diaMes)=>{const creado=masDias(h,-Math.round(years*365));
 const d={version:1,creado,nombre:'Alex',periodo,sobrante:'siguiente',diaMes,inicial:5000,ingresos:[],fijos:[],hoyNo:[],ahorro:{modo:'hucha',importe:60,cuenta:'a'},objetivos:[],cuentas:[{id:'a',nombre:'Cuenta de ejemplo',emoji:'💳',saldo:5000,saldoFecha:creado,saldoEn:Date.now()}],catVersion:3,categorias:CATEGORIAS.slice(),cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a',ultimaCopia:h};
 for(let i=0;i<num;i++){let fecha=masDias(creado,Math.floor(((i*97)%Math.round(years*365+1))));if(i%181===0)fecha=masDias(h,(i%45)+1);
 d.movimientos.push({id:'m'+i,tipo:i%17===0?'ingreso':'gasto',importe:((i*37)%9999+1)/100,desc:'Concepto ficticio '+i,cat:CATEGORIAS[i%CATEGORIAS.length],fecha,cuenta:'a',...(i%181===0?{origen:'programado'}:{}),...(i%29===0?{hucha:true}:{})});}
 return d;};
 const median=arr=>arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)];
 for(const scenario of [[40,.15,'semana',1],[1500,2,'semana',27],[6000,5,'semana',31],[6000,5,'mes',31]]){
 D=fixture(...scenario);fijarDiaMes(D);F=formVacio();calAntes=0;calVer=0;calAbiertas.clear();
 const tasks={calculo:()=>{const hist=[];return [calcular(D,h,undefined,hist),hist]},calendario:()=>vistaCalendario().html,calendarioPasado:()=>{calAntes=8;return vistaCalendario().html;}};
 for(const [name,fn] of Object.entries(tasks)){
 const first=fn();const samples=[];for(let i=0;i<5;i++){let t=performance.now();fn();samples.push(performance.now()-t);}
 results.push({scenario:scenario.join('/'),name,ms:+median(samples).toFixed(2),data:JSON.stringify(first)});
 }
 }
 return results;
}
const results=new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout','performance',script+'\nreturn ('+run.toString()+')();')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{},performance);
for(const x of results){x.sha=crypto.createHash('sha256').update(x.data).digest('hex');delete x.data;}
console.log(JSON.stringify(results,null,2));
