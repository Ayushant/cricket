import {handleApi} from '../tools/coach-api.mjs';

export default async function handler(req,res){
 await handleApi(req,res,new URL(req.url,'http://localhost'));
}
