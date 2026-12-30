import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.58.0';
const sb=createClient('https://zcfudytghjsosnpkmgzv.supabase.co','sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid');
const $=id=>document.getElementById(id),msg=s=>$('message').textContent=s;
let profile=null,epoch=0;
import {initManagerTeam} from './equipe-financeiro.js?v=3-assinado';
const teamExtra=initManagerTeam(sb,()=>team());
function clear(){teamExtra.clear();resetPush();resetShowNotice();profile=null;$('session').hidden=true;$('manager').hidden=true;$('team').hidden=true;$('schedule').hidden=true;$('teamList').replaceChildren();$('shows').replaceChildren();$('proximo').replaceChildren();$('who').textContent='';$('login').hidden=false;$('title').textContent='Área restrita';$('subtitle').textContent='Acesso exclusivo dos gestores Lippi e Léo.';}
function make(tag,s){const x=document.createElement(tag);if(s!==undefined)x.textContent=s;return x}
async function current(){const {data:{user},error}=await sb.auth.getUser();if(error&&error.name!=='AuthSessionMissingError'&&![401,403,404].includes(error.status))throw Error('Confira a internet e atualize a página. Seu login continua salvo.');if(error||!user)return null;const r=await sb.from('integrantes').select('id,nome,administrador,ativo').eq('id',user.id).maybeSingle();if(r.error)throw r.error;return r.data?.ativo?r.data:null;}
async function verify(){if(trocando)return;const run=++epoch;clear();try{const p=await current();if(run!==epoch)return;if(!p){const {data}=await sb.auth.getSession();if(data.session){msg('Conta sem acesso ativo. Solicite autorização à produção.');await sb.auth.signOut();}return;}if(!p.administrador){location.replace('./musicos.html');return;}profile=p;$('login').hidden=true;$('session').hidden=false;$('who').textContent=p.nome||'Integrante';$('role').textContent='Gestor autorizado';$('title').textContent='Oi, '+(String(p.nome||'').trim().split(/\s+/)[0]||'gestor');$('subtitle').textContent='';$('manager').hidden=false;$('schedule').hidden=false;msg('');refreshShowNotice(run);initPush(run).catch(e=>pushMessage(e.message));await schedule(run);}catch(e){if(run===epoch){clear();msg('Não foi possível validar seu acesso. '+e.message);}}}
async function schedule(run=epoch){if(!profile)return;const root=$('shows');root.textContent='Carregando…';const now=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const val=t=>parts.find(p=>p.type===t).value;const date=val('year')+'-'+val('month')+'-'+val('day');const {data,error}=await sb.from('agenda_publica').select('date,city,venue,time').gte('date',date).order('date').order('time').limit(150);if(run!==epoch||!profile)return;if(error){root.textContent='Não foi possível consultar os shows.';return;}root.replaceChildren();$('proximo').replaceChildren();if(!data.length){root.textContent='Nenhum show futuro na agenda.';return;}
 cartaoProximo(data[0],date);const resto=data.slice(1);if(!resto.length){root.textContent='Nenhum outro show marcado.';return;}
 const extra=make('details');extra.className='gate-more';if(resto.length>4)extra.append(make('summary','Ver mais '+(resto.length-4)+' shows'));
 for(const [i,x] of resto.entries()){const row=make('div'),dia=make('div'),info=make('div');row.className='show-linha';dia.className='dia';dia.append(make('b',x.date.slice(8)),make('span',mesCurto(x.date)));info.append(make('strong',x.city),make('p',(x.venue||'Local a definir')+(x.time?' às '+x.time:', horário a definir')));row.append(dia,info);(i<4?root:extra).append(row)}
 if(resto.length>4)root.append(extra)}
