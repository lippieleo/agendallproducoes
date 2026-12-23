/* Conta única do orçamento, usada no Orçamento Inteligente e nas Aprovações.
   Os valores ficam somente na configuração privada do banco: nunca escreva cachês ou margens neste arquivo público. */
export const TIPOS=[['bar','Barzinho'],['party','Festa particular'],['wedding','Casamento'],['corporate','Corporativo'],['big','Evento grande (prefeitura, rodeio, festival)']];
const PEDIDOS={'Bar ou pub':'bar','Casa de show':'bar','Aniversário':'party','Festa particular':'party','Formatura':'party','Festa de 15 anos':'party','Casamento':'wedding','Evento corporativo':'corporate','Confraternização':'corporate','Inauguração':'corporate','Rodeio':'big','Feira agropecuária':'big','Festa de prefeitura':'big','Festival':'big'};
export const tipoDoPedido=t=>PEDIDOS[t]||'';
export const round=n=>Math.round(n*100)/100;
const TEMPO={bar:0,festa:0,premium:0,grande:0,noturno:0,inclusas:6,antes:2,desmontagem:1,velocidade:70};
export const completar=c=>c&&typeof c==='object'?{tecnico:0,roadie:0,...c,festa:{...c.bar,...c.festa},margem:{bar:0,festa:0,...c.margem},grande:{minimo:0,ideal:0,...c.grande},tempo:{...TEMPO,...c.tempo}}:c;
export const CAMPOS=[['origem','Cidade de origem','text'],['consumo','Consumo (km/l)'],['gasolina','Gasolina (R$/l)'],['bar.lippi','Bar · Lippi'],['bar.leo','Bar · Léo'],['bar.andre','Bar · André'],['festa.lippi','Festa · Lippi'],['festa.leo','Festa · Léo'],['festa.andre','Festa · André'],['premium.lippi','Premium · Lippi'],['premium.leo','Premium · Léo'],['premium.andre','Premium · André'],['sanfona','Sanfoneiro'],['baixo','Baixista'],['video','Cinegrafista'],['tecnico','Técnico de som'],['roadie','Roadie'],['margem.bar','Barzinho · margem da empresa sobre os cachês (%)'],['margem.festa','Festa · margem da empresa sobre os cachês (%)'],['descontoGrande','Desconto por cantor · show grande'],['casamentoMinimo','Premium · mínimo comercial sem sanfona'],['casamentoIdeal','Premium · ideal comercial sem sanfona'],['grande.minimo','Evento grande · mínimo com banda completa'],['grande.ideal','Evento grande · ideal com banda completa'],['arredondamento','Arredondamento comercial (R$)'],['tempo.bar','Tempo · barzinho: hora extra, em % da hora do cachê'],['tempo.festa','Tempo · festa: hora extra, em % da hora do cachê'],['tempo.premium','Tempo · casamento e corporativo: hora extra, em % da hora do cachê'],['tempo.grande','Tempo · evento grande: hora extra, em % da hora do cachê'],['tempo.noturno','Tempo · adicional noturno das 22h às 5h, em % (0 = não cobrar)'],['tempo.inclusas','Tempo · horas fora de casa já incluídas no cachê'],['tempo.antes','Tempo · chegar antes do show (horas)'],['tempo.desmontagem','Tempo · desmontagem (horas)'],['tempo.velocidade','Tempo · velocidade média na estrada (km/h)']];
export const pegar=(o,k)=>k.split('.').reduce((a,b)=>a?.[b],o);
export function valida(c){return c&&typeof c.origem==='string'&&c.origem.trim().length>=4&&c.origem.length<=180&&CAMPOS.filter(f=>f[2]!=='text').every(([k])=>typeof pegar(c,k)==='number'&&Number.isFinite(pegar(c,k))&&pegar(c,k)>=0&&pegar(c,k)<=1000000)&&c.consumo>0&&c.gasolina>0&&c.arredondamento>0&&c.tempo.velocidade>0&&c.tempo.inclusas>0&&['bar','festa','premium','grande'].every(k=>c.tempo[k]<=300)&&c.margem.bar<=300&&c.margem.festa<=300&&c.tempo.noturno<=100&&c.tempo.antes<=24&&c.tempo.desmontagem<=24&&c.casamentoIdeal>=c.casamentoMinimo&&c.grande.ideal>=c.grande.minimo&&c.descontoGrande<=Math.min(c.bar.lippi,c.bar.leo,c.festa.lippi,c.festa.leo,c.premium.lippi,c.premium.leo);}
/* Formação usual de cada tipo de evento. */
export const formacaoPadrao=t=>({baixo:['wedding','corporate','big'].includes(t),sanfona:t==='big',video:['wedding','corporate'].includes(t),tecnico:t==='big',roadie:t==='big'});
export function nomeFormacao(t,f){
 if(t==='big')return f.baixo&&f.sanfona?'Banda completa':'Banda (bateria'+(f.baixo?', baixo':'')+(f.sanfona?', sanfona':'')+')';
 const n=['wedding','corporate'].includes(t)?(f.baixo?'Bateria, baixo e VS':'Bateria e VS'):'Trio acústico'+(f.baixo?' + baixo':'');return n+(f.sanfona?' + sanfona':'');
}
/* Cidades: "Conchal, SP", "Conchal - SP", "Conchal/SP" ou "Conchal SP". */
const UFS=new Set('ac al ap am ba ce df es go ma mt ms mg pa pb pr pe pi rj rn rs ro rr sc sp se to'.split(' '));
export const partes=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().split(/\s*[,\/-]\s*|\s+(?=[a-z]{2}$)/).filter(Boolean);
export const temUF=v=>{const p=partes(v);return p.length>1&&UFS.has(p[p.length-1])};
export const ehOrigem=(v,origem)=>{const o=partes(origem),p=partes(v);return p.length>0&&p[0]===o[0]&&(p.length===1||p[p.length-1]===(o.find(x=>UFS.has(x))||p[p.length-1]))};
export const estimar=(cfg,km)=>Math.round(km/cfg.tempo.velocidade*60);
/* Tempo fora de casa, em minutos. */
export function calcularTempo(cfg,o){
 const t=cfg.tempo,ida=o.minIda??estimar(cfg,o.km1),volta=o.minVolta??estimar(cfg,o.km2),antes=(o.antes??t.antes)*60,show=(o.duracao??3)*60,fim=(o.desmontagem??t.desmontagem)*60,total=ida+antes+show+fim+volta;
 if(!Number.isFinite(total)||!(show>0)||[ida,antes,fim,volta].some(x=>x<0))return null;
 const pct=t[{bar:'bar',party:'festa',big:'grande'}[o.tipo]||'premium'],extra=Math.max(0,total/60-t.inclusas),h=o.hora||'';let noite=0;
 if(extra&&/^\d\d:\d\d$/.test(h)){const saida=Number(h.slice(0,2))*60+Number(h.slice(3))-antes-ida,fimDia=saida+total,ini=saida+t.inclusas*60;for(let d=Math.floor(ini/1440)-1;d<=fimDia/1440;d++)noite+=Math.max(0,Math.min(fimDia,d*1440+1740)-Math.max(ini,d*1440+1320))/60;}
 return {ida,antes,show,fim,volta,total,extra,noite,semHora:!h,pct,fator:(extra+noite*t.noturno/100)*pct/100};
}
/* o: tipo, formacao, desconto, local, km1, km2, pedagio, minIda, minVolta, antes, duracao, desmontagem, hora */
export function calcular(cfg,o){
 const f=o.formacao,premium=['wedding','corporate'].includes(o.tipo),festa=o.tipo==='party',grande=o.tipo==='big',base=premium||grande?cfg.premium:festa?cfg.festa:cfg.bar,disc=o.desconto?cfg.descontoGrande:0;
 const pessoas=[['Lippi',base.lippi-disc],['Léo',base.leo-disc],['André',base.andre],f.baixo&&['Baixista',cfg.baixo],f.sanfona&&['Sanfoneiro',cfg.sanfona],f.video&&['Cinegrafista',cfg.video],f.tecnico&&['Técnico de som',cfg.tecnico],f.roadie&&['Roadie',cfg.roadie]].filter(Boolean).map(([nome,cache])=>({nome,cache,tempo:0}));
 const km1=o.local?0:o.km1,km2=o.local?0:o.km2,pedagio=o.local?0:o.pedagio;
 if(![km1,km2,pedagio].every(n=>Number.isFinite(n)&&n>=0)||km1>10000||km2>10000||pedagio>100000||(!o.local&&km1+km2===0))return {erro:'Informe os quilômetros de ida e volta e os pedágios (zero se não houver), ou marque evento local.',pessoas};
 if(grande&&!cfg.grande.ideal)return {erro:'Defina os valores de evento grande na configuração do Orçamento Inteligente.',pessoas};
 let tempo=null,tempoCusto=0;
 if(!o.local){tempo=calcularTempo(cfg,{...o,km1,km2});if(!tempo)return {erro:'Confira os campos de tempo de trabalho.',pessoas,erroTempo:true};for(const p of pessoas){p.tempo=Math.round(p.cache/cfg.tempo.inclusas*tempo.fator);tempoCusto=round(tempoCusto+p.tempo);}}
 const soma=pessoas.reduce((s,p)=>s+p.cache,0),combustivel=round((km1+km2)/cfg.consumo*cfg.gasolina),viagem=round(combustivel+pedagio),custo=round(soma+viagem+tempoCusto),fora=viagem+tempoCusto;
 const adicional=premium?(f.sanfona?cfg.sanfona:0)+(f.tecnico?cfg.tecnico:0)+(f.roadie?cfg.roadie:0):grande&&f.video?cfg.video:0,margem=premium||grande?0:round(soma*(festa?cfg.margem.festa:cfg.margem.bar)/100);
 const piso=premium?cfg.casamentoMinimo+adicional+fora:grande?cfg.grande.minimo+adicional+fora:custo,alvo=premium?cfg.casamentoIdeal+adicional+fora:grande?cfg.grande.ideal+adicional+fora:custo+margem;
 const minimo=round(Math.max(custo,piso)),ideal=round(Math.ceil(Math.max(minimo,alvo)/cfg.arredondamento)*cfg.arredondamento);
 return {pessoas,tempo,tempoCusto,km:round(km1+km2),combustivel,pedagio,viagem,custo,margem,minimo,ideal,formacao:nomeFormacao(o.tipo,f)};
}
export async function carregarConfig(sb){const r=await sb.from('orcamento_inteligente_config').select('dados,atualizado_em').eq('id',1).single(),dados=completar(r.data?.dados);if(r.error||!valida(dados))throw Error('Configuração do orçamento indisponível ou inválida.');return {...r.data,dados};}
export async function consultarServico(sb,corpo){const {data:s}=await sb.auth.getSession();if(!s.session)throw Error('Sessão encerrada.');const r=await fetch('https://zcfudytghjsosnpkmgzv.supabase.co/functions/v1/orcamento-inteligente-rotas',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.session.access_token,apikey:'sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid'},body:JSON.stringify(corpo),cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Consulta indisponível.');return d;}
