import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.58.0';
const sb=createClient('https://zcfudytghjsosnpkmgzv.supabase.co','sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid');
const $=id=>document.getElementById(id),say=s=>$('notice').textContent=s,brl=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const br=d=>d?d.split('-').reverse().join('/'):'—';
let canCreate=false,user=null,company=null,companies=[],clients=[],events=[],ledger=[],generation=0,busy=false;
const editing={client:null,event:null,finance:null};const labels={negociacao:'Em negociação',confirmado:'Confirmado',realizado:'Realizado',cancelado:'Cancelado'};
$('month').value=day().slice(0,7);
function fail(e){say(e?.message||'Não foi possível concluir.');}
function el(tag,s,cls){const n=document.createElement(tag);n.textContent=s;if(cls)n.className=cls;return n}
function check(r){if(r.error)throw r.error;return r.data}
function options(root,rows,placeholder){root.replaceChildren(new Option(placeholder,''),...rows.map(x=>new Option(x.label,x.id)))}
function clearForm(type){const f=$(type+'Form');f.reset();editing[type]=null;$('cancel'+type[0].toUpperCase()+type.slice(1)).hidden=true;}
function clearTenant(){++generation;company=null;clients=[];events=[];ledger=[];$('tenant').hidden=true;for(const t of ['client','event','finance'])clearForm(t);for(const id of ['clients','events','ledger','kpis'])$(id).replaceChildren();}
function reset(){clearTenant();canCreate=false;$('accountInfo').textContent='';user=null;companies=[];$('company').replaceChildren();$('work').hidden=true;$('createCompany').hidden=true;$('login').hidden=false;}
async function rows(table,id,order){let result=[];for(let from=0;from<100000;from+=500){const q=await sb.from(table).select('*').eq('empresa_id',id).order(order,{ascending:true}).order('id',{ascending:true}).range(from,from+499);const data=check(q);result.push(...data);if(data.length<500)return result;}throw Error('Volume de dados excede o limite desta versão piloto.');}
async function auth(){reset();const q=await sb.auth.getUser();if(q.error||!q.data.user){say('Entre com seu e-mail cadastrado.');return;}user=q.data.user;
const a=check(await sb.from('integrantes').select('administrador,ativo').eq('id',user.id).maybeSingle());canCreate=Boolean(a?.administrador&&a?.ativo);$('createCompany').hidden=!canCreate;$('accountInfo').textContent='Conta conectada: '+(user.email||'E-mail indisponível')+' · '+(canCreate?'Administrador autorizado a criar empresas':'Sem permissão para criar empresas piloto');
$('login').hidden=true;$('work').hidden=false;await loadCompanies();}
async function loadCompanies(preferred){const old=preferred||company?.id;const data=check(await sb.from('hs_empresas').select('id,nome,segmento,plano,owner_id').order('nome'));companies=data;options($('company'),data.map(x=>({id:x.id,label:x.nome})),'Selecione uma empresa');const next=data.find(x=>x.id===old)||data[0];$('company').value=next?.id||'';await choose();}
async function choose(){clearTenant();const selected=companies.find(x=>x.id===$('company').value);if(!selected){$('companyInfo').textContent='Nenhuma empresa selecionada.';say(canCreate?'Cadastre a primeira empresa no formulário abaixo.':'Esta conta não possui empresas vinculadas nem autorização para cadastrar. Clique em Trocar conta / Sair e entre com o e-mail administrativo da Lippi & Léo.');return;}company=selected;const n=++generation,id=company.id;const own=company.owner_id===user.id;$('companyInfo').textContent=company.segmento+' · '+company.plano+(own?' · Gestor':' · Equipe');
let member=null;if(!own)member=check(await sb.from('hs_membros').select('papel').eq('empresa_id',id).eq('usuario_id',user.id).maybeSingle());
if(n!==generation)return;if(!own&&member?.papel!=='operador'){say('Esta função não permite consultar clientes ou valores.');return;}
say('Carregando dados da empresa…');const [c,e,l]=await Promise.all([rows('hs_clientes',id,'nome'),rows('hs_eventos',id,'data_evento'),own?rows('hs_financeiro',id,'vencimento'):Promise.resolve([])]);
if(n!==generation||company?.id!==id)return;clients=c;events=e;ledger=l;$('financeBox').hidden=!own;$('tenant').hidden=false;render();say('Ambiente carregado: '+company.nome);}
function btn(text,fn){const b=el('button',text,'secondary');b.type='button';b.onclick=()=>{try{fn()}catch(e){fail(e)}};return b}
function edit(type,r){const f=$(type+'Form');editing[type]=r.id;for(const x of f.elements)if(x.name&&Object.hasOwn(r,x.name))x.value=r[x.name]??'';$('cancel'+type[0].toUpperCase()+type.slice(1)).hidden=false;f.scrollIntoView({behavior:'smooth',block:'center'});}
function item(root,title,detail,actions){const d=el('article','','record');d.append(el('strong',title),el('small',detail));if(actions?.length){const a=el('div','','bar');a.append(...actions);d.append(a)}root.append(d);}
function render(){const m=$('month').value;if(!/^\d{4}-\d{2}$/.test(m))throw Error('Selecione o mês.');const own=company.owner_id===user.id;
options($('eventForm').elements.cliente_id,clients.map(x=>({id:x.id,label:x.nome})),'Sem cliente vinculado');options($('financeForm').elements.evento_id,events.map(x=>({id:x.id,label:br(x.data_evento)+' · '+x.titulo})),'Sem evento vinculado');
for(const id of ['clients','events','ledger','kpis'])$(id).replaceChildren();
const monthEvents=events.filter(x=>x.data_evento.startsWith(m));
const pending=ledger.filter(x=>!x.liquidado_em&&x.vencimento.startsWith(m)), paid=ledger.filter(x=>x.liquidado_em?.startsWith(m)), sum=(a,t)=>a.filter(x=>x.tipo===t).reduce((n,x)=>n+Math.round(Number(x.valor)*100),0)/100;
const stats=[['Eventos no mês',monthEvents.length],['Confirmados / realizados',monthEvents.filter(x=>['confirmado','realizado'].includes(x.situacao)).length],['Valor previsto',brl(monthEvents.filter(x=>['confirmado','realizado'].includes(x.situacao)).reduce((n,x)=>n+Number(x.valor_previsto),0))]];
if(own)stats.push(['Recebido',brl(sum(paid,'receita'))],['Despesas pagas',brl(sum(paid,'despesa'))],['Saldo do mês',brl(sum(paid,'receita')-sum(paid,'despesa'))],['A receber no mês',brl(sum(pending,'receita'))],['A pagar no mês',brl(sum(pending,'despesa'))]);
for(const [label,value] of stats){const d=el('div','','kpi');d.append(el('small',label),el('strong',String(value)));$('kpis').append(d);}
for(const c of clients)item($('clients'),c.nome,[c.contato,c.observacoes].filter(Boolean).join(' · ')||'Sem contato',[btn('Editar',()=>edit('client',c))]);
for(const e of monthEvents)item($('events'),br(e.data_evento)+' · '+e.titulo,e.horario.slice(0,5)+' · '+(labels[e.situacao]||e.situacao)+' · '+(e.local_evento||'Local a definir')+' · '+brl(e.valor_previsto),[btn('Editar',()=>edit('event',e)),...(own?[btn('Novo lançamento',()=>{clearForm('finance');$('financeForm').elements.evento_id.value=e.id;$('financeForm').elements.vencimento.value=e.data_evento;$('financeForm').scrollIntoView({behavior:'smooth',block:'center'});})]:[])]);
for(const l of ledger.filter(x=>x.vencimento.startsWith(m)||x.liquidado_em?.startsWith(m)))item($('ledger'),l.descricao+' · '+brl(l.valor),(l.tipo==='receita'?'Receita':'Despesa')+' · Vencimento '+br(l.vencimento)+(l.liquidado_em?' · Liquidado em '+br(l.liquidado_em):' · Pendente'),[btn('Editar',()=>edit('finance',l))]);
for(const [id,label] of [['clients','Nenhum cliente cadastrado.'],['events','Nenhum evento neste mês.'],['ledger','Nenhum lançamento neste mês.']])if(!$(id).children.length)$(id).append(el('p',label,'muted'));
}
async function operation(e,fn){e?.preventDefault();if(busy)return;busy=true;const b=e?.submitter;if(b)b.disabled=true;try{await fn()}catch(err){fail(err)}finally{busy=false;if(b)b.disabled=false}}
$('emailForm').onsubmit=e=>operation(e,async()=>{const email=e.target.elements.email.value.trim();check(await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false}}));$('otpForm').hidden=false;say('Confira o código recebido.');});
$('otpForm').onsubmit=e=>operation(e,async()=>{check(await sb.auth.verifyOtp({email:$('emailForm').elements.email.value.trim(),token:e.target.elements.otp.value.trim(),type:'email'}));e.target.reset();await auth();});
$('companyForm').onsubmit=e=>operation(e,async()=>{if(!canCreate)throw Error('Apenas administradores autorizados podem criar empresas.');const d=Object.fromEntries(new FormData(e.target));const r=check(await sb.from('hs_empresas').insert({nome:d.nome.trim(),segmento:d.segmento}).select('id').single());e.target.reset();await loadCompanies(r.id);});
const types={client:'hs_clientes',event:'hs_eventos',finance:'hs_financeiro'};
for(const [type,table] of Object.entries(types)){
 const f=$(type+'Form');$('cancel'+type[0].toUpperCase()+type.slice(1)).onclick=()=>clearForm(type);
 f.onsubmit=e=>operation(e,async()=>{if(!company||!user)throw Error('Selecione uma empresa.');const id=company.id,n=generation,d=Object.fromEntries(new FormData(f));for(const k of Object.keys(d))d[k]=String(d[k]).trim();
 if(type==='event'){d.cliente_id=d.cliente_id||null;d.duracao_minutos=Number(d.duracao_minutos);d.valor_previsto=Number(d.valor_previsto);}
 if(type==='finance'){d.evento_id=d.evento_id||null;d.liquidado_em=d.liquidado_em||null;d.valor=Number(d.valor);if(d.liquidado_em&&d.liquidado_em>day())throw Error('Data de pagamento não pode estar no futuro.');}
 let q=editing[type]?sb.from(table).update(d).eq('id',editing[type]).eq('empresa_id',id):sb.from(table).insert({...d,empresa_id:id});check(await q.select('id').single());if(n!==generation||company?.id!==id)return;clearForm(type);await choose();say('Registro salvo na empresa '+company.nome+'.');});
}
$('company').onchange=()=>choose().catch(fail);$('month').onchange=()=>{if(company&&!$('tenant').hidden){if(Object.values(editing).some(Boolean)){say('Cancele ou salve a edição antes de trocar o mês.');return;}render();}};
$('refresh').onclick=()=>choose().catch(fail);$('logout').onclick=async()=>{reset();await sb.auth.signOut();say('Sessão encerrada.');};
sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){reset();say('Sessão encerrada.');}});
auth().catch(fail);
