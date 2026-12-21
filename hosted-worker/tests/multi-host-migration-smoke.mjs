import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');
for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')&&!f.startsWith('0005')).sort())db.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
db.exec("INSERT INTO dnd_accounts VALUES('a','host','Host','salt','hash',100000,1),('b','guest','Guest','salt2','hash2',100000,2);INSERT INTO dnd_campaigns VALUES('c','ABCDEFGH','Test realm','a',1);INSERT INTO dnd_memberships VALUES('a','c',1),('b','c',2);INSERT INTO dnd_realm_memberships VALUES('a','c',1),('b','c',2);INSERT INTO dnd_campaign_state VALUES('c',7,'{\"characters\":{\"a\":{\"xp\":300,\"gold\":25}}}');INSERT INTO dnd_account_sessions VALUES('token','a',99999999,1);INSERT INTO dnd_session_realms VALUES('token','c');INSERT INTO dnd_development_requests(id,campaign_id,submitted_by,title,message,created_at) VALUES('r','c','a','title','message',1);INSERT INTO dnd_development_request_text VALUES('r',1,'test');INSERT INTO dnd_development_request_pdf_parts VALUES('r',1,'YWJj');");
const tables=['dnd_campaigns','dnd_memberships','dnd_campaign_state','dnd_development_requests','dnd_development_request_text','dnd_development_request_pdf_parts','dnd_realm_memberships','dnd_session_realms'];
const before=Object.fromEntries(tables.map(t=>[t,db.prepare('SELECT * FROM '+t).all()]));
db.exec('BEGIN');db.exec(readFileSync(new URL('../drizzle/0005_multi_host_realms.sql',import.meta.url),'utf8'));db.exec('COMMIT');
for(const t of tables){assert.deepEqual(db.prepare('SELECT * FROM '+t).all(),before[t]);assert.deepEqual(db.prepare('SELECT * FROM '+t+'_pre_multihost').all(),before[t])}
assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
db.exec("INSERT INTO dnd_campaigns VALUES('c2','BCDEFGHJ','Second realm','a',2);INSERT INTO dnd_realm_memberships VALUES('a','c2',2);INSERT INTO dnd_campaign_state VALUES('c2',0,'{}');");
assert.equal(db.prepare('SELECT count(*) AS n FROM dnd_campaigns WHERE host_account_id=?').get('a').n,2);
assert.throws(()=>db.exec("INSERT INTO dnd_realm_memberships VALUES('b','missing',3)"));
assert.equal(db.prepare('SELECT payload FROM dnd_campaign_state WHERE campaign_id=?').get('c').payload,before.dnd_campaign_state[0].payload);
assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
console.log('PASS: old populated database migration preserves every record and foreign key, same host creates multiple realms, original payload and requests intact.');