const mesCurto=d=>['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][Number(d.slice(5,7))-1];
function cartaoProximo(x,hoje){
 const dias=Math.round((Date.parse(x.date+'T12:00:00Z')-Date.parse(hoje+'T12:00:00Z'))/86400000),card=make('section'),dia=make('div'),links=make('div');
 card.className='pn-proximo';card.setAttribute('aria-label','Próximo show');dia.className='dia';dia.append(make('b',x.date.slice(8)),make('span',mesCurto(x.date)));
 const quando=make('span',dias===0?'Show hoje':dias===1?'Show amanhã':'Próximo show, em '+dias+' dias');quando.className='quando';
 const info=make('div');info.style.display='grid';info.append(quando,make('strong',x.city));
 const onde=make('p',(x.venue||'Local a definir')+(x.time?' às '+x.time:', horário a definir'));onde.className='onde';
 links.className='links';const mapa=make('a','Abrir no mapa'),fin=make('a','Financeiro');const privado=/^evento\s+(privado|particular)/i.test(x.venue||'');
 mapa.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((privado||!x.venue?'':x.venue+', ')+x.city);mapa.target='_blank';mapa.rel='noopener';fin.href='./financeiro.html';links.append(mapa,fin);
 card.append(dia,info,onde,links);$('proximo').append(card);
}
/* Entrada: 'senha' (padrão), 'codigo' (código por e-mail) ou 'nova' (esqueci a senha: código e depois senha nova). */
let modo='senha',trocando=false;
const erroLogin=e=>{const t=String(e?.message||e),c=e?.code||'';
 if(c==='invalid_credentials'||/invalid login/i.test(t))return 'E-mail ou senha incorretos. Se esqueceu, toque em Esqueci minha senha.';
 if(c==='otp_expired'||/expired|token.*invalid/i.test(t))return 'Código incorreto ou vencido. Confira o e-mail ou peça outro código.';
 if(c==='same_password'||/should be different/i.test(t))return 'Escolha uma senha diferente da atual.';
 if(c==='weak_password'||/weak|password should/i.test(t))return 'Senha fraca. Use 8 caracteres ou mais, misturando letras e números.';
 if(e?.status===429||/rate limit|security purposes/i.test(t))return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
 if(c==='otp_disabled'||c==='user_not_found'||/signups not allowed/i.test(t))return 'Não foi possível enviar o código. Confira se este é o e-mail cadastrado.';
 if(/fetch|network/i.test(t))return 'Sem conexão. Confira a internet e tente de novo.';
 return 'Não foi possível concluir. '+t;};
function telaLogin(m){modo=m;const senha=m==='senha';
 $('passRow').hidden=!senha;$('senha').disabled=!senha;$('senha').value='';$('novaSenha').value='';$('otp').value='';
 for(const id of ['senha','novaSenha'])$(id).dispatchEvent(new Event('esconder-senha'));
 $('loginForm').hidden=false;$('codeForm').hidden=true;$('newPassForm').hidden=true;
 $('loginTitle').textContent=m==='nova'?'Criar nova senha':'Entrar';
 $('loginHelp').hidden=senha;$('loginHelp').textContent=m==='nova'?'Enviaremos um código para o seu e-mail. Depois você escolhe a senha nova.':'Enviaremos um código para o seu e-mail.';
 $('send').textContent=senha?'Entrar':'Receber código';
 $('forgotBtn').hidden=!senha;$('codeBtn').hidden=!senha;$('backBtn').hidden=senha;}
$('forgotBtn').onclick=()=>{msg('');telaLogin('nova');$('email').focus()};
$('codeBtn').onclick=()=>{msg('');telaLogin('codigo');$('email').focus()};
$('backBtn').onclick=async()=>{const sair=trocando;trocando=false;msg('');telaLogin('senha');if(sair)await sb.auth.signOut({scope:'local'});};
$('loginForm').onsubmit=async e=>{e.preventDefault();const email=$('email').value.trim(),b=$('send');b.disabled=true;msg('');try{
 if(modo==='senha'){const {error}=await sb.auth.signInWithPassword({email,password:$('senha').value});if(error)throw error;$('senha').value='';await verify();return}
 const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false}});if(error)throw error;
 $('codeForm').hidden=false;$('send').textContent='Enviar outro código';msg('Digite o código enviado ao e-mail cadastrado.');$('otp').focus();
}catch(e){msg(erroLogin(e))}finally{b.disabled=false}};
$('codeForm').onsubmit=async e=>{e.preventDefault();const b=$('codeSend');b.disabled=true;trocando=modo==='nova';try{
 const {error}=await sb.auth.verifyOtp({email:$('email').value.trim(),token:$('otp').value.trim(),type:'email'});if(error)throw error;$('otp').value='';
 if(!trocando){await verify();return}
 if(!await current()){trocando=false;await sb.auth.signOut({scope:'local'});telaLogin('senha');msg('Conta sem acesso ativo. Solicite autorização à produção.');return}
 $('loginForm').hidden=true;$('codeForm').hidden=true;$('loginHelp').hidden=true;$('newPassForm').hidden=false;msg('Código confirmado. Escolha a nova senha.');$('novaSenha').focus();
}catch(e){if($('newPassForm').hidden)trocando=false;msg(erroLogin(e))}finally{b.disabled=false}};
$('newPassForm').onsubmit=async e=>{e.preventDefault();const b=$('savePass'),password=$('novaSenha').value;b.disabled=true;try{
 if(password.length<8)throw Error('Use 8 caracteres ou mais.');
 const {error}=await sb.auth.updateUser({password});if(error)throw error;
 try{await sb.auth.signOut({scope:'others'})}catch{}
 trocando=false;telaLogin('senha');await verify();if(profile)msg('Senha nova salva. Os outros aparelhos precisarão entrar de novo.');
}catch(e){msg(erroLogin(e))}finally{b.disabled=false}};
telaLogin('senha');
$('logout').onclick=async()=>{try{await disablePush(true)}catch{}++epoch;clear();const {error}=await sb.auth.signOut();msg(error?error.message:'Sessão encerrada.');};
$('refresh').onclick=()=>schedule();
async function team(){const run=epoch;const p=await current();if(!p?.administrador||run!==epoch||!profile?.administrador)return;$('team').hidden=false;const root=$('teamList');root.textContent='Carregando…';const {data,error}=await sb.from('integrantes').select('id,nome,administrador,ativo').order('nome');if(run!==epoch||!profile?.administrador)return;if(error){root.textContent=error.message;return;}root.replaceChildren();for(const m of data){const row=make('div');row.className='gate-item';const left=make('div');left.append(make('strong',m.nome||'Integrante'),make('p',(m.administrador?'Gestor':'Músico')+' • '+(m.ativo?'Ativo':'Inativo')));row.append(left);if(!m.administrador){const b=make('button',m.ativo?'Desativar acesso':'Ativar acesso');b.type='button';b.onclick=async()=>{if(!confirm((m.ativo?'Desativar':'Ativar')+' acesso de '+m.nome+'?'))return;b.disabled=true;try{const admin=await current();if(!admin?.administrador)throw Error('Acesso administrativo necessário.');const r=await sb.from('integrantes').update({ativo:!m.ativo}).eq('id',m.id).eq('administrador',false).select('id').single();if(r.error)throw r.error;await team();msg('Acesso atualizado.');}catch(e){msg(e.message);b.disabled=false}};row.append(b);}root.append(row)}}
$('teamBtn').onclick=async()=>{try{await team();if(profile?.administrador){$('teamFinance').open=true;$('team').scrollIntoView({behavior:'smooth',block:'start'});await teamExtra.load();}}catch(e){msg(e.message)}};

