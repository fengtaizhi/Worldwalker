const http=require('http'),fs=require('fs');
http.createServer((req,res)=>{if(req.url!=='/'&&req.url!=='/index.html'){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});fs.createReadStream('outputs/行走异度-电脑开发版.html').pipe(res);}).listen(8769,'127.0.0.1',()=>console.log('Developer test page: http://127.0.0.1:8769/'));
