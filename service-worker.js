// No cache of authenticated pages, requests or personal information.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL('./',self.location.href).pathname))return;
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>2L Produções Artísticas</title><body style="background:#101014;color:#fff;font:16px system-ui;padding:30px"><h1>2L Produções Artísticas</h1><p>Você está sem conexão. Conecte-se à internet para acessar os dados atualizados.</p><button onclick="location.reload()" style="padding:14px">Tentar novamente</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});

// Notificações: ficam no mesmo arquivo do aplicativo para um não desligar o outro.
const home=new URL("./",self.location.href);
const target=new URL("documentos.html",home).href;
const messages={form:"Dados do contratante recebidos",quote:"Dados para orçamento recebidos",signature:"Contrato assinado pelo contratante",test:"Notificações ativadas com sucesso!"};
self.addEventListener("push",e=>{
 let kind="";try{kind=e.data?.json()?.kind||"";}catch{}
 const body=messages[kind]||"Você tem uma nova atualização no painel.";
 e.waitUntil(self.registration.showNotification("2L Produções Artísticas · Lippi & Léo",{body,icon:new URL("press-kit/logo.png",home).href,data:{url:target}}));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});const match=clients.find(c=>c.url===target);if(match)await match.focus();else await self.clients.openWindow(target);})());});
