import { createClient } from "npm:@supabase/supabase-js@2.58.0";
const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function expiration(d:any){
 const m=String(d.issued||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 const days=Number(d.validity||30);
 if(!m||!Number.isInteger(days)||days<1||days>365)throw Error("Data ou validade inválida.");
 const start=Date.parse(m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0")+"T00:00:00-03:00");
 if(!Number.isFinite(start))throw Error("Data de emissão inválida.");
 return new Date(start+(days+1)*86400000).toISOString();
}
function proposal(d:any){
 const keys=["client","representative","event","city","venue","eventAddress","date","time","duration","issued","validity","deposit","depositWhen","balanceWhen","cancellation","notes","resp_Som","resp_Iluminação","resp_Alimentação","resp_Hospedagem","resp_Transporte"];
 const out:any={};for(const k of keys)out[k]=String(d[k]??"");
 out.issuer={};for(const k of ["artist","legal","tax","address","contact"])out.issuer[k]=String(d.issuer?.[k]??"");
 out.lines=(d.lines||[]).map((l:any)=>({name:String(l.name),price:Number(l.price),travel:Number(l.travel||0)}));
 if(!out.lines.length||out.lines.length>100||out.lines.some((l:any)=>!l.name||!Number.isFinite(l.price+l.travel)||l.price+l.travel<=0))throw Error("Formatos inválidos.");
 return out;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(req.method!=="POST")return reply({error:"Método inválido."},405);
 try{
  const raw=await req.text();if(raw.length>10000)return reply({error:"Solicitação inválida."},400);
  const b=JSON.parse(raw);const id=String(b.id||"");if(!uuid.test(id))return reply({error:"Link inválido."},404);
  const admin=b.action==="issue"||b.action==="revoke";
  let db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  if(admin){
   const auth=req.headers.get("Authorization")||"";
   if(!auth.startsWith("Bearer "))return reply({error:"Acesso administrativo necessário."},401);
   const userDb=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
   const u=await userDb.auth.getUser();if(u.error||!u.data.user)return reply({error:"Sessão inválida."},401);
   const a=await userDb.from("integrantes").select("administrador,ativo").eq("id",u.data.user.id).maybeSingle();
   if(a.error||!a.data?.administrador||!a.data?.ativo)return reply({error:"Acesso negado."},403);
   db=userDb;
  }else if(!["view","approve","reject"].includes(b.action)||!(/^[0-9a-f]{64}$/).test(String(b.token||"")))return reply({error:"Link inválido."},404);
  let query=db.from("central_documentos").select("id,status,dados,atualizado_em").eq("id",id).eq("tipo","orcamento").is("arquivado_em",null);
  if(!admin)query=query.eq("dados->quoteApproval->>hash",await hash(b.token));
  const q=await query.maybeSingle();
  if(q.error||!q.data)return reply({error:"Orçamento indisponível ou link inválido."},404);
  const r=q.data,d=r.dados,m=d.quoteApproval,now=new Date().toISOString();
  const save=async(next:any,status:string)=>{
   let u=db.from("central_documentos").update({dados:next,status,atualizado_em:now}).eq("id",id).eq("tipo","orcamento").eq("status",r.status).eq("atualizado_em",r.atualizado_em).is("arquivado_em",null);
   if(!admin)u=u.eq("dados->quoteApproval->>hash",m.hash);
   const v=await u.select("id").maybeSingle();return !v.error&&!!v.data;
  };
  if(b.action==="issue"){
   if(!["rascunho","enviado"].includes(r.status))return reply({error:"Orçamento já encerrado."},409);
   const expires=expiration(d);if(expires<=now)return reply({error:"Proposta vencida. Atualize a emissão antes de enviar."},409);
   proposal(d);
   const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
   const next={...d,quoteApproval:{hash:await hash(token),issuedAt:now,expires}};
   if(!await save(next,"enviado"))return reply({error:"O documento mudou. Atualize o histórico."},409);
   return reply({token,expires});
  }
  if(b.action==="revoke"){
   if(r.status!=="enviado"||!m?.hash)return reply({error:"Não há link pendente."},409);
   const next={...d};delete next.quoteApproval;
   if(!await save(next,"rascunho"))return reply({error:"O documento mudou. Atualize o histórico."},409);
   return reply({status:"rascunho"});
  }
  if(!m?.hash)return reply({error:"Link inválido."},404);
  if(m.respondedAt&&["aprovado","recusado"].includes(r.status))return reply({status:r.status,respondedAt:m.respondedAt});
  if(r.status!=="enviado"||m.expires<=now)return reply({error:"Link expirado ou cancelado."},410);
  const p=proposal(d);
  if(b.action==="view")return reply({status:r.status,proposal:p,expires:m.expires});
  const chosen=b.action==="approve"?b.chosen:null;
  if(b.action==="approve"&&(!Number.isInteger(chosen)||!p.lines[chosen]))return reply({error:"Escolha um formato."},400);
  if(b.confirm!==true)return reply({error:"Confirme sua decisão."},400);
  const reason=typeof b.reason==="string"?b.reason.trim().slice(0,500):"";
  const target=b.action==="approve"?"aprovado":"recusado";
  const next={...d,quoteApproval:{...m,respondedAt:now,chosen,reason:target==="recusado"?reason:"",method:"posse do link individual e confirmação"}};
  if(!await save(next,target))return reply({error:"Orçamento alterado ou resposta já registrada. Reabra o link."},409);
  return reply({status:target,respondedAt:now});
 }catch(e){return reply({error:"Não foi possível processar a solicitação. Confira os dados e tente novamente."},400);}
});