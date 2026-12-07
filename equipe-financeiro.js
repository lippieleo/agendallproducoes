const $=id=>document.getElementById(id);
const make=(tag,s)=>{const e=document.createElement(tag);if(s!==undefined)e.textContent=s;return e};
const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const total=rows=>rows.reduce((n,x)=>n+Math.round(Number(x.valor)*100),0)/100;
const monthNow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'}).formatToParts(new Date()).filter(x=>x.type==='year'||x.type==='month').map(x=>x.value).join('-');
const date=s=>s?String(s).split('-').reverse().join('/'):'—';
const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
async function api(sb,action,body={}){
 const {data:{session}}=await sb.auth.getSession();if(!session?.access_token)throw Error('Entre novamente.');
 const r=await fetch('https://zcfudytghjsosnpkmgzv.supabase.co/functions/v1/homespace-equipe',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,...body}),cache:'no-store'});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível concluir.');return d;
}
function report(name,month,rows){
 const root=make('div');root.className='team-report';
 root.append(make('h3',name),make('p','Competência de pagamento: '+month.split('-').reverse().join('/')),make('h3','Total recebido: '+money(total(rows))));
 const table=make('table'),thead=make('thead'),tr=make('tr');for(const label of ['Pagamento','Data do show','Evento','Valor'])tr.append(make('th',label));thead.append(tr);table.append(thead);const body=make('tbody');
 for(const x of [...rows].sort((a,b)=>a.data.localeCompare(b.data))){const row=make('tr');for(const v of [date(x.data),date(x.data_show),x.show,money(x.valor)])row.append(make('td',v));body.append(row);}table.append(body);root.append(table);
 if(!rows.length)root.append(make('p','Nenhum pagamento registrado neste mês.'));
 root.append(make('p','Demonstrativo dos pagamentos registrados pela produção, pela data de pagamento. Não é folha salarial nem comprovante bancário.'));
 return root;
}
function printReport(name,month,rows){
 $('team-print')?.remove();const root=make('section');root.id='team-print';root.append(make('h1','Lippi & Léo — F&L Produções Artísticas'),make('h2','Demonstrativo mensal de pagamentos'),report(name,month,rows));document.body.append(root);document.body.classList.add('team-printing');
 const cleanup=()=>{root.remove();document.body.classList.remove('team-printing')};window.addEventListener('afterprint',cleanup,{once:true});try{window.print()}catch(e){cleanup();throw e}
}
export function initManagerTeam(sb,refreshExisting){
 const root=$('teamFinance'),month=$('teamMonth'),status=$('teamFinanceStatus'),list=$('teamFinanceList'),form=$('teamCreate'),links=$('teamLinks'),names=$('teamNames');let seq=0,active=false;
 month.value=monthNow();
 async function load(){const run=++seq;active=true;list.replaceChildren();links.replaceChildren();names.replaceChildren();status.textContent='Carregando…';try{const d=await api(sb,'overview',{month:month.value});if(run!==seq||!active)return;const selected=month.value;status.textContent='Total pago aos músicos: '+money(d.relatorios.reduce((n,x)=>n+Math.round(total(x.pagamentos)*100),0)/100);
 for(const n of d.nomes){const option=make('option');option.value=n;names.append(option);}
 for(const m of d.musicos){const row=make('div');row.className='team-link-row';row.append(make('strong',m.nome),make('p',m.favorecido?'Vinculado: '+m.favorecido:'Sem vínculo financeiro'));if(!m.favorecido){const inp=make('input');inp.placeholder='Nome exato no financeiro';inp.setAttribute('list','teamNames');inp.maxLength=200;const b=button('Vincular',async()=>{const value=inp.value.trim();if(!value||!confirm('Vincular '+m.nome+' a '+value+'? Confira a identidade: esse músico verá os pagamentos deste favorecido.'))return;b.disabled=true;try{await api(sb,'link',{id:m.id,favorecido:value});await load()}catch(e){status.textContent=e.message;b.disabled=false}});row.append(inp,b);}links.append(row);}
 for(const x of d.relatorios){const box=make('details');box.className='team-report-box';box.append(make('summary',x.nome+' — '+money(total(x.pagamentos))),report(x.nome,selected,x.pagamentos),button('Imprimir / Salvar PDF',()=>printReport(x.nome,selected,x.pagamentos)));list.append(box);}
 if(!d.relatorios.length)list.append(make('p','Nenhum músico com pagamentos registrados ou vínculo financeiro.'));
 }catch(e){if(run===seq&&active)status.textContent=e.message}}
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');const d=Object.fromEntries(new FormData(form));if(!confirm('Cadastrar '+d.nome+' com acesso aos pagamentos de '+d.favorecido+'? Confira o e-mail e o vínculo.'))return;b.disabled=true;try{await api(sb,'create',d);form.reset();await refreshExisting();await load();status.textContent='Músico cadastrado. Envie o link da agenda para ele entrar com o e-mail cadastrado.';}catch(e){status.textContent=e.message}finally{b.disabled=false}};
 $('teamRefreshFinance').onclick=load;month.onchange=load;
 return {load,clear(){active=false;seq++;list.replaceChildren();links.replaceChildren();names.replaceChildren();form.reset();status.textContent='';root.open=false;}};
}
export function initMusicianTeam(sb){
 const month=$('myPayMonth'),status=$('myPayStatus'),root=$('myPayRows'),print=$('myPayPrint');let seq=0,current=null;
 month.value=monthNow();async function load(){const run=++seq;current=null;print.disabled=true;root.replaceChildren();status.textContent='Carregando…';try{const selected=month.value,d=await api(sb,'me',{month:selected});if(run!==seq)return;if(!d.linked){status.textContent='Solicite à produção o vínculo com seu cadastro financeiro.';return;}status.textContent='';current={name:d.nome,month:selected,rows:d.pagamentos};root.append(report(d.nome,selected,d.pagamentos));print.disabled=false;}catch(e){if(run===seq)status.textContent=e.message}}
 month.onchange=load;$('myPayRefresh').onclick=load;print.onclick=()=>{if(current)printReport(current.name,current.month,current.rows)};
 return {load,clear(){seq++;current=null;root.replaceChildren();status.textContent='';print.disabled=true;}};
}
