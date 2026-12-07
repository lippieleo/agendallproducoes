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
 const table=make('table'),thead=make('thead'),tr=make('tr');for(const label of ['Pagamento','Data do show','Evento','Valor'])tr.append(make('th',label));thead.append(tr);table.append(thead);const body=make('tbody');
 for(const x of [...rows].sort((a,b)=>a.data.localeCompare(b.data))){const row=make('tr');for(const [i,v] of [date(x.data),date(x.data_show),x.show,money(x.valor)].entries()){const td=make('td',v);td.dataset.label=['Pagamento','Data do show','Evento','Valor'][i];row.append(td);}body.append(row);}table.append(body);if(rows.length)root.append(table);else root.append(make('p','Nenhum pagamento registrado neste mês.'));
 const note=make('p','Pagamentos registrados pela data de recebimento. Não é folha salarial nem comprovante bancário.');note.className='team-report-note';root.append(note);
 return root;
}
function metric(label,value){const el=make('div');el.className='team-metric';el.append(make('small',label),make('strong',value));return el;}
function monthLabel(month){return new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});}
function saveSigned(data,month,name,tab){
 if(typeof data.pdf_base64!=='string'||!data.pdf_base64.startsWith('JVBERi0'))throw Error('PDF assinado inválido.');
 const bytes=Uint8Array.from(atob(data.pdf_base64),x=>x.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 if(tab&&!tab.closed){tab.location.href=url;setTimeout(()=>URL.revokeObjectURL(url),300000);return;}
 const a=make('a');a.href=url;a.download='demonstrativo-assinado-'+String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-')+'-'+month+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function pdfButton(sb,label,month,groups,general,status,print=false){const b=button(label,async()=>{if(!confirm('Autoriza a inclusão da sua assinatura cadastrada neste demonstrativo de '+(general?'toda a equipe':groups[0].nome)+' — '+monthLabel(month)+'?'))return;b.disabled=true;const tab=print?window.open('about:blank','_blank'):null;if(tab)tab.opener=null;try{const d=await api(sb,'issue-signed',{month,general,nome:general?null:groups[0].nome,confirmed:true});saveSigned(d,month,general?'equipe':groups[0].nome,tab);status.textContent='PDF assinado emitido e registrado.';}catch(e){if(tab&&!tab.closed)tab.close();status.textContent=e.message;}finally{b.disabled=false}});return b;}
export function initManagerTeam(sb,refreshExisting){
 const root=$('teamFinance'),month=$('teamMonth'),status=$('teamFinanceStatus'),list=$('teamFinanceList'),form=$('teamCreate'),links=$('teamLinks'),names=$('teamNames');let seq=0,active=false;
 month.value=monthNow();
 async function load(){const run=++seq;active=true;list.replaceChildren();links.replaceChildren();names.replaceChildren();status.textContent='Carregando…';try{const d=await api(sb,'overview',{month:month.value});if(run!==seq||!active)return;const selected=month.value;status.textContent='';const paid=d.relatorios.filter(x=>x.pagamentos.length);const metrics=make('div');metrics.className='team-metrics';metrics.append(metric('Total pago à equipe',money(d.relatorios.reduce((n,x)=>n+Math.round(total(x.pagamentos)*100),0)/100)),metric('Músicos com pagamentos',String(paid.length)));list.append(metrics);if(d.relatorios.length){const all=pdfButton(sb,'Gerar PDF geral assinado',selected,d.relatorios,true,status);all.className='team-pdf-all';list.append(all);}
 for(const n of d.nomes){const option=make('option');option.value=n;names.append(option);}
 for(const m of d.musicos){const row=make('div');row.className='team-link-row';row.append(make('strong',m.nome),make('p',m.favorecido?'Vinculado: '+m.favorecido:'Sem vínculo financeiro'));if(!m.favorecido){const inp=make('input');inp.placeholder='Nome exato no financeiro';inp.setAttribute('list','teamNames');inp.maxLength=200;const b=button('Vincular',async()=>{const value=inp.value.trim();if(!value||!confirm('Vincular '+m.nome+' a '+value+'? Confira a identidade: esse músico verá os pagamentos deste favorecido.'))return;b.disabled=true;try{await api(sb,'link',{id:m.id,favorecido:value});await load()}catch(e){status.textContent=e.message;b.disabled=false}});row.append(inp,b);}links.append(row);}
 for(const x of d.relatorios){const card=make('article');card.className='team-person';const head=make('div');head.className='team-person-head';const info=make('div');info.append(make('strong',x.nome),make('p',x.pagamentos.length+' pagamento(s)'));const amount=make('strong',money(total(x.pagamentos)));amount.className='team-amount';head.append(info,amount);const actions=make('div');actions.className='team-actions';actions.append(pdfButton(sb,'Gerar PDF assinado',selected,[x],false,status),pdfButton(sb,'Imprimir',selected,[x],false,status,true));const box=make('details');box.className='team-report-box';box.append(make('summary','Ver pagamentos detalhados'),report(x.nome,selected,x.pagamentos));card.append(head,actions,box);list.append(card);}
 if(!d.relatorios.length)list.append(make('p','Nenhum músico com pagamentos registrados ou vínculo financeiro.'));
 }catch(e){if(run===seq&&active)status.textContent=e.message}}
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');const d=Object.fromEntries(new FormData(form));if(!confirm('Cadastrar '+d.nome+' com acesso aos pagamentos de '+d.favorecido+'? Confira o e-mail e o vínculo.'))return;b.disabled=true;try{await api(sb,'create',d);form.reset();await refreshExisting();await load();status.textContent='Músico cadastrado. Envie o link da agenda para ele entrar com o e-mail cadastrado.';}catch(e){status.textContent=e.message}finally{b.disabled=false}};
 $('teamRefreshFinance').onclick=load;month.onchange=load;
 return {load,clear(){active=false;seq++;list.replaceChildren();links.replaceChildren();names.replaceChildren();form.reset();status.textContent='';root.open=false;}};
}
export function initMusicianTeam(sb){
 const month=$('myPayMonth'),status=$('myPayStatus'),root=$('myPayRows'),print=$('myPayPrint');let seq=0,current=null;const fallback=$('myPayPrintFallback');
 month.value=monthNow();async function load(){const run=++seq;current=null;print.disabled=true;if(fallback)fallback.disabled=true;root.replaceChildren();status.textContent='Carregando…';try{const selected=month.value,d=await api(sb,'me',{month:selected});if(run!==seq)return;if(!d.linked){status.textContent='Solicite à produção o vínculo com seu cadastro financeiro.';return;}status.textContent='';current={name:d.nome,month:selected,rows:d.pagamentos};const metrics=make('div');metrics.className='team-metrics';metrics.append(metric('Total recebido',money(total(d.pagamentos))),metric('Pagamentos',String(d.pagamentos.length)));root.append(metrics,report(d.nome,selected,d.pagamentos));print.disabled=false;if(fallback)fallback.disabled=false;}catch(e){if(run===seq)status.textContent=e.message}}
 month.onchange=load;$('myPayRefresh').onclick=load;async function retrieve(open){if(!current)return;const data=current,run=seq;print.disabled=true;if(fallback)fallback.disabled=true;const tab=open?window.open('about:blank','_blank'):null;if(tab)tab.opener=null;try{const d=await api(sb,'download-signed',{month:data.month});if(run!==seq||current!==data){if(tab&&!tab.closed)tab.close();return;}saveSigned(d,data.month,data.name,tab);status.textContent='Demonstrativo assinado pela produção.';}catch(e){if(tab&&!tab.closed)tab.close();if(run===seq)status.textContent=e.message;}finally{if(current===data){print.disabled=false;if(fallback)fallback.disabled=false;}}}print.onclick=()=>retrieve(false);if(fallback)fallback.onclick=()=>retrieve(true);
 return {load,clear(){seq++;current=null;root.replaceChildren();status.textContent='';print.disabled=true;if(fallback)fallback.disabled=true;}};
}
