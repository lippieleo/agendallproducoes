import { createClient } from "https://esm.sh/@supabase/supabase-js@2.58.0";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const states=["Novo","Contatado","Negociando","Proposta enviada","Fechado","Arquivado"];
const clean=(v:unknown,max=180)=>typeof v==="string"?v.trim().slice(0,max):"";
const date=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:null;
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return json({error:"Método inválido."},405);
 try {
  const token=req.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token)return json({error:"Entre no painel."},401);
  const url=Deno.env.get("SUPABASE_URL")!;
  const pub=Deno.env.get("SUPABASE_ANON_KEY")||"sb_publishable_2ALYNwAtD2DtRHN66Q055w__tpP-oid";
  const svc=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!svc)return json({error:"Serviço não configurado."},503);
  const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await auth.auth.getUser(token);
  if(authError||!user)return json({error:"Sessão inválida."},401);
  const db=createClient(url,svc,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:profile,error:profileError}=await db.from("integrantes").select("administrador,ativo").eq("id",user.id).maybeSingle();
  if(profileError||!profile?.ativo||!profile?.administrador)return json({error:"Acesso exclusivo dos gestores ativos."},403);
  const body=await req.json();
  const key=Deno.env.get("OPENAI_API_KEY");
  const action=body.action;
  if(action==="list"){
   const {data,error}=await db.from("agente_comercial_leads").select("*").order("updated_at",{ascending:false}).limit(1000);
   if(error)throw error;
   return json({leads:data,ai:!!key});
  }
  if(action==="save"){
   const item=body.lead||{};
   const nome=clean(item.nome);if(!nome)return json({error:"Informe o contratante."},400);
   const status=states.includes(item.status)?item.status:"Novo";
   const source=clean(item.fonte,1000);
   if(source&&!/^https?:\/\//i.test(source))return json({error:"A fonte deve ser um link HTTP ou HTTPS."},400);
   const values={nome,cidade:clean(item.cidade),categoria:clean(item.categoria),contato:clean(item.contato,400),fonte:source,data_evento:date(item.data_evento),retorno:date(item.retorno),status,observacoes:clean(item.observacoes,5000),updated_at:new Date().toISOString()};
   const q=item.id?db.from("agente_comercial_leads").update(values).eq("id",item.id):db.from("agente_comercial_leads").insert({...values,criado_por:user.id});
   const {data,error}=await q.select().single();if(error)throw error;return json({lead:data});
  }
  if(action==="agenda"){
   const d=date(body.date);if(!d)return json({error:"Informe uma data."},400);
   const {data,error}=await db.from("agenda_publica").select("date,city,venue,time").eq("date",d);
   if(error)throw error;return json({shows:data});
  }
  if(action==="search"||action==="draft"){
   if(!key)return json({error:"IA ainda não ativada: configure OPENAI_API_KEY nos Secrets do Supabase."},503);
   const input=action==="search"?("Pesquise na web oportunidades reais de contratação de shows sertanejos da dupla Lippi & Léo, de Mococa/SP. Região: "+clean(body.region,180)+". Segmento: "+clean(body.category,180)+". Período: "+clean(body.period,120)+". Liste até 6 organizações ou eventos, cidade/UF, data quando confirmada, contato comercial institucional publicado quando houver, URL fonte e motivo da oportunidade. Priorize sites oficiais e evidência atual. Diferencie eventos confirmados de oportunidades recorrentes, não afirme que estão contratando sem evidência, não invente nomes, contatos, datas ou distâncias. Não colete contatos pessoais. Responda em português."):
   ("Escreva uma única mensagem comercial curta e cordial para apresentar Lippi & Léo, dupla sertaneja de Mococa/SP, ao seguinte contratante: "+clean(body.context,900)+". Site https://lippieleo.com.br/ . Pergunte se aceita receber proposta. Não invente cachês, datas, disponibilidade ou fatos; não prometa contratação. Responda apenas com a mensagem.");
   const payload={model:Deno.env.get("OPENAI_MODEL")||"gpt-4.1-mini",input,store:false,max_output_tokens:1800,...(action==="search"?{tools:[{type:"web_search"}],tool_choice:"required"}:{})};
   const res=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(90000)});
   if(!res.ok)return json({error:"OpenAI não respondeu corretamente (HTTP "+res.status+"). Verifique chave, crédito e modelo."},502);
   const out=await res.json();
   const parts=(out.output||[]).flatMap((o:any)=>o.type==="message"?o.content||[]:[]).filter((c:any)=>c.type==="output_text");
   const result=parts.map((c:any)=>c.text).join("\n");
   const sources=parts.flatMap((c:any)=>c.annotations||[]).filter((a:any)=>a.type==="url_citation"&&/^https?:\/\//i.test(a.url||"")).map((a:any)=>({url:a.url,title:a.title||a.url}));
   if(!result)return json({error:"A IA não retornou texto. Tente novamente."},502);
   return json({text:result,sources:[...new Map(sources.map((s:any)=>[s.url,s])).values()]});
  }
  return json({error:"Ação desconhecida."},400);
 }catch(err){console.error("agente-comercial",err instanceof Error?err.message:"falha");return json({error:"Não foi possível concluir a operação."},500);}
});