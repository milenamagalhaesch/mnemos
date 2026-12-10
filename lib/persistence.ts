import { createServerSupabase } from './supabase/server';
import { ApiError, SetupError } from './errors';
import { DEFAULT_CONFIG, emptyData, seedTopics, ALG_VERSION, uid } from './model';
import type { Data, TableName, Row, Config } from './model';
export type Change = {op:'upsert';table:TableName;row:Record<string,unknown>} | {op:'delete';table:TableName;where:Record<string,string>};
export function databaseError(error: {code?:string;message?:string}|null): never {
  const code=error?.code||'',message=error?.message||'';
  if(message.includes('MNEMOS_CONFLICT'))throw new ApiError(409,'Seus dados mudaram em outra aba. Atualize a página antes de salvar.');
  if(['PGRST202','PGRST205','42P01','42883'].includes(code))throw new SetupError('O banco ainda não foi preparado. Execute supabase/migrations/001_mnemos.sql no SQL Editor do Supabase.','database');
  if(code==='23503')throw new ApiError(400,'O registro tem um vínculo inválido. Atualize os dados e tente novamente.');
  if(['23505','23514','23502','22023'].includes(code)||message.includes('MNEMOS_INVALID'))throw new ApiError(400,'Os dados enviados são inválidos ou duplicados. Nenhuma alteração foi aplicada.');
  if(code==='42501')throw new ApiError(403,'Esta conta não tem acesso a estes registros. Confira a configuração do banco.');
  console.error('MNEMOS database request failed', {code});
  throw new ApiError(503,'Não foi possível acessar o banco agora. Os dados anteriores foram preservados.');
}
export function put(table:TableName,userId:string,row:Row):Change {
  const record:Record<string,unknown>={id:row.id,user_id:userId,data:JSON.stringify({createdAt:new Date().toISOString(),...row})};
  if(['sessions','questions','reviews','errors','cards','loci','incidence','attachments','events'].includes(table))record.topic_id=row.topicId||null;
  if(table==='sessions')Object.assign(record,{date:row.date,total:row.total,correct:row.correct,exam_id:row.examId||null,event_id:row.eventId||null});
  if(table==='attempts')Object.assign(record,{session_id:row.sessionId,question_id:row.questionId});
  if(table==='card_history')record.card_id=row.cardId;
  if(table==='loci')record.palace_id=row.palaceId;
  return {op:'upsert',table,row:record};
}
export const removeWhere=(table:TableName,_userId:string,where:Record<string,string>):Change=>({op:'delete',table,where});
export const remove=(table:TableName,userId:string,id:string)=>removeWhere(table,userId,{id});
export async function readData(user:{id:string;email:string}):Promise<Data> {
  const client=await createServerSupabase();
  const result=await client.rpc('mnemos_read',{p_initial_config:DEFAULT_CONFIG,p_seed_topics:seedTopics()});
  if(result.error)databaseError(result.error);
  const d=Object.assign(emptyData(),result.data) as Data;
  d.config={...DEFAULT_CONFIG,...d.config};d.user={name:d.config.name,email:user.email};return d;
}
export async function commit(_userId:string,revision:string,config:Config,changes:Change[],action:string,detail:unknown) {
  const client=await createServerSupabase(),next=new Date().toISOString()+'-'+uid().slice(0,8);
  const result=await client.rpc('mnemos_apply',{p_revision:revision,p_next_revision:next,p_config:config,p_changes:changes,p_action:action,p_detail:detail,p_algorithm:ALG_VERSION});
  if(result.error)databaseError(result.error);return next;
}
