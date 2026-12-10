import {GET as getData,POST as postData} from '../app/api/data/route';
import {GET as backup} from '../app/api/backup/route';
import {POST as upload} from '../app/api/files/route';
import {GET as file} from '../app/api/files/[id]/route';
export default {fetch(request:Request){const p=new URL(request.url).pathname;if(p==='/api/data')return request.method==='GET'?getData(request):postData(request);if(p==='/api/backup')return backup(request);if(p==='/api/files')return upload(request);if(p.startsWith('/api/files/'))return file(request,{params:Promise.resolve({id:p.split('/').at(-1)!})});return new Response('not found',{status:404});}};
