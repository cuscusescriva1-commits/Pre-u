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
  check('HTML inicio incluye acceso rápido y desglose',()=>{reset();const html=vistaInicio().html;return barra().includes('id="iApuntar"')&&html.includes('hero-detalle')&&html.includes('iPrevGasto')});
  check('HTML movimientos y controles de filtro',()=>{reset();return vistaMovimientos().html.includes('id="mBuscar"')&&vistaMovimientos().html.includes('id="mTipo"')});
  check('HTML resumen',()=>{reset();return vistaResumen().html.length>0});
  check('HTML calendario',()=>{reset();return vistaCalendario().html.length>0});
  check('HTML ajustes',()=>{reset();return vistaAjustes().html.length>0});
  check('HTML navegación activa',()=>{vista='inicio';return barra().includes('aria-current="page"')});
  check('saldo confirmado y pendiente separados',()=>{reset();D.inicial=0;D.ingresos=[{id:'p',tipo:'otro',nombre:'Ingreso ficticio',emoji:'💶',importe:100,frec:'semana',dia:diaSemana(h),cuenta:'a'}];D.hoyNo=['p'];const c=calcular(D);const html=vistaInicio().html;return c.pendientes.length===1&&c.queda===0&&html.includes('Disponible esta semana')&&html.includes('pendiente de confirmar')});
  check('modo mensual',()=>{reset();D.periodo='mes';return calcular(D).queda===200&&vistaInicio().html.includes('Disponible este mes')});
  check('sin rastreo en rama',()=>CONTADOR==='');
  const muestra = { id:'g1', tipo:'gasto', desc:'Café de mañana', cat:'Comida', importe:2.5, fecha:h, cuenta:'a' };
  const filtro = (q='',tipo='',cuenta='')=>({q,tipo,cuenta});
  check('entrada cerrada inicialmente y acción central accesible',()=>{reset();entradaAbierta=false;const html=vistaInicio().html;return /id="fApuntar"[^>]+hidden/.test(html)&&html.indexOf('id="iApuntar"')<html.indexOf('id="fApuntar"')&&html.indexOf('id="fApuntar"')<html.indexOf('inicio-metricas')});
  check('entrada abierta mantiene borrador',()=>{reset();entradaAbierta=true;F.importe='12,50';F.desc='Comida';const html=vistaInicio().html;return barra().includes('aria-expanded="true"')&&!/id="fApuntar"[^>]+hidden/.test(html)&&html.includes('value="12,50"')&&html.includes('value="Comida"')});
  check('abrir y cerrar sin guardar ni perder borrador',()=>{
    reset();vista='inicio';F.importe='12,50';let foco=0,scroll=0,pressed='';
    const original=document.getElementById, elementos={fApuntar:{hidden:true,querySelector:()=>null,scrollIntoView:()=>scroll++},iApuntar:{setAttribute:(k,v)=>{if(k==='aria-expanded')pressed=v;},focus:()=>foco++},iApuntarTexto:{},aImp:{focus:()=>foco++}};
    document.getElementById=id=>elementos[id]||null;
    const prev=JSON.stringify(D);
    try { mostrarEntrada(true,true);const abierta=!elementos.fApuntar.hidden&&pressed==='true';mostrarEntrada(false);return abierta&&elementos.fApuntar.hidden&&pressed==='false'&&F.importe==='12,50'&&JSON.stringify(D)===prev&&foco===2&&scroll===0; } finally {document.getElementById=original;}
  });
  check('cambiar tipo conserva importe/fecha y reinicia confirmaciones',()=>{
    reset();D.cuentas.push({id:'b',nombre:'Efectivo'});const viejo={...F,importe:'18,20',desc:'Ejemplo',fecha:h,hucha:true,fondosVisto:true};
    const nuevo=cambiarTipoEntrada(viejo,'traspaso');
    return nuevo.tipo==='traspaso'&&nuevo.importe==='18,20'&&nuevo.desc==='Ejemplo'&&nuevo.fecha===h&&nuevo.cuenta==='a'&&nuevo.a==='b'&&!nuevo.hucha&&!nuevo.fondosVisto;
  });
  check('guardar movimiento real con DOM simulado',()=>{
    reset();entradaAbierta=true;F={...F,importe:'12,50',desc:'Café ficticio',cat:'Comida'};
    const pintarAntes=pintarApp,avisoAntes=aviso,scrollAntes=window.scrollTo,confirmarAntes=confirmarMovimiento;
    try{pintarApp=()=>{};aviso=()=>{};confirmarMovimiento=()=>{};window.scrollTo=()=>{};guardarMovimiento();return D.movimientos.length===1&&D.movimientos[0].importe===12.5&&calcular(D).queda===187.5&&!entradaAbierta&&!F.importe&&leer('presu').movimientos.length===1;}
    finally{pintarApp=pintarAntes;aviso=avisoAntes;confirmarMovimiento=confirmarAntes;window.scrollTo=scrollAntes;}
  });
  check('error de importe no crea movimientos ni cierra borrador',()=>{
    reset();entradaAbierta=true;F.importe='0';const original=document.getElementById, error={hidden:true}, input={focus(){},setAttribute(){}};
    document.getElementById=id=>id==='aError'?error:id==='aImp'?input:null;
    try{guardarMovimiento();return D.movimientos.length===0&&entradaAbierta&&!error.hidden&&error.textContent.includes('mayor que cero');}
    finally{document.getElementById=original;}
  });
  check('búsqueda por palabras, mayúsculas y acentos',()=>{reset();return coincideMovimiento(muestra,filtro('CAFE manana'))&&coincideMovimiento(muestra,filtro('comida banco'))&&!coincideMovimiento(muestra,filtro('alquiler'))});
  check('filtros combinados y cuenta de destino',()=>{reset();D.cuentas.push({id:'b',nombre:'Efectivo'});const t={...muestra,tipo:'traspaso',a:'b'};return coincideMovimiento(muestra,filtro('cafe','gasto','a'))&&!coincideMovimiento(muestra,filtro('cafe','ingreso','a'))&&!coincideMovimiento(muestra,filtro('','gasto','b'))&&coincideMovimiento(t,filtro('efectivo','traspaso','b'))&&!coincideMovimiento({...muestra,sinCuenta:true},filtro('','','a'))});
  check('consulta conserva filtros sin tocar datos; cuenta nombre escapada',()=>{reset();D.cuentas.push({id:'b',nombre:'<Efectivo>'});movFiltro={q:'café "especial"',tipo:'gasto',cuenta:'b'};const before=JSON.stringify(D),html=vistaMovimientos().html;return html.includes('id="mCuenta"')&&html.includes('café &quot;especial&quot;')&&html.includes('value="gasto" selected')&&html.includes('value="b" selected')&&html.includes('&lt;Efectivo&gt;')&&JSON.stringify(D)===before});
  check('movimientos recientes abren el detalle existente',()=>{reset();D.movimientos.push(muestra);return vistaInicio().html.includes('data-id="g1"')&&vistaInicio().html.includes('Café de mañana')});
  check('analítica arriba y selección accesible',()=>{reset();D.movimientos.push(muestra);resSel=null;const html=vistaResumen().html;return html.indexOf('id="rCatTarj"')<html.indexOf('Deberías tener')&&html.includes('class="cat-eleccion" aria-pressed="false"')&&html.includes('Mostrar gasto total')&&html.includes(eur(2.5))});
  check('sin fuga de datos al abrir/cerrar visualizaciones',()=>{reset();const antes=JSON.stringify(D);vistaInicio();vistaMovimientos();vistaResumen();vistaCalendario();vistaAjustes();return JSON.stringify(D)===antes});

  check('simulador usa saldo y céntimos sin guardar',()=>{reset();guardarDatos();const a=JSON.stringify(D),x=impactoCompra(200,'12,50',3);return x.queda===187.5&&x.diario===62.5&&JSON.stringify(D)===a&&JSON.stringify(leer('presu'))===a});
  check('simulador déficit, cero y valor inválido',()=>{return impactoCompra(10,'20',3).queda===-10&&impactoCompra(10,'10',1).diario===0&&impactoCompra(10,'0',3)===null&&impactoCompra(10,'',3)===null});
  check('simulador accesible desde inicio',()=>{reset();return vistaInicio().html.includes('id="iSimular"')});
  check('deshacer quita únicamente movimiento intacto y persiste saldo',()=>{reset();D.movimientos.push(muestra);guardarDatos();const estado=JSON.stringify(D);return deshacerMovimientoReciente('g1',estado)&&D.movimientos.length===0&&calcular(D).queda===200&&leer('presu').movimientos.length===0});
  check('deshacer no altera un estado posterior',()=>{reset();D.movimientos.push(muestra);guardarDatos();const estado=JSON.stringify(D);D.movimientos.push({...muestra,id:'g2'});guardarDatos();return !deshacerMovimientoReciente('g1',estado)&&D.movimientos.length===2});
  check('deshacer no pisa cambios de otra pestaña',()=>{reset();D.movimientos.push(muestra);guardarDatos();const estado=JSON.stringify(D);localStorage.setItem('presu',JSON.stringify({...D,nombre:'Otra sesión'}));return !deshacerMovimientoReciente('g1',estado)&&D.movimientos.length===1&&leer('presu').nombre==='Otra sesión'});
  check('índice por periodo conserva las filas y el orden exacto con días de cobro 27/31',()=>{
    for(const P of ['semana','mes'])for(const diaMes of [1,27,31]){
      reset();D.periodo=P;D.diaMes=diaMes;D.creado='2024-01-15';fijarDiaMes(D);
      const primero=inicioPeriodo(D.creado,P), ultimo=finPeriodo(inicioPeriodo('2026-03-02',P),P);
      D.movimientos=Array.from({length:650},(_,i)=>({id:'m'+i,fecha:masDias(D.creado,(i*47)%800),tipo:'gasto',importe:1}));
      D.movimientos.push({id:'raro',fecha:'2024-02-31',tipo:'gasto',importe:2});
      const index=indiceMovimientosPeriodo(D.movimientos,P,primero,ultimo);if(!index)return false;
      for(let p=primero;p<=ultimo;p=siguientePeriodo(p,P)){
        const original=D.movimientos.filter(x=>x.fecha>=p&&x.fecha<=finPeriodo(p,P));
        if(JSON.stringify(original)!==JSON.stringify(index.get(p)||[]))return false;
      }
    }return true;
  });
  check('últimos tres movimientos coinciden con la ordenación original, también en empates',()=>{
    reset();const tipos=['gasto','ingreso','traspaso','apartar'];
    const ms=Array.from({length:340},(_,i)=>({id:'m'+i,fecha:masDias(h,i%5-3),tipo:tipos[i%4],ts:i%7,sinCuenta:i%11===0}));
    const original=ms.filter(m=>m.fecha<=h&&!m.sinCuenta&&['gasto','ingreso','traspaso'].includes(m.tipo)).sort((a,b)=>b.fecha.localeCompare(a.fecha)||(b.ts||0)-(a.ts||0)).slice(0,3);
    return JSON.stringify(ultimosMovimientos(ms,h))===JSON.stringify(original);
  });
  check('filtro vacío evita calcular texto; búsqueda mantiene tildes y términos',()=>{
    reset();let n=0;const texto=()=>{n++;return 'cafe super 12,50 €'};
    return coincideMovimiento({tipo:'gasto'},{q:'   ',tipo:'',cuenta:''},[],texto)&&n===0&&coincideMovimiento({tipo:'gasto'},{q:'Café súper',tipo:'',cuenta:''},terminosBusqueda('Café súper'),texto)&&n===1;
  });
  check('calendario construye solo historial solicitado y reutiliza cifras',()=>{
    reset();D.creado=masDias(h,-400);D.movimientos=Array.from({length:100},(_,i)=>({id:'m'+i,fecha:masDias(h,-i-1),tipo:'gasto',importe:1,desc:'Ejemplo',cat:'Comida',cuenta:'a'}));
    const k=datosCalendario(),actual=inicioPeriodo(h,D.periodo),pasado=k.hist.filter(r=>r.ini<actual),indice=indiceMovimientosDia(D.movimientos);
    const real=loQuePaso;let n=0;loQuePaso=(...a)=>{n++;return real(...a);};
    try{
      calMes=null;calDia=null;calSel=null;vistaCalendario();const cero=n;            // al abrir: ninguna semana pasada
      const r=pasado[pasado.length-1];calSel=r.ini;vistaCalendario();const una=n;calSel=null; // al tocar una: solo esa
      const x=real(r,indice,h);
      return pasado.length>8&&cero===0&&una===1&&x.ini===r.ini&&x.queda===r.queda&&x.filas.length>0&&x.filas.every(z=>z.f>=r.ini&&z.f<=r.fin);
    }finally{loQuePaso=real;}
  });
  return results;
}
const results = new Function('document','window','localStorage','navigator','location','setTimeout','clearTimeout',script+'\nreturn ('+smoke.toString()+')();')(document,window,localStorage,{userAgent:'iPhone',onLine:false},{hostname:'localhost',protocol:'file:'},()=>0,()=>{});
console.table(results);
if(results.some(r=>!r.pass)) process.exitCode=1;
