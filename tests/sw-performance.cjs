// Service worker: deterministic local tests, no network and no real user data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../sw.js'),'utf8');
const scope='https://example.test/Pre-u/',shell=scope+'index.html';
function harness({badHtml=false}={}){
 const listeners={},stores=new Map(),precache=[];let calls=0,skip=0,claim=0,offline=false;
 const response=(html=true)=>{const r=new Response(html?'<!doctype html><title>Pre$u</title>':'asset',{headers:{'Content-Type':html?'text/html':'text/plain'}});Object.defineProperty(r,'type',{value:'basic'});return r;};
 const cacheOf=name=>{if(!stores.has(name))stores.set(name,new Map());const data=stores.get(name);
  return {match:async req=>data.get(typeof req==='string'?req:req.url),put:async(req,res)=>data.set(typeof req==='string'?req:req.url,res),
   addAll:async requests=>{for(const req of requests){precache.push({url:req.url,cache:req.cache});data.set(req.url,response(req.url===shell&&!badHtml));}}};};
 const self={registration:{scope},addEventListener:(n,cb)=>listeners[n]=cb,skipWaiting:async()=>{skip++;},clients:{claim:async()=>{claim++;}}};
 const caches={open:async n=>cacheOf(n),keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n)};
 vm.runInNewContext(source,{URL,Request,Response,self,caches,fetch:async req=>{calls++;if(offline)throw Error('offline');return response(req.url.endsWith('index.html'));},Error,Set,Promise});
 async function event(type,request){let task,result;listeners[type]({request,waitUntil:p=>task=p,respondWith:p=>result=p});if(task)await task;return result===undefined?undefined:await result;}
 return {event,stores,precache,cacheOf,offline:()=>offline=true,calls:()=>calls,skipped:()=>skip,claimed:()=>claim};
}
(async()=>{
 const h=harness();h.cacheOf('presu:'+scope+':old');h.cacheOf('otra-app');
 await h.event('install');assert.equal(h.skipped(),1);assert.equal(h.precache.filter(x=>x.url===shell).length,1);assert(!h.precache.some(x=>x.url===scope));assert(h.precache.every(x=>x.cache==='reload'));
 await h.event('activate');assert.equal(h.claimed(),1);assert(h.stores.has('otra-app'));assert(!h.stores.has('presu:'+scope+':old'));
 const nav=url=>({url,method:'GET',mode:'navigate'});
 const a=await h.event('fetch',nav(scope));assert.equal(a.status,200);assert.equal(h.calls(),0);
 h.offline();
 assert.equal((await h.event('fetch',nav(scope+'?prueba=1'))).status,200);assert.equal((await h.event('fetch',nav(shell))).status,200);assert.equal(h.calls(),0);
 assert.equal((await h.event('fetch',{url:scope+'assets/vendor/motion-mini.js',method:'GET',mode:'cors'})).status,200);
 assert.equal(await h.event('fetch',nav(scope+'docs/informe.md')),undefined);
 assert.equal(await h.event('fetch',nav('https://otro.test/')),undefined);
 assert.equal(await h.event('fetch',{url:scope,method:'POST',mode:'navigate'}),undefined);
 for(const [key,data] of h.stores)if(key.startsWith('presu:'+scope+':'))data.delete(shell);
 assert.equal((await h.event('fetch',nav(scope))).status,503);
 const invalid=harness({badHtml:true});await assert.rejects(invalid.event('install'));assert.equal(invalid.skipped(),0);
 console.log('SW: precarga única y fresca, caché inmediata, offline, aislamiento, recuperación y rechazo de HTML inválido: OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
