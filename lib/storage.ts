import { createServerSupabase } from './supabase/server';
import { FILES_BUCKET, BACKUPS_BUCKET } from './supabase/config';
import { ApiError, SetupError } from './errors';
import { uid, today } from './model';
export function storageError(error:any):never {
  const code=String(error?.statusCode||error?.status||'');
  if(code==='404'||String(error?.message||'').includes('Bucket not found'))throw new SetupError('Prepare os buckets privados executando o arquivo SQL de configuração do Supabase.','storage');
  throw new ApiError(503,'Não foi possível acessar o armazenamento. Tente novamente.');
}
export function bucket(name=FILES_BUCKET) {
  return {
    async put(key:string,value:ArrayBuffer|Uint8Array,options?:{httpMetadata?:{contentType:string}}) {
      const client=await createServerSupabase();
      const {error}=await client.storage.from(name).upload(key,value,{contentType:options?.httpMetadata?.contentType||'application/octet-stream',upsert:false});
      if(error)storageError(error);
    },
    async get(key:string) {
      const client=await createServerSupabase(),{data,error}=await client.storage.from(name).download(key);
      if(error){if(String((error as any).statusCode)==='404'||String(error.message).includes('not found'))return null;storageError(error);}
      return data?{arrayBuffer:()=>data.arrayBuffer(),body:data.stream()}:null;
    },
    async delete(key:string) { const client=await createServerSupabase();const {error}=await client.storage.from(name).remove([key]);if(error)storageError(error); },
  };
}
export async function storePrivateJSON(userId:string,kind:string,value:unknown,filename:string) {
  const client=await createServerSupabase(),key=`${userId}/${kind}/${uid()}.json`,bytes=Buffer.from(JSON.stringify(value));
  if(bytes.length>40*1024*1024)throw new ApiError(413,'O arquivo excede 40 MB. Exporte os materiais individualmente.');
  const {error}=await client.storage.from(BACKUPS_BUCKET).upload(key,bytes,{contentType:'application/json',upsert:false});if(error)storageError(error);
  const signed=await client.storage.from(BACKUPS_BUCKET).createSignedUrl(key,120,{download:filename});if(signed.error)storageError(signed.error);
  // Limita o acúmulo de cópias temporárias. Nunca toca nos materiais de estudo.
  try {
    const prefix=`${userId}/${kind}`,listing=await client.storage.from(BACKUPS_BUCKET).list(prefix,{limit:100,sortBy:{column:'created_at',order:'asc'}});
    const expired=(listing.data||[]).filter(f=>f.created_at&&Date.parse(f.created_at)<Date.now()-24*60*60*1000).map(f=>`${prefix}/${f.name}`);
    if(expired.length)await client.storage.from(BACKUPS_BUCKET).remove(expired);
  } catch { console.error('MNEMOS temporary export cleanup failed'); }
  return {downloadUrl:signed.data!.signedUrl,filename};
}
export async function stateResponse(userId:string,data:unknown) {
  const text=JSON.stringify(data),headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
  if(Buffer.byteLength(text)<=3*1024*1024)return new Response(text,{headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
  const signed=await storePrivateJSON(userId,'state',data,`MNEMOS_dados_${today()}.json`);
  return new Response(null,{status:303,headers:{...headers,Location:signed.downloadUrl}});
}
