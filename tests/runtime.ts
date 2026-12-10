import {Miniflare} from 'miniflare';
import {build} from 'esbuild';
import {readFileSync,mkdirSync} from 'node:fs';
export async function runtime(){
 mkdirSync('.sites-runtime/integration',{recursive:true});
 await build({entryPoints:['tests/worker.ts'],outfile:'.sites-runtime/integration/worker.mjs',bundle:true,format:'esm',platform:'neutral',external:['cloudflare:workers'],target:'es2022'});
 const mf=new Miniflare({modules:true,scriptPath:'.sites-runtime/integration/worker.mjs',compatibilityDate:'2026-05-15',d1Databases:['DB'],r2Buckets:['BUCKET'],d1Persist:'.sites-runtime/integration/d1',r2Persist:'.sites-runtime/integration/r2'});
 const database=await mf.getD1Database('DB');
 const has=await database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").first();
 if(!has)for(const statement of readFileSync('drizzle/0000_worthless_zodiak.sql','utf8').split('--> statement-breakpoint'))if(statement.trim())await database.prepare(statement.trim()).run();
 return mf;
}
