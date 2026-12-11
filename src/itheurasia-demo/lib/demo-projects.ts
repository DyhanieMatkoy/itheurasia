"use client";
import { useEffect, useState } from "react";
import { PROJECTS } from "./data";
import { useAuth } from "./auth";
import type { Project, ProjectStatus, Role } from "./types";
import { projectValidation, type ProjectFields } from "./project-rules";
export { projectValidation };
export type { ProjectFields };
export type Decision = "approved" | "changes" | "rejected";
type Actor = {id:string;name:string;role:Role};
export type Review = {decision:Decision;reason:string;at:string;by:string;revision:number;projectName:string};
export type RecordEntry = {project:Project;revision:number;reviews:Review[];deletedAt?:string;deletedBy?:string};
const endpoint=`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/projects`,event="itheurasia-server-projects-change";
const examples:RecordEntry[]=PROJECTS.map(project=>({project,revision:0,reviews:[]}));
export function canEdit(status:ProjectStatus){return status==="draft"||status==="changes";}
export function useDemoProjectStore(includeDeleted=false) {
 const {user,ready}=useAuth();const [version,setVersion]=useState(0);
 const [snapshot,setSnapshot]=useState<{actor:string;entries:RecordEntry[];loading:boolean;error:boolean}|null>(null);
 useEffect(()=>{const refresh=()=>setVersion(value=>value+1);window.addEventListener(event,refresh);window.addEventListener("focus",refresh);return()=>{window.removeEventListener(event,refresh);window.removeEventListener("focus",refresh);};},[]);
 useEffect(()=>{if(!ready||!user)return;let alive=true;const actor=user.id;
  const url=user.role==="investor"?`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/monetization?view=catalog`:endpoint;
  setSnapshot(previous => previous?.actor === actor ? previous : {actor,entries:user.role==="investor"?examples:[],loading:true,error:false});
  fetch(url,{cache:"no-store"}).then(async response=>{if(!response.ok)throw Error("load");return response.json();}).then(data=>{if(!alive)return;const entries:RecordEntry[]=user.role==="investor"?data.projects.map((project:Project)=>({project,revision:0,reviews:[]})):data.entries;const merged=user.role==="investor"?[...entries,...examples.filter(e=>!entries.some(x=>x.project.id===e.project.id))]:entries;setSnapshot({actor,entries:merged,loading:false,error:false});}).catch(()=>{if(alive)setSnapshot({actor,entries:user.role==="investor"?examples:[],loading:false,error:user.role!=="investor"});});
  return()=>{alive=false;};
 },[ready,user?.id,user?.role,version]);
 if(!snapshot||snapshot.actor!==user?.id)return {entries:[] as RecordEntry[],loading:true,error:false};
 return {...snapshot,entries:snapshot.entries.filter(entry=>includeDeleted||!entry.deletedAt)};
}
export function useDemoProjects(includeDeleted=false){return useDemoProjectStore(includeDeleted).entries;}
async function post(body:object){const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});const result=await response.json();if(!response.ok)throw Error(result.error||"saveError");window.dispatchEvent(new Event(event));return result;}
export async function saveDemoProject(_actor:Actor,id:string,revision:number|null,fields:ProjectFields,submit:boolean){return (await post({action:"save",id,revision,fields,submit})).entry as RecordEntry;}
export async function reviewDemoProject(_actor:Actor,id:string,revision:number,decision:Decision,comment:string){return (await post({action:"review",id,revision,decision,comment})).entry as RecordEntry;}
export async function deleteDemoProject(_actor:Actor,id:string,revision:number){await post({action:"delete",id,revision});}
