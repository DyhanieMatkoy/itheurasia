import "server-only";
import { randomUUID } from "node:crypto";
import { demoDb, type ServerUser } from "./server-demo-db";
import { projectValidation, type ProjectFields } from "./project-rules";
import type { Locale, Project, ProjectStatus } from "./types";
export type Decision = "approved" | "changes" | "rejected";
export type Review = {decision:Decision;reason:string;at:string;by:string;revision:number;projectName:string};
export type RecordEntry = {project:Project;revision:number;reviews:Review[];deletedAt?:string;deletedBy?:string};
function transact<T>(fn:()=>T) {const db=demoDb();db.exec("BEGIN IMMEDIATE");try{const result=fn();db.exec("COMMIT");return result;}catch(error){db.exec("ROLLBACK");throw error;}}
function entry(row:Record<string,unknown>):RecordEntry {
 const reviews=demoDb().prepare("SELECT * FROM demo_project_reviews WHERE project_id=? ORDER BY rowid").all(String(row.id)).map(review=>({decision:review.decision as Decision,reason:String(review.reason),at:String(review.at),by:String(review.actor_name),revision:Number(review.revision),projectName:String(review.project_name)}));
 return {project:JSON.parse(String(row.project_json)) as Project,revision:Number(row.revision),reviews,deletedAt:row.deleted_at ? String(row.deleted_at):undefined,deletedBy:row.deleted_by ? String(row.deleted_by):undefined};
}
export function listOwnedProjects(user:ServerUser) {
 const db=demoDb();const rows=user.role==="admin" ? db.prepare("SELECT * FROM demo_projects ORDER BY rowid DESC").all() : user.role==="founder" ? db.prepare("SELECT * FROM demo_projects WHERE founder_id=? ORDER BY rowid DESC").all(user.id) : [];
 return rows.map(entry);
}
function publicProjection(raw: unknown): Project {
  const project = JSON.parse(String(raw)) as Project;
  const { moderationComment: _privateComment, ...visible } = project;
  return visible;
}
export function publicProjects() {return demoDb().prepare("SELECT project_json FROM demo_projects WHERE status='active' AND deleted_at IS NULL ORDER BY rowid DESC").all().map(row=>publicProjection(row.project_json));}
export function publicProject(id:string) {const row=demoDb().prepare("SELECT project_json FROM demo_projects WHERE id=? AND status='active' AND deleted_at IS NULL").get(id);return row ? publicProjection(row.project_json) : undefined;}
export function hasCatalogAccess(user:ServerUser) {if(user.role!=="investor")return false;const row=demoDb().prepare("SELECT start_at,end_at FROM catalog_subscriptions WHERE investor_id=?").get(user.id);return !!row && Date.parse(String(row.start_at))<=Date.now() && Date.now()<Date.parse(String(row.end_at));}
const description=(value:string):Record<Locale,string>=>({ru:value.trim(),en:value.trim(),kk:value.trim(),zh:value.trim()});
export function saveProject(user:ServerUser,id:string,revision:number|null,fields:ProjectFields,submit:boolean) {
 return transact(()=>{
  const db=demoDb();const current=db.prepare("SELECT * FROM demo_projects WHERE id=?").get(id);
  if(user.role!=="founder" || (current && (current.deleted_at || current.founder_id!==user.id || !["draft","changes"].includes(String(current.status)))) || (current ? Number(current.revision) : null)!==revision) throw Error("conflict");
  const invalid=submit ? projectValidation(fields) : fields.name.trim().length<3 ? "invalidName" : undefined;if(invalid)throw Error(invalid);
  const project:Project={...fields,id,name:fields.name.trim(),shortDesc:description(fields.shortDesc),longDesc:description(fields.longDesc),pitchDeckUrl:fields.pitchDeckUrl.trim(),status:submit?"review":"draft",founderId:user.id,founderName:user.name,submittedAt:new Date().toISOString(),raisedAmount:0,investorsCount:0,cover:"",team:[],milestones:[],docs:[]};
  const next=(current ? Number(current.revision):0)+1;
  if(current)db.prepare("UPDATE demo_projects SET status=?,revision=?,project_json=? WHERE id=?").run(project.status,next,JSON.stringify(project),id);
  else db.prepare("INSERT INTO demo_projects (id,founder_id,status,revision,project_json) VALUES (?,?,?,?,?)").run(id,user.id,project.status,next,JSON.stringify(project));
  return entry(db.prepare("SELECT * FROM demo_projects WHERE id=?").get(id)!);
 });
}
export function reviewProject(user:ServerUser,id:string,revision:number,decision:Decision,comment:string) {
 return transact(()=>{
  const db=demoDb(),current=db.prepare("SELECT * FROM demo_projects WHERE id=?").get(id);
  if(user.role!=="admin"||!current||current.deleted_at||current.status!=="review"||Number(current.revision)!==revision)throw Error("conflict");
  const reason=comment.trim();if(decision!=="approved"&&!reason)throw Error("reasonRequired");
  const project=JSON.parse(String(current.project_json)) as Project;
  const statuses:Record<Decision,ProjectStatus>={approved:"active",changes:"changes",rejected:"rejected"};project.status=statuses[decision];project.moderationComment=reason;
  db.prepare("UPDATE demo_projects SET status=?,project_json=? WHERE id=?").run(project.status,JSON.stringify(project),id);
  db.prepare("INSERT INTO demo_project_reviews VALUES (?,?,?,?,?,?,?,?,?)").run(randomUUID(),id,revision,decision,reason,user.id,user.name,new Date().toISOString(),project.name);
  return entry(db.prepare("SELECT * FROM demo_projects WHERE id=?").get(id)!);
 });
}
export function deleteProject(user:ServerUser,id:string,revision:number) {
 return transact(()=>{const db=demoDb(),row=db.prepare("SELECT * FROM demo_projects WHERE id=?").get(id);if(user.role!=="founder"||!row||row.deleted_at||row.founder_id!==user.id||Number(row.revision)!==revision)throw Error("conflict");db.prepare("UPDATE demo_projects SET deleted_at=?,deleted_by=? WHERE id=?").run(new Date().toISOString(),user.id,id);});
}
