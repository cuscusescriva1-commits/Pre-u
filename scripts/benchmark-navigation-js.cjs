// Render generation only, not paint/INP. Compare exact HTML before and after.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
const files=process.argv.slice(2).map(p=>path.resolve(p));if(!files.length)files.push(path.resolve(__dirname,'../index.html'));
const date=(offset)=>{const d=new Date(2026,11,18,12);d.setDate(d.getDate()+offset);return d.toLocaleDateString('sv-SE');};
function fixture(n,years,rich){
 const h=date(0),creado=date(-365*years),fin=date(180);
 const d={version:1,creado,nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:27,inicial:450,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:450,saldoFecha:h,saldoEn:1}],catVersion:3,categorias:['Comida','Súper','Transporte','Otros'],cambios:{},movimientos:Array.from({length:n},(_,i)=>({id:'m'+i,tipo:'gasto',importe:1+(i%45)/100,fecha:date(-(i%(years*365))),cuenta:'a',desc:'Ejemplo '+i,cat:'Comida',ts:i})),deudas:[],ultimaCuenta:'a',ultimaCopia:h};
 if(rich){
  d.ingresos=[{id:'i',nombre:'Ingreso ejemplo',emoji:'💶',importe:1300,frec:'mes',dia:27,cuenta:'a'}];
  d.fijos=Array.from({length:8},(_,i)=>({id:'f'+i,nombre:'Fijo '+i,emoji:'💶',importe:50+i,frec:i<4?'mes':'año',dia:i+1,mes:i+1,cuenta:'a'}));
  d.objetivos=Array.from({length:4},(_,i)=>({id:'o'+i,nombre:'Meta '+i,emoji:'🎯',meta:5000,modo:'fecha',hasta:fin,creado,inicial:0,planes:[{desde:creado,modo:'fecha',ultimo:fin,n:Math.ceil((years*365+180)/7),total:5000}]}));
  d.ahorro={modo:'gastar',importe:5000,hasta:fin};
  d.movimientos.forEach((m,i)=>{if(i%91===0)m.repartirHasta=date(Math.min(180,(i%35)+15));});
 }
 return d;
}

function run(fixtures) {
 hoyIso=()=> '2026-12-18';
 const renderers={inicio:vistaInicio,movimientos:vistaMovimientos,calendario:vistaCalendario,resumen:vistaResumen,ajustes:vistaAjustes};
 return fixtures.map(({name,d})=>{
  D=d;fijarDiaMes(D);F=formVacio();entradaAbierta=false;movIni=null;calVer=0;calAntes=0;calAbiertas.clear();resCat={modo:'periodo',off:0};resSel=null;
  const snapshot=JSON.stringify(D),out={name,rounds:[]};
  for(let i=0;i<5;i++){
   const values={};
   for(const [name,fn] of Object.entries(renderers)){
    vista=name; const t=performance.now();
    const html=(typeof conCacheVista==='function'?conCacheVista(fn):fn()).html;
    values[name]={ms:+(performance.now()-t).toFixed(2),html};
   }
   out.rounds.push(values);
  }
  if(JSON.stringify(D)!==snapshot)throw Error('Datos modificados al navegar');
  return out;
 });
}
const scenarios=[[40,1,false,'semana'],[300,1,true,'semana'],[1500,3,true,'semana'],[1500,3,true,'mes']];
for(const file of files){
 const src=fs.readFileSync(file,'utf8'),script=[...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)][1][1].replace(/\npintar\(\);\n/,'\n');
 const document={addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}},window={addEventListener(){},matchMedia(){return {matches:false}}},localStorage={getItem(){return null},setItem(){},removeItem(){}};
 const fixtures=scenarios.map(([n,y,r,p])=>{const d=fixture(n,y,r);d.periodo=p;return {name:n+'-'+y+'-'+r+'-'+p,d};});
 const result=new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout','performance','fixtures',script+'\nreturn ('+run.toString()+')(fixtures);')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{},performance,fixtures);
 for(const x of result){
  for(const [name,v] of Object.entries(x.rounds[0])){
    const warm=x.rounds.slice(1).map(r=>r[name].ms).sort((a,b)=>a-b);
    console.log(JSON.stringify({file:path.basename(file),scenario:x.name,view:name,first:v.ms,warm:+((warm[1]+warm[2])/2).toFixed(2),hash:crypto.createHash('sha256').update(v.html).digest('hex'),stable:x.rounds.every(r=>r[name].html===v.html)}));
  }
 }
}
