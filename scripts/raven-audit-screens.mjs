import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { readFile,writeFile } from 'node:fs/promises';
import {resolve} from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const dir = resolve(process.env.PRESU_AUDIT_DIR||root+'audit-results');
const transport = new StdioClientTransport({command:process.execPath,args:[root+'node_modules/raven-mcp/dist/index.js'],cwd:root,stderr:'inherit'});
const client=new Client({name:'presu-local-screen-audit',version:'1.0.0'});
try{
 await client.connect(transport);
 const pattern=await client.callTool({name:'get_pattern',arguments:{type:'navigation',platform:'mobile',goal:'usability'}});
 const screens=['light-01-inicio','light-02-apuntar','light-05-movimientos','light-08-calendario','light-09-resumen','light-10-ajustes','dark-01-inicio','dark-09-resumen'];
 const results=[];
 for(const name of screens){
   const html=await readFile(resolve(dir,name+'.html'),'utf8');
   const r=await client.callTool({name:'audit_page',arguments:{html,viewport:{w:390,h:844},compact:true}});
   if(r.isError)throw new Error(JSON.stringify(r.content));
   const x=JSON.parse(r.content.find(x=>x.type==='text').text);
   results.push({name,score:x.score,grade:x.grade,errors:x.errors,warnings:x.warnings,fix_priority:x.fix_priority});
   console.log(name,x.grade,x.score,'errors',x.errors?.length,'warnings',x.warnings?.length);
 }
 await writeFile(resolve(dir,'raven.json'),JSON.stringify({pattern:pattern.content,results},null,2));
}finally{await client.close();}