let pushReg=null,pushKey=null,pushSub=null,pushRun=0;
const pushMessage=s=>$('pushStatus').textContent=s;
function resetPush(){++pushRun;pushReg=null;pushKey=null;pushSub=null;$('pushEnable').disabled=true;$('pushEnable').hidden=false;$('pushTest').hidden=true;$('pushDisable').hidden=true;pushMessage('Consultando disponibilidade…');}
async function pushCall(action,extra={}){
 if(!profile?.administrador)throw Error('Acesso administrativo necessário.');
 const {data:{session}}=await sb.auth.getSession();if(!session?.access_token)throw Error('Entre novamente no painel.');
 const r=await fetch('https://zcfudytghjsosnpkmgzv.supabase.co/functions/v1/homespace-push',{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action,...extra}),cache:'no-store'});
 const x=await r.json();if(!r.ok)throw Error(x.error||'Não foi possível concluir.');return x;
}
const supported=()=>window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
function pushUI(active){$('pushEnable').hidden=active;$('pushEnable').disabled=!pushKey;$('pushTest').hidden=!active;$('pushDisable').hidden=!active;}
async function initPush(run=epoch){
 const n=++pushRun;
 if(!supported()){pushMessage('Este navegador não oferece notificações push. No Android, abra o painel pelo Chrome.');return;}
 if(Notification.permission==='denied'){pushMessage('Notificações bloqueadas. Permita nas configurações do navegador para este site.');return;}
 const reg=await navigator.serviceWorker.register('./service-worker.js',{scope:'./',updateViaCache:'none'});
 const k=await pushCall('key');const ready=await navigator.serviceWorker.ready;
 if(run!==epoch||n!==pushRun||!profile?.administrador)return;
 pushReg=ready;pushKey=k.publicKey;pushSub=await ready.pushManager.getSubscription();
 if(run!==epoch||n!==pushRun||!profile?.administrador)return;
 let active=false;if(pushSub){const state=await pushCall('status',{endpoint:pushSub.endpoint});active=state.enabled&&Notification.permission==='granted';}
 if(run!==epoch||n!==pushRun||!profile?.administrador)return;
 pushUI(active);pushMessage(active?'Notificações ativadas neste aparelho.':'Toque em Ativar notificações e permita os avisos do navegador.');
}
function decodeKey(s){const p=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(p+'='.repeat((4-p.length%4)%4)),x=>x.charCodeAt(0));}
$('pushEnable').onclick=async()=>{
 const btn=$('pushEnable');btn.disabled=true;
 try{
 if(!profile?.administrador||!pushReg||!pushKey)throw Error('Atualize o painel antes de ativar.');
 const granted=await Notification.requestPermission();
 if(granted!=='granted')throw Error('Permissão não concedida. Confira as configurações do navegador.');
 const current=await pushReg.pushManager.getSubscription();
 if(current&&current.options.applicationServerKey&&Array.from(new Uint8Array(current.options.applicationServerKey)).join(',')!==Array.from(decodeKey(pushKey)).join(','))await current.unsubscribe();
 pushSub=await pushReg.pushManager.getSubscription()||await pushReg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(pushKey)});
 const r=await pushCall('register',{subscription:pushSub.toJSON()});
 pushUI(true);pushMessage(r.sent>0?'Ativado! Confira o alerta de teste no celular.':'Aparelho registrado, mas o envio de teste não foi confirmado. Use Enviar alerta de teste.');
 }catch(e){pushMessage(e.message);btn.disabled=false;}
};
$('pushTest').onclick=async()=>{const b=$('pushTest');b.disabled=true;try{if(!pushSub)throw Error('Ative as notificações primeiro.');const r=await pushCall('test',{endpoint:pushSub.endpoint});pushMessage(r.sent>0?'Teste enviado ao serviço de notificações. Confira a tela do celular.':'Não foi possível entregar o teste. Desative e ative novamente.');}catch(e){pushMessage(e.message)}finally{b.disabled=false}};
async function disablePush(silent=false){
 const sub=pushSub||(pushReg?await pushReg.pushManager.getSubscription():null);
 if(sub){let remoteError=null;try{await pushCall('remove',{endpoint:sub.endpoint});}catch(e){remoteError=e;}const local=await sub.unsubscribe();if(remoteError&&!local)throw remoteError;}
 pushSub=null;pushUI(false);if(!silent)pushMessage('Notificações desativadas neste aparelho.');
}
$('pushDisable').onclick=async()=>{try{await disablePush()}catch(e){pushMessage(e.message)}};


