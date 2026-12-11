import { z } from "zod";
import { COUNTRIES, INDUSTRIES, STAGES } from "@/lib/data";
import { readDemoJson, requireSameOrigin, sessionUser } from "@/lib/server-demo-db";
import { deleteProject, listOwnedProjects, reviewProject, saveProject } from "@/lib/server-projects";
import type { ProjectFields } from "@/lib/project-rules";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store"};
const response=(body:object,status=200)=>Response.json(body,{status,headers});
const projectId=z.string().min(1).max(80).regex(/^[A-Za-z0-9-]+$/);
const fields=z.object({name:z.string().max(120),industry:z.string().refine(value=>INDUSTRIES.some(i=>i.id===value)),country:z.string().refine(value=>COUNTRIES.includes(value)),stage:z.string().refine(value=>STAGES.some(i=>i.id===value)),shortDesc:z.string().max(200),longDesc:z.string().max(5000),pitchDeckUrl:z.string().max(2000),targetAmount:z.number().finite(),minTicket:z.number().finite(),equityOffered:z.number().finite(),roundCloseDate:z.string().max(10)}).strict();
const save=z.object({action:z.literal("save"),id:projectId,revision:z.number().int().nonnegative().nullable(),fields,submit:z.boolean()}).strict();
const review=z.object({action:z.literal("review"),id:projectId,revision:z.number().int().nonnegative(),decision:z.enum(["approved","changes","rejected"]),comment:z.string().max(1000)}).strict();
const remove=z.object({action:z.literal("delete"),id:projectId,revision:z.number().int().nonnegative()}).strict();
const payload=z.discriminatedUnion("action",[save,review,remove]);
export function GET(request:Request) {
 try{const user=sessionUser(request);if(!user)return response({error:"unauthorized"},401);if(user.role!=="admin"&&user.role!=="founder")return response({error:"forbidden"},403);const id=new URL(request.url).searchParams.get("id");const entries=listOwnedProjects(user);if(id){const item=entries.find(entry=>entry.project.id===id&&!entry.deletedAt);return item?response({entries:[item]}):response({error:"notFound"},404);}return response({entries});}catch{return response({error:"unavailable"},503);}
}
export async function POST(request:Request) {
 if(!requireSameOrigin(request))return response({error:"origin"},403);
 try{const user=sessionUser(request);if(!user)return response({error:"unauthorized"},401);const parsed=payload.safeParse(await readDemoJson(request, 32_000));if(!parsed.success)return response({error:"invalid"},400);const v=parsed.data;
 if(v.action==="save"){if(user.role!=="founder")return response({error:"forbidden"},403);return response({entry:saveProject(user,v.id,v.revision,v.fields as ProjectFields,v.submit)});}
 if(v.action==="review"){if(user.role!=="admin")return response({error:"forbidden"},403);return response({entry:reviewProject(user,v.id,v.revision,v.decision,v.comment)});}
 if(user.role!=="founder")return response({error:"forbidden"},403);deleteProject(user,v.id,v.revision);return response({ok:true});
 }catch(error){const message=error instanceof Error?error.message:"unavailable";if(["conflict","reasonRequired","invalidName","invalidText","invalidAmounts","invalidEquity","invalidDate"].includes(message))return response({error:message},409);if(message==="invalidBody"||message==="bodyTooLarge")return response({error:"invalid"},message==="bodyTooLarge"?413:400);return response({error:"unavailable"},503);}
}
