import {createServer} from 'node:http';
import {stat,readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {config} from 'dotenv';
import {handleApi} from './coach-api.mjs';
config({path:fileURLToPath(new URL('../.env.local',import.meta.url)),quiet:true});
const root=fileURLToPath(new URL('../public',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.mp3':'audio/mpeg','.json':'application/json','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(await handleApi(req,res,url))return;
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
    let name=decodeURIComponent(url.pathname);
    const path=resolve(root,'.'+(name==='/'?'/index.html':name));
    if(!path.startsWith(root+sep) || !(await stat(path)).isFile()) throw Error();
    let bytes=await readFile(path), type=mime[extname(path)]||'application/octet-stream';
    const headers={'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'};
    if(req.headers.range && type==='audio/mpeg'){
      const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
      if(!match){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length}).end();return;}
      const from=Number(match[1]),to=Math.min(match[2]?Number(match[2]):bytes.length-1,bytes.length-1);
      if(from>to){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length}).end();return;}
      res.writeHead(206,{...headers,'Content-Range':`bytes ${from}-${to}/${bytes.length}`,'Accept-Ranges':'bytes','Content-Length':to-from+1});res.end(req.method==='HEAD'?undefined:bytes.subarray(from,to+1));return;
    }
    res.writeHead(200,{...headers,'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Not found');}
}).listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>console.log('CricBuddy ready at http://'+(process.env.HOST||'127.0.0.1')+':'+(process.env.PORT||4173)));
