import { z } from "zod";
import { randomUUID } from "node:crypto";
import { demoDb, digest, queueOperatorNotice, readDemoJson, requireSameOrigin, sessionUser, type ServerUser } from "@/lib/server-demo-db";
import { hasCatalogAccess, publicProject } from "@/lib/server-projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"no-store"};
const key = z.string().uuid();
const id = z.string().min(1).max(80).regex(/^[A-Za-z0-9-]+$/);
const text = (max:number) => z.string().trim().max(max);
const create = z.object({action:z.literal("create"),operationKey:key,projectId:id,projectName:text(160).min(1),kind:z.enum(["materials","research"]),service:text(100).min(1),text:text(5000).min(1),city:text(200),plot:text(300),samplePrice:text(200),grade:text(200)}).strict();
const reply = z.object({action:z.literal("reply"),operationKey:key,id,text:text(5000).min(1)}).strict();
const grade = z.object({action:z.literal("grade"),operationKey:key,id,grade:text(200)}).strict();
const status = z.object({action:z.literal("status"),operationKey:key,id,status:z.enum(["Подана","На рассмотрении","Нужно уточнение","Выполнена","Закрыта без выполнения"])}).strict();
const payload = z.discriminatedUnion("action",[create,reply,grade,status]);
function response(data:object, code=200) {return Response.json(data,{status:code,headers});}
function transaction<T>(fn:()=>T) {const db=demoDb();db.exec("BEGIN IMMEDIATE");try {const result=fn();db.exec("COMMIT");return result;} catch(error){db.exec("ROLLBACK");throw error;}}
function authorized(user:ServerUser, requestId:string) {
  const row=demoDb().prepare("SELECT * FROM service_requests WHERE id=?").get(requestId);
  return row && (user.role === "admin" || (user.role === "investor" && row.investor_id === user.id)) ? row : null;
}
function render(row:Record<string,unknown>) {
  const db=demoDb(), rid=String(row.id);
  const messages=db.prepare("SELECT m.id,m.sender_id AS 'by',u.name,m.text,m.created_at AS at FROM request_messages m JOIN demo_users u ON u.id=m.sender_id WHERE m.request_id=? ORDER BY m.rowid").all(rid);
  const history=db.prepare("SELECT h.id,h.from_status AS fromStatus,h.to_status AS toStatus,h.created_at AS at,u.name FROM request_status_history h JOIN demo_users u ON u.id=h.actor_id WHERE h.request_id=? ORDER BY h.rowid").all(rid);
  return {id:rid,investorId:row.investor_id,investorName:row.investor_name,projectId:row.project_id,projectName:row.project_name,kind:row.kind,service:row.service,text:row.text,city:row.city,plot:row.plot,samplePrice:row.sample_price,grade:row.grade,status:row.status,at:row.created_at,updatedAt:row.updated_at,messages,history};
}
export function GET(request:Request) {
  try {
    const user=sessionUser(request); if(!user) return response({error:"unauthorized"},401);
    if(user.role!=="admin" && user.role!=="investor") return response({error:"forbidden"},403);
    const query=new URL(request.url).searchParams.get("id");
    const rows=query ? demoDb().prepare("SELECT r.*,u.name AS investor_name FROM service_requests r JOIN demo_users u ON u.id=r.investor_id WHERE r.id=? AND (?='admin' OR r.investor_id=?)").all(query,user.role,user.id) :
      demoDb().prepare("SELECT r.*,u.name AS investor_name FROM service_requests r JOIN demo_users u ON u.id=r.investor_id WHERE (?='admin' OR r.investor_id=?) ORDER BY r.rowid DESC").all(user.role,user.id);
    if(query && !rows.length) return response({error:"notFound"},404);
    return response({requests:rows.map(render)});
  } catch {return response({error:"unavailable"},503);}
}
export async function POST(request:Request) {
  if(!requireSameOrigin(request)) return response({error:"origin"},403);
  try {
    const user=sessionUser(request); if(!user) return response({error:"unauthorized"},401);
    if(user.role!=="admin" && user.role!=="investor") return response({error:"forbidden"},403);
    const parsed=payload.safeParse(await readDemoJson(request)); if(!parsed.success) return response({error:"invalid"},400);
    const value=parsed.data; const fingerprint=digest(JSON.stringify(value));
    const requestId=transaction(() => {
      const db=demoDb(), now=new Date().toISOString();
      if(value.action==="create") {
        if(user.role!=="investor" || !hasCatalogAccess(user)) throw Error("forbidden");
        const project=publicProject(value.projectId); if(!project) throw Error("notFound");
        const existing=db.prepare("SELECT id,fingerprint FROM service_requests WHERE investor_id=? AND operation_key=?").get(user.id,value.operationKey);
        if(existing) {if(existing.fingerprint!==fingerprint) throw Error("conflict");return String(existing.id);}
        const requestId=randomUUID();
        db.prepare("INSERT INTO service_requests (id,investor_id,project_id,project_name,kind,service,text,city,plot,sample_price,grade,status,created_at,operation_key,fingerprint,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(requestId,user.id,value.projectId,project.name,value.kind,value.service,value.text,value.city,value.plot,value.samplePrice,value.grade,"Подана",now,value.operationKey,fingerprint,now);
        db.prepare("INSERT INTO request_status_history VALUES (?,?,?,?,?,?)").run(randomUUID(),requestId,user.id,null,"Подана",now);
        queueOperatorNotice(db, requestId);
        return requestId;
      }
      if(!authorized(user,value.id)) throw Error("notFound");
      if((value.action==="grade" || value.action==="status") && user.role!=="admin") throw Error("forbidden");
      const old=db.prepare("SELECT fingerprint FROM request_actions WHERE request_id=? AND actor_id=? AND operation_key=?").get(value.id,user.id,value.operationKey);
      if(old){if(old.fingerprint!==fingerprint) throw Error("conflict");return value.id;}
      if (value.action === "reply") {
        db.prepare("INSERT INTO request_messages VALUES (?,?,?,?,?,?,?)").run(randomUUID(),value.id,user.id,value.text,now,value.operationKey,fingerprint);
        if (user.role === "investor") queueOperatorNotice(db, value.id, true);
      }
      if(value.action==="grade") db.prepare("UPDATE service_requests SET grade=? WHERE id=?").run(value.grade,value.id);
      if(value.action==="status") {
        const current=db.prepare("SELECT status FROM service_requests WHERE id=?").get(value.id);
        if(current?.status!==value.status){db.prepare("UPDATE service_requests SET status=? WHERE id=?").run(value.status,value.id);db.prepare("INSERT INTO request_status_history VALUES (?,?,?,?,?,?)").run(randomUUID(),value.id,user.id,String(current?.status),value.status,now);}
      }
      db.prepare("UPDATE service_requests SET updated_at=? WHERE id=?").run(now,value.id);
      db.prepare("INSERT INTO request_actions VALUES (?,?,?,?)").run(value.id,user.id,value.operationKey,fingerprint);
      return value.id;
    });
    return response({id:requestId});
  } catch(error) {
    const reason=error instanceof Error ? error.message : "unavailable";
    if(reason==="invalidBody" || reason==="bodyTooLarge") return response({error:"invalid"},reason==="bodyTooLarge" ? 413 : 400);
    if(reason==="notFound") return response({error:reason},404);
    if(reason==="forbidden") return response({error:reason},403);
    if(reason==="conflict") return response({error:reason},409);
    return response({error:"unavailable"},503);
  }
}
