/* Quem já entrou neste aparelho não vê a tela de login enquanto o acesso é conferido. */
(function(){
 'use strict';
 const guardada=()=>{try{return !!(document.documentElement.dataset.sessao==='financeiro'?sessionStorage.getItem('lippi_caixa_session_v1'):localStorage.getItem('sb-zcfudytghjsosnpkmgzv-auth-token'))}catch{return false}};
 if(!guardada()||/type=recovery|access_token=/.test(location.hash))return;
 const raiz=document.documentElement,css=document.createElement('style');
 css.textContent='.abrindo #login{display:none!important}#abrindo{display:none}.abrindo #abrindo{display:block;padding:28px 0;color:#c4bdc6;font-size:16px}';
 document.head.append(css);raiz.classList.add('abrindo');
 const fim=()=>{raiz.classList.remove('abrindo');clearInterval(relogio);obs?.disconnect()};
 let obs=null;const inicio=Date.now(),relogio=setInterval(()=>{if(!guardada()||Date.now()-inicio>10000)fim()},300);
 document.addEventListener('DOMContentLoaded',()=>{
  const login=document.getElementById('login');if(!login)return fim();
  const aviso=document.createElement('p');aviso.id='abrindo';aviso.setAttribute('role','status');aviso.textContent='Abrindo…';login.before(aviso);
  const dentro=()=>{const p=document.getElementById(['session','panel','workspace','app'].find(i=>document.getElementById(i)));return p&&!p.hidden&&!p.classList.contains('hide')};
  obs=new MutationObserver(()=>{if(dentro())fim()});obs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','class']});if(dentro())fim();
 });
})();
