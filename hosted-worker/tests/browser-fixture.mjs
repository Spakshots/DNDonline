import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_hosted_dnd.sql','0001_accounts_campaigns.sql','0002_dm_development_requests.sql','0003_dm_request_text.sql','0004_saved_realms.sql'])db.exec(await readFile(new URL('../drizzle/'+f,import.meta.url),'utf8'));
class Stmt{constructor(sql,params=[]){this.sql=sql;this.params=params}bind(...a){return new Stmt(this.sql,a)}async first(){return db.prepare(this.sql).get(...this.params)||null}async all(){return{results:db.prepare(this.sql).all(...this.params)}}async run(){return{meta:{changes:Number(db.prepare(this.sql).run(...this.params).changes)}}}}
const env={DND_INVITE_PASSWORD:'local-preview-invite',DND_AUTH_PEPPER:'local-fixture-only-high-entropy-test-pepper',DB:{prepare:s=>new Stmt(s),async batch(stmts){db.exec('BEGIN');try{const results=stmts.map(t=>({meta:{changes:Number(db.prepare(t.sql).run(...t.params).changes)}}));db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}}};
const port=Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||4173;
createServer(async(req,res)=>{try{const headers={...req.headers},chunks=[];for await(const c of req)chunks.push(c);const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})}),env);res.statusCode=r.status;for(const [k,v] of r.headers)res.setHeader(k,v);res.end(Buffer.from(await r.arrayBuffer()))}catch(e){res.statusCode=500;res.end('Fixture error');console.error(e.message)}}).listen(port,'0.0.0.0',()=>console.log('Fixture listening '+port));
