import { randomUUID } from "node:crypto";
import { z } from "zod";
import { demoDb, readDemoJson, requireSameOrigin, sessionUser, type ServerUser } from "@/lib/server-demo-db";
import { projectCatalog } from "@/lib/project-catalog-server";
import { activeIndustry, publicProject } from "@/lib/server-projects";
import type { Project } from "@/lib/types";
import { calculatePrice, overlaps } from "@/lib/demo-pricing.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"no-store"};
const response = (body:object,status=200) => Response.json(body,{status,headers});
const trial = z.object({action:z.literal("trial")}).strict();
const add = z.object({action:z.literal("addRule"),scope:z.enum(["catalog","section","lot"]),target:z.string().min(1).max(100),kopecks:z.number().int().safe().nonnegative(),from:z.string().max(10),to:z.string().max(10)}).strict();
const disable = z.object({action:z.literal("disableRule"),id:z.string().uuid()}).strict();
const confirm = z.object({action:z.literal("confirm"),projectId:z.string().min(1).max(100),ruleId:z.string().uuid(),ruleVersion:z.number().int().positive()}).strict();
const payload = z.discriminatedUnion("action",[trial,add,disable,confirm]);
function transact<T>(fn:()=>T) { const db=demoDb(); db.exec("BEGIN IMMEDIATE"); try {const value=fn();db.exec("COMMIT");return value;}catch(error){db.exec("ROLLBACK");throw error;} }
function dayValid(value:string) { if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false; const date=new Date(value+"T00:00:00Z");return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value; }
function subscription(user:ServerUser) {
  const row=demoDb().prepare("SELECT investor_id,start_at,end_at,price_kopecks FROM catalog_subscriptions WHERE investor_id=?").get(user.id);
  return row ? {investorId:String(row.investor_id),start:String(row.start_at),end:String(row.end_at),priceKopecks:Number(row.price_kopecks),status:"test"} : null;
}
function active(user:ServerUser) {const sub=subscription(user);return Boolean(user.role==="investor" && sub && Date.parse(sub.start)<=Date.now() && Date.now()<Date.parse(sub.end));}
function rules() {
  return demoDb().prepare("SELECT r.*,u.name AS author,d.name AS disabled_name FROM catalog_price_rules r JOIN demo_users u ON u.id=r.author_id LEFT JOIN demo_users d ON d.id=r.disabled_by ORDER BY version").all().map(row=>({id:String(row.id),version:Number(row.version),scope:String(row.scope),target:String(row.target),kopecks:Number(row.kopecks),from:String(row.starts),to:String(row.ends),active:Boolean(row.active),author:String(row.author),createdAt:String(row.created_at),disabledBy:row.disabled_name ? String(row.disabled_name):undefined,disabledAt:row.disabled_at ? String(row.disabled_at):undefined}));
}
function findProject(id:string) {return publicProject(id); }
function getQuote(id:string) {const project=findProject(id);if(!project)throw Error("notFound");return calculatePrice(rules(),project.id,project.industry,new Date().toISOString().slice(0,10));}
function getOrder(user:ServerUser,id:string) {
 const row=demoDb().prepare("SELECT * FROM catalog_orders WHERE investor_id=? AND project_id=?").get(user.id,id);
 return row ? {id:row.id,investorId:row.investor_id,projectId:row.project_id,projectName:row.project_name,kopecks:row.kopecks,ruleId:row.rule_id,ruleVersion:row.rule_version,scope:row.scope,at:row.created_at,status:row.status}:null;
}
export async function GET(request:Request) {
 try {
  const user=sessionUser(request);if(!user)return response({error:"unauthorized"},401);
  const url=new URL(request.url), view=url.searchParams.get("view");
  if(view==="state") {
    if(user.role==="investor")return response({subscription:subscription(user),active:active(user),rules:[]});
    if(user.role==="admin")return response({subscription:null,active:false,rules:rules()});
    return response({error:"forbidden"},403);
  }
  if(view==="catalog") {
    if(user.role!=="admin" && !active(user))return response({error:"forbidden"},403);
    const id=url.searchParams.get("id");
    const result = await projectCatalog(id ? "/published?id=" + encodeURIComponent(id) : "/published");
    if (id || result.status !== 200) return response(result.data, result.status);
    const projects: Project[] = result.data.projects;
    return response({projects:user.role==="admin" ? projects.map(({id,name,industry})=>({id,name,industry})) : projects});
  }
  if(view==="quote") {
    if(!active(user))return response({error:"forbidden"},403);
    const id=url.searchParams.get("id") || ""; const quote=getQuote(id);
    return response({quote,order:getOrder(user,id)});
  }
  return response({error:"invalid"},400);
 }catch(error){if(error instanceof Error && error.message==="notFound")return response({error:"notFound"},404);return response({error:"unavailable"},503);}
}
export async function POST(request:Request) {
 if(!requireSameOrigin(request))return response({error:"origin"},403);
 try {
  const user=sessionUser(request);if(!user)return response({error:"unauthorized"},401);
  const parsed=payload.safeParse(await readDemoJson(request));if(!parsed.success)return response({error:"invalid"},400);
  const v=parsed.data;
  if(v.action==="trial") {
    if(user.role!=="investor")return response({error:"forbidden"},403);
    const sub=transact(()=>{const existing=subscription(user);if(existing)return existing;const start=new Date(),end=new Date(start);const day=end.getUTCDate();end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+1);const last=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();end.setUTCDate(Math.min(day,last));demoDb().prepare("INSERT INTO catalog_subscriptions VALUES (?,?,?,?)").run(user.id,start.toISOString(),end.toISOString(),10000);return subscription(user);});
    return response({subscription:sub,active:active(user)});
  }
  if(v.action==="addRule") {
    if(user.role!=="admin")return response({error:"forbidden"},403);
    if(!dayValid(v.from)||(v.to && (!dayValid(v.to)||v.to<v.from))||(v.scope==="catalog" && v.target!=="*"))return response({error:"invalid"},400);
    const rule=transact(()=>{if ((v.scope==="section" && !activeIndustry(v.target)) || (v.scope==="lot" && !findProject(v.target))) throw Error("invalid");const existing=rules();const candidate={...v,active:true};if(existing.some(item=>overlaps(item,candidate)))throw Error("overlap");const version=Math.max(0,...existing.map(item=>item.version))+1;const ruleId=randomUUID();demoDb().prepare("INSERT INTO catalog_price_rules (id,version,scope,target,kopecks,starts,ends,active,author_id,created_at) VALUES (?,?,?,?,?,?,?,1,?,?)").run(ruleId,version,v.scope,v.target,v.kopecks,v.from,v.to,user.id,new Date().toISOString());return rules().find(item=>item.id===ruleId);});
    return response({rule});
  }
  if(v.action==="disableRule") {
    if(user.role!=="admin")return response({error:"forbidden"},403);
    const result=demoDb().prepare("UPDATE catalog_price_rules SET active=0,disabled_by=?,disabled_at=? WHERE id=? AND active=1").run(user.id,new Date().toISOString(),v.id);
    if(Number(result.changes)!==1)return response({error:"notFound"},404);return response({ok:true});
  }
  if(!active(user))return response({error:"forbidden"},403);
  const order=transact(()=>{const project=findProject(v.projectId);if(!project)throw Error("notFound");const existing=getOrder(user,v.projectId);if(existing)return existing;const current=getQuote(v.projectId);if(!current || current.id!==v.ruleId || current.version!==v.ruleVersion)throw Error("changed");const orderId=randomUUID();demoDb().prepare("INSERT INTO catalog_orders VALUES (?,?,?,?,?,?,?,?,?,?)").run(orderId,user.id,project.id,project.name,current.kopecks,current.id,current.version,current.scope,new Date().toISOString(),"test-unpaid");return getOrder(user,v.projectId);});
  return response({order});
 } catch(error) {
   const message=error instanceof Error ? error.message : "unavailable";
   if(message==="overlap" || message==="changed") return response({error:message},409);
   if(message==="invalid") return response({error:message},400);
   if(message==="notFound") return response({error:message},404);
   if(message==="invalidBody" || message==="bodyTooLarge")return response({error:"invalid"},message==="bodyTooLarge"?413:400);
   return response({error:"unavailable"},503);
 }
}
