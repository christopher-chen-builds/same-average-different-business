import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';

export async function serve() {
  const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
  const assets=['index.html','style.css','mark.svg','model.js','app.js','content.js','chart.js'];
  const requests=new Set();
  const server=createServer((req,res)=>{
    const [pathname]=req.url.split('?');
    const path=pathname==='/study/'?'index.html':pathname.replace(/^\/study\//,'');
    if (!assets.includes(path)) return res.writeHead(404).end();
    requests.add(path);
    res.setHeader('Content-Type',types[path.split('.').pop()]+'; charset=utf-8');
    res.end(readFileSync('dist/'+path));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const url=origin+'/study/';
  return {server, url, assets, requests};
}
