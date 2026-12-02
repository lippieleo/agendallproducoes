"use strict";
const home=new URL("./",self.location.href);
const target=new URL("documentos.html",home).href;
const messages={form:"Dados do contratante recebidos",quote:"Dados para orçamento recebidos",signature:"Contrato assinado pelo contratante",test:"Notificações ativadas com sucesso!"};
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("push",e=>{
 let kind="";try{kind=e.data?.json()?.kind||"";}catch{}
 const body=messages[kind]||"Você tem uma nova atualização no painel.";
 e.waitUntil(self.registration.showNotification("Homespace · Lippi & Léo",{body,icon:new URL("press-kit/logo.png",home).href,data:{url:target}}));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const clients=await self.clients.matchAll({type:"window",includeUncontrolled:true});const match=clients.find(c=>c.url===target);if(match)await match.focus();else await self.clients.openWindow(target);})());});
