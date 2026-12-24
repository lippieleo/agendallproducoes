/* Agenda nova (teste). Mesmas fontes da agenda atual: shows, bloqueios e envio de pedidos. */
(function(){
'use strict';
const BASE='https://zcfudytghjsosnpkmgzv.supabase.co';
const CHAVE='sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid';
const SHOWS_URL=BASE+'/rest/v1/agenda_publica?select=date,city,venue,time,tickets&order=date.asc,time.asc&limit=1000';
const BLOQUEIOS_URL='https://raw.githubusercontent.com/lippieleo/site-lippi-e-leo/main/agenda/bloqueios.json';
const AGENDA_OFICIAL='https://lippieleo.github.io/agendallproducoes/';
const TRES_HORAS=10800000;
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const SEMANA=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const $=id=>document.getElementById(id);
const dois=n=>String(n).padStart(2,'0');
const hoje=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
const instante=(data,hora)=>Date.parse(data+'T'+hora+':00-03:00');
const DATA=/^\d{4}-\d{2}-\d{2}$/;

let shows=[],bloqueios=[],carregada=false,escolhida=null,modo=null,enviando=false;
let [ano,mes]=hoje().split('-').map(Number);mes--;

function el(tag,classe,texto){const e=document.createElement(tag);if(classe)e.className=classe;if(texto!==undefined)e.textContent=texto;return e}
function hora(v){const m=String(v||'').match(/(?:^|\D)([01]?\d|2[0-3])\s*(?:[:hH])\s*([0-5]\d)?/);return m?m[1].padStart(2,'0')+':'+(m[2]||'00'):''}
function cidade(v){
 const t=String(v||'').trim(),m=t.match(/^(.*?)\s*(?:,|-|\s)\s*(SP|MG|RJ|PR|SC|RS|GO|DF|MS|MT|ES|BA|CE)$/i);
 return m&&m[1]?{nome:m[1].trim(),uf:m[2].toUpperCase()}:{nome:t||'Show',uf:''};
}
function preparar(x){
 const c=cidade(x.city),bruto=String(x.venue||'').trim(),privado=/^evento\s+(privado|particular)/i.test(bruto);
 const curto=/^S[ãa]o Jos[ée] do Rio Pardo$/i.test(c.nome)?'Rio Pardo':/^Santa Rosa de Viterbo$/i.test(c.nome)?'Santa Rosa':c.nome;
 return {data:x.date,hora:hora(x.time),cidade:c.nome+(c.uf?', '+c.uf:''),curto,privado,local:privado?'Evento privado':bruto||'Local a confirmar',ingressos:/^https:\/\//i.test(x.tickets||'')?x.tickets:''};
}
const doDia=d=>shows.filter(s=>s.data===d);
const bloqueada=d=>bloqueios.some(b=>b.status!=='liberado'&&d>=b.start&&d<=b.end);
const porExtenso=d=>Number(d.slice(8))+' de '+MESES[Number(d.slice(5,7))-1];

/* Um show no dia: ainda dá para pedir outro horário. Dois ou mais: só informações. */
function podePedir(d){
 const lista=doDia(d);
 return carregada&&d>=hoje()&&!bloqueada(d)&&(lista.length===0||(lista.length===1&&!!lista[0].hora));
}

function desenharProximos(){
 const raiz=$('proximos'),lista=shows.filter(s=>s.data>=hoje()).slice(0,3);raiz.replaceChildren();
 if(!lista.length){raiz.append(el('p','apoio',carregada?'Novas datas em breve.':'Não foi possível carregar os shows agora.'));return}
 for(const s of lista){
  const item=el('article','show'),data=el('div','data'),info=el('div');
  data.append(el('b','',s.data.slice(8)),el('span','',SEMANA[new Date(s.data+'T12:00:00').getDay()]));
  info.append(el('h2','',s.cidade),el('p','',s.local+(s.hora?' às '+s.hora:', horário a confirmar')));
  if(s.data.slice(0,7)!==hoje().slice(0,7))info.append(el('p','',porExtenso(s.data)));
  const mapa=el('a','','Ver mapa');mapa.target='_blank';mapa.rel='noopener';mapa.setAttribute('aria-label','Ver mapa de '+s.cidade);
  mapa.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((s.privado?'':s.local+', ')+s.cidade);
  item.append(data,info,mapa);raiz.append(item);
 }
}
function desenharMes(){
 const nome=MESES[mes];$('mes').textContent=nome[0].toUpperCase()+nome.slice(1)+' de '+ano;
 const raiz=$('dias'),h=hoje(),total=new Date(ano,mes+1,0).getDate();raiz.replaceChildren();
 for(let i=new Date(ano,mes,1).getDay();i>0;i--)raiz.append(el('span'));
 for(let n=1;n<=total;n++){
  const d=ano+'-'+dois(mes+1)+'-'+dois(n),lista=doDia(d),bloq=bloqueada(d),passado=d<h,livre=!lista.length&&podePedir(d);
  const b=el('button','dia');b.type='button';b.dataset.data=d;
  const texto=lista.length>1?lista.length+' shows':lista.length?lista[0].curto:bloq?'Indisp.':d===h?'Hoje':'';
  b.classList.toggle('com-show',lista.length>0);b.classList.toggle('passado',passado);b.classList.toggle('bloqueado',bloq&&!lista.length);
  b.classList.toggle('livre',livre);b.classList.toggle('hoje',d===h);
  if(d===h)b.setAttribute('aria-current','date');
  b.disabled=!lista.length&&!livre;b.setAttribute('aria-pressed',String(d===escolhida));
  b.setAttribute('aria-label',porExtenso(d)+(lista.length?', ver '+(lista.length>1?texto:'show em '+lista[0].cidade):bloq?', indisponível':livre?', solicitar data':''));
  b.append(el('b','',n),el('span',texto.split(' ').some(p=>p.length>8)?'longo':'',texto));raiz.append(b);
 }
}
function desenharDetalhes(){
 if(modo!=='detalhes')return;
 const lista=doDia(escolhida);if(!lista.length){fechar();return}
 $('detalhes-titulo').textContent='Shows de '+escolhida.split('-').reverse().join('/');
 const raiz=$('detalhes-lista');raiz.replaceChildren();
 for(const s of lista){
  const item=el('div','item'),l=el('span','','Local: '),t=el('span','','Horário: ');
  l.append(el('b','',s.local));t.append(el('b','',s.hora||'a confirmar'));item.append(el('strong','',s.cidade),l,t);
  if(s.ingressos){const a=el('a','','Comprar ingressos');a.href=s.ingressos;a.target='_blank';a.rel='noopener';item.append(a)}
  raiz.append(item);
 }
 $('solicitar').hidden=!podePedir(escolhida);
}
function mostrar(novo){
 modo=novo;$('detalhes').hidden=modo!=='detalhes';$('pedido').hidden=modo!=='pedido';document.body.classList.toggle('painel-aberto',!!modo);
 if(modo){const p=$(modo);p.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});$(modo+'-titulo').focus({preventScroll:true})}
}
function fechar(){if(enviando)return;escolhida=null;mostrar(null);desenharMes()}
function abrirPedido(){
 $('pedido').reset();$('campos').hidden=false;mensagem('');limparErros();
 $('pedido-titulo').textContent='Solicitar '+porExtenso(escolhida)+' de '+escolhida.slice(0,4);mostrar('pedido');
}
function escolher(d){
 if(enviando)return;
 if(d===escolhida){fechar();return}
 escolhida=d;desenharMes();
 if(doDia(d).length){modo='detalhes';desenharDetalhes();mostrar('detalhes')}else abrirPedido();
}
function mudarMes(passo){if(enviando)return;const d=new Date(ano,mes+passo,1);ano=d.getFullYear();mes=d.getMonth();fechar()}

function mensagem(texto,ok){$('mensagem').textContent=texto;$('mensagem').classList.toggle('ok',!!ok)}
function limparErros(){for(const c of $('pedido').elements)if(c.name)c.removeAttribute('aria-invalid')}
function problema(){
 const c=$('pedido').elements,erro=(campo,texto)=>({campo,texto});
 const h=c.time.value;
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(h))return erro(c.time,'Informe o horário de início.');
 if(Number(h.slice(3))%15)return erro(c.time,'Escolha um horário em intervalos de 15 minutos.');
 const quando=instante(escolhida,h);
 if(quando<Date.now())return erro(c.time,'Esse horário já passou. Escolha outro.');
 if(bloqueada(escolhida))return erro(c.time,'Esta data foi bloqueada pela produção. Escolha outra.');
 for(const s of shows){
  if(!s.hora?s.data===escolhida:Math.abs(quando-instante(s.data,s.hora))<TRES_HORAS)return erro(c.time,s.hora?'Já há um show às '+s.hora+'. Escolha um horário com pelo menos 3 horas de diferença.':'Esta data já tem show. Escolha outra.');
 }
 for(const [n,t] of [['name','Informe o nome do contratante.'],['venue','Informe o local do evento.'],['event_type','Selecione o tipo de evento.'],['city','Informe a cidade.']])if(c[n].value.trim().length<2)return erro(c[n],t);
 const zap=c.whatsapp.value.trim(),numeros=zap.replace(/\D/g,'').length;
 if(!/^\+?[0-9 ()-]{10,25}$/.test(zap)||numeros<10||numeros>13)return erro(c.whatsapp,'Informe um WhatsApp com DDD, como (19) 99999-9999.');
 return null;
}
$('pedido').addEventListener('submit',async e=>{
 e.preventDefault();if(enviando)return;limparErros();
 const p=problema();if(p){mensagem(p.texto);p.campo.setAttribute('aria-invalid','true');p.campo.focus();return}
 const dados={action:'request',date:escolhida};for(const [k,v] of new FormData(e.target))dados[k]=String(v).trim();
 enviando=true;$('enviar').disabled=true;$('enviar').textContent='Enviando...';mensagem('');
 try{
  const r=await fetch(BASE+'/functions/v1/pre-reservas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});
  const resposta=await r.json().catch(()=>({}));
  if(!r.ok||!resposta.ok)throw Error(resposta.error||'Não foi possível enviar. Tente novamente.');
  $('campos').hidden=true;mensagem('Pedido recebido! A produção vai confirmar pelo WhatsApp informado.',true);
 }catch(err){mensagem(err instanceof TypeError?'Sem conexão. Confira a internet e tente novamente.':err.message)}
 finally{enviando=false;$('enviar').disabled=false;$('enviar').textContent='Enviar solicitação'}
});

async function atualizar(){
 const pegar=async(url,op)=>{const r=await fetch(url,{cache:'no-store',...op});if(!r.ok)throw Error('HTTP '+r.status);const v=await r.json();if(!Array.isArray(v))throw Error('Resposta inválida');return v};
 const [a,b]=await Promise.allSettled([pegar(SHOWS_URL,{headers:{apikey:CHAVE}}),pegar(BLOQUEIOS_URL+'?v='+Date.now())]);
 const antes=JSON.stringify([shows,bloqueios,carregada]);
 if(a.status==='fulfilled'){shows=a.value.filter(x=>x&&DATA.test(x.date)).map(preparar).sort((x,y)=>(x.data+x.hora).localeCompare(y.data+y.hora));carregada=true}
 if(b.status==='fulfilled')bloqueios=b.value.filter(x=>x&&DATA.test(x.start)&&DATA.test(x.end)).map(x=>({start:x.start,end:x.end,status:String(x.status||'bloqueado')}));
 $('aviso').hidden=a.status==='fulfilled';
 if(a.status!=='fulfilled')$('aviso').textContent=carregada?'Não foi possível atualizar a agenda agora. A disponibilidade precisa ser confirmada.':'Não foi possível carregar a agenda. Confira a internet ou fale com a produção pelo WhatsApp.';
 if(antes!==JSON.stringify([shows,bloqueios,carregada])){desenharMes();desenharDetalhes()}
 desenharProximos();
}
$('dias').addEventListener('click',e=>{const b=e.target.closest('button.dia');if(b&&!b.disabled)escolher(b.dataset.data)});
$('solicitar').addEventListener('click',abrirPedido);
document.querySelectorAll('[data-fechar]').forEach(b=>b.addEventListener('click',fechar));
$('anterior').addEventListener('click',()=>mudarMes(-1));$('proximo').addEventListener('click',()=>mudarMes(1));
$('compartilhar').addEventListener('click',async()=>{
 if(navigator.share){try{await navigator.share({title:'Agenda de Lippi & Leo',url:AGENDA_OFICIAL});return}catch(e){if(e.name==='AbortError')return}}
 window.open('https://wa.me/?text='+encodeURIComponent('Agenda de shows de Lippi & Leo: '+AGENDA_OFICIAL),'_blank','noopener');
});
desenharMes();atualizar();
setInterval(()=>{if(!document.hidden)atualizar()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)atualizar()});
})();
