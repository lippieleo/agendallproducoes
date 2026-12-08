// No cache of authenticated pages, requests or personal information.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL('./',self.location.href).pathname))return;
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Home Space</title><body style="background:#101014;color:#fff;font:16px system-ui;padding:30px"><h1>Home Space</h1><p>Você está sem conexão. Conecte-se à internet para acessar os dados atualizados.</p><button onclick="location.reload()" style="padding:14px">Tentar novamente</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});