let noticeBusy=null;
function resetShowNotice(){noticeBusy=null;const a=$('showNoticeLink');a.hidden=true;a.textContent='';a.style.display='none';}
async function refreshShowNotice(run=epoch){
 if(!profile?.administrador||document.visibilityState==='hidden'||noticeBusy!==null)return;
 const request={};noticeBusy=request;
 try{
  const {data:{session}}=await sb.auth.getSession();
  if(!session?.access_token)throw Error('Sessão indisponível');
  const r=await fetch('https://zcfudytghjsosnpkmgzv.supabase.co/functions/v1/pre-reservas',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token},body:JSON.stringify({action:'pending-count'}),cache:'no-store',signal:AbortSignal.timeout(10000)});
  const data=await r.json();
  if(!r.ok||!Number.isSafeInteger(data.count)||data.count<0)throw Error('Contagem indisponível');
  if(run!==epoch||noticeBusy!==request||!profile?.administrador)return;
  const a=$('showNoticeLink'),n=data.count;
  a.textContent=n===1?'1 pedido de show esperando resposta':n+' pedidos de show esperando resposta';
  a.hidden=n===0;a.style.display=n===0?'none':'block';
 }catch{
  if(run===epoch&&noticeBusy===request&&profile?.administrador){
   const a=$('showNoticeLink');
   a.textContent='Não foi possível consultar os avisos. Acesse as aprovações.';
   a.hidden=false;a.style.display='block';
  }
 }finally{if(noticeBusy===request)noticeBusy=null;}
}
setInterval(()=>refreshShowNotice(),20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshShowNotice()});
window.addEventListener('focus',()=>refreshShowNotice());

sb.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){++epoch;clear();}else if(event==='SIGNED_IN'&&profile?.id!==session?.user?.id)setTimeout(verify,0);});
verify();
