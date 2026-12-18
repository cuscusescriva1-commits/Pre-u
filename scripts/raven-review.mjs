import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
const root = fileURLToPath(new URL('../', import.meta.url));
const transport = new StdioClientTransport({
  command: process.execPath, args: [root + 'node_modules/raven-mcp/dist/index.js'],
  cwd: root, stderr: 'inherit'
});
const client = new Client({name:'presu-local-review',version:'1.0.0'});
try {
  await client.connect(transport);
  // Only public app source or fictional UI, never real financial data.
  const calls = [
    ['get_principles',{context:'mobile budget PWA accessibility forms feedback reversible actions',category:'mobile-ux',format:'checklist'}],
    ['get_pattern',{type:'modals-dialogs',platform:'mobile',goal:'usability'}],
    ['get_checklist',{type:'forms',platform:'mobile'}],
    ['audit_page',{html:await readFile(process.argv[2]||root+'index.html','utf8'),viewport:{w:390,h:844},compact:true}]
  ];
  for (const [name,args] of calls) {
    const result = await client.callTool({name,arguments:args});
    if (result.isError) throw new Error(JSON.stringify(result.content));
    console.log(JSON.stringify({name,result:result.content},null,2));
  }
} finally { await client.close(); }
