import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.58.0';
const sb=createClient('https://zcfudytghjsosnpkmgzv.supabase.co','sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid');
const $=id=>document.getElementById(id),msg=s=>$('message').textContent=s;
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x};
function cartao(r){
 const c=el('article','av'),topo=el('div','topo'),nota=el('span','nota','★'.repeat(r.rating)+'☆'.repeat(Math.max(0,5-r.rating)));
 nota.setAttribute('role','img');nota.setAttribute('aria-label',r.rating+' de 5 estrelas');topo.append(el('strong','',r.name),nota);
 const quando=el('p','quando',[r.event,new Date(r.created_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})].filter(Boolean).join(', '));
 const pe=el('div','pe'),estado=el('span','estado'),b=el('button','gate-quiet');b.type='button';
 const pintar=()=>{c.classList.toggle('oculta',!r.approved);estado.textContent=r.approved?'Aparece no site':'Escondida do site';b.textContent=r.approved?'Esconder':'Mostrar no site';b.setAttribute('aria-label',b.textContent+': avaliação de '+r.name)};
 b.onclick=async()=>{b.disabled=true;msg('');try{
  const q=await sb.from('ll_site_reviews').update({approved:!r.approved}).eq('id',r.id).select('id,approved').single();if(q.error)throw q.error;
  r.approved=q.data.approved;pintar();msg(r.approved?'A avaliação de '+r.name+' voltou a aparecer no site.':'A avaliação de '+r.name+' foi escondida do site.');
 }catch{msg('Não foi possível salvar. Confira a internet, entre de novo no painel e tente outra vez.')}finally{b.disabled=false}};
 pintar();pe.append(estado,b);c.append(topo,quando,el('p','texto',r.comment),pe);return c;
}
async function abrir(){try{
 const {data:{user}}=await sb.auth.getUser();if(!user){location.replace('./painel.html');return}
 const p=await sb.from('integrantes').select('administrador,ativo').eq('id',user.id).maybeSingle();if(p.error)throw p.error;
 if(!p.data?.ativo||!p.data.administrador){msg('Esta tela é só para os gestores.');return}
 const q=await sb.from('ll_site_reviews').select('id,name,event,rating,comment,approved,created_at').order('created_at',{ascending:false}).limit(300);if(q.error)throw q.error;
 $('lista').replaceChildren(...q.data.map(cartao));msg(q.data.length?'':'Nenhuma avaliação recebida ainda.');
}catch{msg('Não foi possível carregar as avaliações. Confira a internet e abra a página de novo.')}}
sb.auth.onAuthStateChange(e=>{if(e==='SIGNED_OUT')location.replace('./painel.html')});
abrir();
