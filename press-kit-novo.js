/* Press kit público. Fotos, vídeos e depoimentos vêm do que a produção publica no sistema. */
(function(){
'use strict';
const BASE='https://zcfudytghjsosnpkmgzv.supabase.co',CHAVE='sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid',PUB=BASE+'/storage/v1/object/public/';
const $=id=>document.getElementById(id),cab={apikey:CHAVE,'Content-Type':'application/json'};
function el(tag,classe,texto){const e=document.createElement(tag);if(classe)e.className=classe;if(texto!==undefined)e.textContent=texto;return e}
async function listar(balde,prefixo){const r=await fetch(BASE+'/storage/v1/object/list/'+balde,{method:'POST',headers:cab,body:JSON.stringify({prefix:prefixo,limit:100,offset:0,sortBy:{column:'name',order:'asc'}})});if(!r.ok)throw Error('HTTP '+r.status);const v=await r.json();return Array.isArray(v)?v.filter(x=>x&&x.id):[]}

/* Imagens: usa a versão publicada pela produção e, se faltar, a que acompanha o site. */
const VAGAS={'galeria-dupla.webp':'dupla.webp','galeria-lippi.webp':'lippi.webp','galeria-leo.webp':'leo.webp','logo.png':'logo.png','dupla-transparente.png':'recorte.png'};
window.pressKitSources=Object.fromEntries(Object.keys(VAGAS).map(k=>[k,'./press-kit/'+k]));
async function imagens(){
 let itens=[];try{itens=await listar('press-kit-publico','')}catch{}
 for(const [arquivo,nome] of Object.entries(VAGAS)){const x=itens.find(i=>i.name===nome);if(x)window.pressKitSources[arquivo]=PUB+'press-kit-publico/'+nome+'?v='+encodeURIComponent(x.updated_at||'1')}
 document.querySelectorAll('img[data-foto]').forEach(img=>{const local='./press-kit/'+img.dataset.foto;img.onerror=()=>{img.onerror=null;img.src=local};img.src=window.pressKitSources[img.dataset.foto]});
}
document.querySelectorAll('[data-jpg]').forEach(b=>b.onclick=async()=>{
 b.disabled=true;$('kit-status').textContent='Preparando a foto...';
 try{const r=await fetch(window.pressKitSources[b.dataset.jpg]);if(!r.ok)throw Error();const m=await createImageBitmap(await r.blob()),c=document.createElement('canvas');c.width=m.width;c.height=m.height;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0);const blob=await new Promise(k=>c.toBlob(k,'image/jpeg',.94));if(!blob)throw Error();
  const u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download=b.dataset.nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);$('kit-status').textContent='Foto baixada em JPG.'}
 catch{$('kit-status').textContent='Não foi possível baixar esta foto agora. Tente pela galeria completa.'}finally{b.disabled=false}
});

const ROTULO={casamento:'Casamento'};
const TIPOS={prefeituras:'Prefeitura',dvd:'DVD',corporativo:'Corporativo',outros:'Show'};
const titulo=n=>{const s=n.replace(/--[a-f0-9]{12}\.mp4$/i,'').replace(/\.mp4$/i,'').replace(/-/g,' ').replace(/ (sp|mg|rj|pr)$/i,(_,u)=>', '+u.toUpperCase()).replace(/\bacustico\b/gi,'acústico');return s.replace(/(^|\s)(?!d[aeo]s?\s|e\s)(\S)/g,(_,a,b)=>a+b.toUpperCase()).replace(/\bBb\b/,'BB')};
/* Vídeos do site oficial, em formato que abre em qualquer aparelho. Os que a produção publicar a partir de 25/12/2026 entram depois deles. */
const SITE='https://lippieleo.com.br/';
const DO_SITE=[['dvd','Trecho do DVD','assets-novo-site/dvd-som-deitado.mp4'],['prefeituras','Show em Cabo Verde, MG','videos/cabo-verde.mp4'],['prefeituras','Show em Casa Branca, SP','videos/casa-branca.mp4'],['corporativo','Banco do Brasil na Agrishow','videos/banco-do-brasil-2.mp4'],['casamento','Show em casamento','videos/video-casamento.mp4']].map(([t,nome,c])=>({t,nome,url:SITE+c}));
async function videos(){
 try{
  const listas=await Promise.all(Object.keys(TIPOS).map(async t=>(await listar('press-kit-videos',t+'/').catch(()=>[])).filter(x=>/\.mp4$/i.test(x.name)&&String(x.created_at||'')>='2026-12-25').map(x=>({t,nome:titulo(x.name),url:PUB+'press-kit-videos/'+t+'/'+encodeURIComponent(x.name)}))));
  const todos=[...DO_SITE,...listas.flat()];$('videos').hidden=false;const v=$('player'),raiz=$('lista-videos');
  const abrir=(i,tocar)=>{const x=todos[i];$('aviso-video').textContent='';v.src=x.url+'#t=1';v.setAttribute('aria-label',x.nome);$('baixar-video').href=x.url.startsWith(SITE)?x.url:x.url+'?download='+encodeURIComponent(x.nome+'.mp4');$('baixar-video').target='_blank';[...raiz.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));if(tocar)v.play().catch(()=>{})};
  v.onloadeddata=()=>{if(!v.videoWidth)$('aviso-video').textContent='Este vídeo pode tocar só o som neste aparelho.'};
  raiz.replaceChildren(...todos.map((x,i)=>{const b=el('button');b.type='button';b.append(el('span','',x.nome),el('small','',ROTULO[x.t]||TIPOS[x.t]));b.onclick=()=>abrir(i,true);return b}));
  abrir(0,false);
 }catch{}
}
async function depoimentos(){
 try{const r=await fetch(BASE+'/rest/v1/ll_site_reviews?select=name,event,comment&approved=is.true&rating=gte.4&order=created_at.desc&limit=3',{headers:cab});if(!r.ok)return;const d=(await r.json()).filter(x=>String(x.comment||'').trim());if(!d.length)return;
  $('falas').replaceChildren(...d.map(x=>{const q=el('blockquote');q.append(el('p','','“'+x.comment.trim()+'”'),el('cite','',x.name+(x.event?', '+x.event:'')));return q}));$('depoimentos').hidden=false}catch{}
}
$('compartilhar').onclick=()=>$('share-kit').click();
$('imprimir-rider').onclick=()=>{$('rider').open=true;document.body.classList.add('rider-print');window.print()};
addEventListener('afterprint',()=>document.body.classList.remove('rider-print'));
const abrirAlvo=()=>{if(/^#rider/.test(location.hash)){$('rider').open=true;$('rider').scrollIntoView()}};addEventListener('hashchange',abrirAlvo);abrirAlvo();
imagens();videos();depoimentos();
})();
