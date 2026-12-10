import { identity, originCheck, json, failure, readData, mutate } from '../../../lib/server';
export const dynamic='force-dynamic';
export async function GET(req:Request){try{return json(await readData(identity(req)));}catch(e){return failure(e);}}
export async function POST(req:Request){try{originCheck(req);const user=identity(req),text=await req.text();if(text.length>36*1024*1024)return json({error:'Arquivo excede 36 MB.'},413);return json(await mutate(user,JSON.parse(text)));}catch(e){return failure(e);}}
