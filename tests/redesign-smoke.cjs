// Pre$u: pruebas sin dependencias, sin navegador, sin datos personales.
// node tests/redesign-smoke.cjs
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const scripts = [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
for (const script of scripts) new Function(script);
new Function(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'));
const script = scripts[1].replace(/\npintar\(\);\n/,'\n');
const storage = new Map();
const localStorage = {getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const document = {addEventListener(){},querySelector(){return null},querySelectorAll(){return []},getElementById(){return null}};
const window = {addEventListener(){},matchMedia(){return {matches:false}}};
function smoke(){
  const results=[]; const check=(name,fn)=>{try { if(!fn())throw Error('assertion failed');results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)})}};
  const h=hoyIso(); const base={version:1,creado:h,nombre:'Alex',periodo:'semana',sobrante:'siguiente',diaMes:1,inicial:200,ingresos:[],fijos:[],hoyNo:[],ahorro:null,objetivos:[],cuentas:[{id:'a',nombre:'Banco',emoji:'💳',saldo:200,saldoFecha:h,saldoEn:Date.now()}],categorias:CATEGORIAS.slice(),catVersion:CAT_VERSION,cambios:{},movimientos:[],deudas:[],ultimaCuenta:'a'};
  const reset=()=>{D=JSON.parse(JSON.stringify(base));F=formVacio();};
  check('decimal español',()=>num('1.234,56')===1234.56&&num('12,50')===12.5);
  check('reparto exacto en céntimos',()=>r2([0,1,2].reduce((s,i)=>s+parteDe(100,3,i),0))===100);
  check('presupuesto inicial 200',()=>{reset();return calcular(D).queda===200});
  check('gasto 75,50 deja 124,50',()=>{reset();D.movimientos.push({id:'m',tipo:'gasto',importe:75.5,fecha:h,cuenta:'a',desc:'Compra',cat:'Súper'});return calcular(D).queda===124.5});
  check('ingreso extra',()=>{reset();D.movimientos.push({id:'m',tipo:'ingreso',importe:25,fecha:h,cuenta:'a'});return calcular(D).queda===225});
  check('gasto superior al presupuesto',()=>{reset();D.movimientos.push({id:'m',tipo:'gasto',importe:210,fecha:h,cuenta:'a'});return calcular(D).queda===-10});
  check('traspaso no cambia presupuesto',()=>{reset();D.cuentas.push({id:'b',nombre:'Efectivo'});D.movimientos.push({id:'m',tipo:'traspaso',importe:20,fecha:h,cuenta:'a',a:'b'});return calcular(D).queda===200});
  check('hucha separada',()=>{reset();D.ahorro={modo:'hucha',importe:50,cuenta:'a'};D.movimientos.push({id:'m',tipo:'gasto',importe:12.5,fecha:h,cuenta:'a',hucha:true});const c=calcular(D);return c.queda===200&&c.hucha===37.5});
  check('deuda parcial y deshacer',()=>{reset();const x={id:'d',tipo:'medeben',persona:'Alex',importe:21.5,fecha:h,cuenta:'a',pagos:[]};pagarDeuda(x,10,'dinero','a');const ok=faltaDe(x)===11.5;deshacerPago(x,x.pagos[0]);return ok&&faltaDe(x)===21.5});
  check('persistencia JSON',()=>{reset();guardarDatos();return JSON.stringify(leer('presu'))===JSON.stringify(D)});
  check('HTML inicio incluye acceso rápido y desglose',()=>{reset();const html=vistaInicio().html;return html.includes('id="iApuntar"')&&html.includes('hero-detalle')&&html.includes('iPrevGasto')});
  check('HTML movimientos y controles de filtro',()=>{reset();return vistaMovimientos().html.includes('id="mBuscar"')&&vistaMovimientos().html.includes('id="mTipo"')});
  check('HTML resumen',()=>{reset();return vistaResumen().html.length>0});
  check('HTML calendario',()=>{reset();return vistaCalendario().html.length>0});
  check('HTML ajustes',()=>{reset();return vistaAjustes().html.length>0});
  check('HTML navegación activa',()=>{vista='inicio';return barra().includes('aria-current="page"')});
  check('saldo confirmado y pendiente separados',()=>{reset();D.inicial=0;D.ingresos=[{id:'p',tipo:'otro',nombre:'Ingreso ficticio',emoji:'💶',importe:100,frec:'semana',dia:diaSemana(h),cuenta:'a'}];D.hoyNo=['p'];const c=calcular(D);const html=vistaInicio().html;return c.pendientes.length===1&&c.queda===0&&html.includes('Disponible esta semana')&&html.includes('pendiente de confirmar')});
  check('modo mensual',()=>{reset();D.periodo='mes';return calcular(D).queda===200&&vistaInicio().html.includes('Disponible este mes')});
  check('sin rastreo en rama',()=>CONTADOR==='');
  return results;
}
const results = new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout',script+'\nreturn ('+smoke.toString()+')();')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{});
console.table(results);
if(results.some(r=>!r.pass)) process.exitCode=1;
