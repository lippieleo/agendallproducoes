/* Botão "Instalar app" e arquivo único do aplicativo (instalação + notificações). */
(function(){
 'use strict';
 const instalado=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
 let convite=null;
 const botoes=()=>document.querySelectorAll('[data-instalar]');
 const atualizar=()=>botoes().forEach(b=>{b.hidden=instalado()});
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e});
 addEventListener('appinstalled',()=>{convite=null;botoes().forEach(b=>{b.hidden=true})});
 botoes().forEach(b=>b.addEventListener('click',async()=>{
  if(!convite){location.href='./app.html?instalar=1';return}
  const c=convite;convite=null;
  try{await c.prompt();await c.userChoice}catch{location.href='./app.html?instalar=1'}
 }));
 atualizar();
})();
