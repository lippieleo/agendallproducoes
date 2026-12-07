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
function buildPdf(doc,month,groups,general){
 const title=general?'Relatório mensal da equipe':'Demonstrativo mensal de pagamentos';
 const sum=groups.reduce((n,g)=>n+Math.round(total(g.pagamentos)*100),0)/100;
 let y=0;
 function header(){doc.setFillColor(30,30,30);doc.rect(0,0,210,32,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(17);doc.text('Lippi & Léo',14,13);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text('F&L Produções Artísticas  |  Homespace',14,21);doc.setTextColor(35,35,35);doc.setFontSize(14);doc.setFont('helvetica','bold');doc.text(title,14,43);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text('Competência: '+monthLabel(month),14,50);y=59;}
 function need(h){if(y+h>270){doc.addPage();header();}}
 function groupHeading(g){doc.setFont('helvetica','bold');doc.setFontSize(12);const lines=doc.splitTextToSize(g.nome,180);need(lines.length*5+15);doc.text(lines,14,y);y+=lines.length*5;doc.setFontSize(10);doc.text('Total recebido: '+money(total(g.pagamentos)),14,y);y+=7;}
 function tableHeader(){need(10);doc.setFillColor(235,235,235);doc.rect(14,y,182,8,'F');doc.setFontSize(9);doc.setFont('helvetica','bold');doc.text('Pagamento',16,y+5);doc.text('Data do show',45,y+5);doc.text('Evento',76,y+5);doc.text('Valor',194,y+5,{align:'right'});y+=9;}
 header();doc.setFillColor(248,240,242);doc.rect(14,y,182,16,'F');doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text((general?'Total da equipe: ':'Total recebido: ')+money(sum),19,y+10);y+=24;
 if(general){doc.setFontSize(11);doc.text('Resumo por músico',14,y);y+=8;for(const g of groups){doc.setFontSize(10);doc.setFont('helvetica','normal');const lines=doc.splitTextToSize(g.nome,130);const h=lines.length*5+3;need(h);doc.text(lines,14,y);doc.text(money(total(g.pagamentos)),196,y,{align:'right'});y+=h;}y+=6;}
 for(const g of groups){need(30);groupHeading(g);const rows=[...g.pagamentos].sort((a,b)=>a.data.localeCompare(b.data));if(!rows.length){doc.setFont('helvetica','normal');doc.text('Nenhum pagamento registrado.',14,y);y+=12;continue;}tableHeader();for(const x of rows){doc.setFont('helvetica','normal');doc.setFontSize(9);const lines=doc.splitTextToSize(String(x.show||'—'),82);const h=Math.max(8,lines.length*4+4);if(y+h>270){doc.addPage();header();groupHeading(g);tableHeader();doc.setFont('helvetica','normal');doc.setFontSize(9);}doc.text(date(x.data),16,y+4);doc.text(date(x.data_show),45,y+4);doc.text(lines,76,y+4);doc.text(money(x.valor),194,y+4,{align:'right'});doc.setDrawColor(220,220,220);doc.line(14,y+h,196,y+h);y+=h;}y+=12;}
 const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(8);doc.setFont('helvetica','normal');doc.setTextColor(100,100,100);doc.text('Demonstrativo de pagamentos registrados. Não é folha salarial nem comprovante bancário.',14,282,{maxWidth:170});doc.text(i+' / '+pages,196,290,{align:'right'});}
 return doc;
}
async function downloadPdf(month,groups,general=false){
 const {jsPDF}=await import('https://esm.sh/jspdf@4.2.1');
 const doc=buildPdf(new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),month,groups,general);
 const name=(general?'equipe':groups[0].nome).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'');
 doc.save('demonstrativo-'+name+'-'+month+'.pdf');
}
function pdfButton(label,month,groups,general,status){const b=button(label,async()=>{b.disabled=true;try{await downloadPdf(month,groups,general);}catch(e){status.textContent='Não foi possível gerar o PDF. Tente novamente ou use Imprimir.';}finally{b.disabled=false}});return b;}
function printReport(name,month,rows){
 $('team-print')?.remove();const root=make('section');root.id='team-print';root.append(make('h1','Lippi & Léo — F&L Produções Artísticas'),make('h2','Demonstrativo mensal de pagamentos'),make('h3',name),make('p','Competência: '+monthLabel(month)),make('h3','Total recebido: '+money(total(rows))),report(name,month,rows));document.body.append(root);document.body.classList.add('team-printing');
 const cleanup=()=>{root.remove();document.body.classList.remove('team-printing')};window.addEventListener('afterprint',cleanup,{once:true});try{window.print()}catch(e){cleanup();throw e}
}
export function initManagerTeam(sb,refreshExisting){
 const root=$('teamFinance'),month=$('teamMonth'),status=$('teamFinanceStatus'),list=$('teamFinanceList'),form=$('teamCreate'),links=$('teamLinks'),names=$('teamNames');let seq=0,active=false;
 month.value=monthNow();
 async function load(){const run=++seq;active=true;list.replaceChildren();links.replaceChildren();names.replaceChildren();status.textContent='Carregando…';try{const d=await api(sb,'overview',{month:month.value});if(run!==seq||!active)return;const selected=month.value;status.textContent='';const paid=d.relatorios.filter(x=>x.pagamentos.length);const metrics=make('div');metrics.className='team-metrics';metrics.append(metric('Total pago à equipe',money(d.relatorios.reduce((n,x)=>n+Math.round(total(x.pagamentos)*100),0)/100)),metric('Músicos com pagamentos',String(paid.length)));list.append(metrics);if(d.relatorios.length){const all=pdfButton('Gerar PDF geral da equipe',selected,d.relatorios,true,status);all.className='team-pdf-all';list.append(all);}
 for(const n of d.nomes){const option=make('option');option.value=n;names.append(option);}
 for(const m of d.musicos){const row=make('div');row.className='team-link-row';row.append(make('strong',m.nome),make('p',m.favorecido?'Vinculado: '+m.favorecido:'Sem vínculo financeiro'));if(!m.favorecido){const inp=make('input');inp.placeholder='Nome exato no financeiro';inp.setAttribute('list','teamNames');inp.maxLength=200;const b=button('Vincular',async()=>{const value=inp.value.trim();if(!value||!confirm('Vincular '+m.nome+' a '+value+'? Confira a identidade: esse músico verá os pagamentos deste favorecido.'))return;b.disabled=true;try{await api(sb,'link',{id:m.id,favorecido:value});await load()}catch(e){status.textContent=e.message;b.disabled=false}});row.append(inp,b);}links.append(row);}
 for(const x of d.relatorios){const card=make('article');card.className='team-person';const head=make('div');head.className='team-person-head';const info=make('div');info.append(make('strong',x.nome),make('p',x.pagamentos.length+' pagamento(s)'));const amount=make('strong',money(total(x.pagamentos)));amount.className='team-amount';head.append(info,amount);const actions=make('div');actions.className='team-actions';actions.append(pdfButton('Gerar PDF',selected,[x],false,status),button('Imprimir',()=>printReport(x.nome,selected,x.pagamentos)));const box=make('details');box.className='team-report-box';box.append(make('summary','Ver pagamentos detalhados'),report(x.nome,selected,x.pagamentos));card.append(head,actions,box);list.append(card);}
 if(!d.relatorios.length)list.append(make('p','Nenhum músico com pagamentos registrados ou vínculo financeiro.'));
 }catch(e){if(run===seq&&active)status.textContent=e.message}}
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button');const d=Object.fromEntries(new FormData(form));if(!confirm('Cadastrar '+d.nome+' com acesso aos pagamentos de '+d.favorecido+'? Confira o e-mail e o vínculo.'))return;b.disabled=true;try{await api(sb,'create',d);form.reset();await refreshExisting();await load();status.textContent='Músico cadastrado. Envie o link da agenda para ele entrar com o e-mail cadastrado.';}catch(e){status.textContent=e.message}finally{b.disabled=false}};
 $('teamRefreshFinance').onclick=load;month.onchange=load;
 return {load,clear(){active=false;seq++;list.replaceChildren();links.replaceChildren();names.replaceChildren();form.reset();status.textContent='';root.open=false;}};
}
export function initMusicianTeam(sb){
 const month=$('myPayMonth'),status=$('myPayStatus'),root=$('myPayRows'),print=$('myPayPrint');let seq=0,current=null;const fallback=$('myPayPrintFallback');
 month.value=monthNow();async function load(){const run=++seq;current=null;print.disabled=true;if(fallback)fallback.disabled=true;root.replaceChildren();status.textContent='Carregando…';try{const selected=month.value,d=await api(sb,'me',{month:selected});if(run!==seq)return;if(!d.linked){status.textContent='Solicite à produção o vínculo com seu cadastro financeiro.';return;}status.textContent='';current={name:d.nome,month:selected,rows:d.pagamentos};const metrics=make('div');metrics.className='team-metrics';metrics.append(metric('Total recebido',money(total(d.pagamentos))),metric('Pagamentos',String(d.pagamentos.length)));root.append(metrics,report(d.nome,selected,d.pagamentos));print.disabled=false;if(fallback)fallback.disabled=false;}catch(e){if(run===seq)status.textContent=e.message}}
 month.onchange=load;$('myPayRefresh').onclick=load;print.onclick=async()=>{if(!current)return;const data=current;print.disabled=true;try{await downloadPdf(data.month,[{nome:data.name,pagamentos:data.rows}]);}catch(e){status.textContent='Não foi possível gerar o PDF. Use a opção Imprimir.';}finally{if(current===data)print.disabled=false}};if(fallback)fallback.onclick=()=>{if(current)printReport(current.name,current.month,current.rows)};
 return {load,clear(){seq++;current=null;root.replaceChildren();status.textContent='';print.disabled=true;if(fallback)fallback.disabled=true;}};
}
