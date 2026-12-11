"use client";
import { useEffect, useState } from "react";
import { useAuth } from "./auth";
import type { Project } from "./types";
export type Actor = {id:string;name:string;role:string};
export type Rule = {id:string;version:number;scope:"catalog"|"section"|"lot";target:string;kopecks:number;from:string;to:string;active:boolean;author:string;createdAt:string;disabledBy?:string;disabledAt?:string};
export type Order = {id:string;investorId:string;projectId:string;projectName:string;kopecks:number;ruleId:string;ruleVersion:number;scope:string;at:string;status:"test-unpaid"};
export type Subscription = {investorId:string;start:string;end:string;priceKopecks:number;status:"test"};
type Data = {subscriptions:Subscription[];rules:Rule[];active:boolean;loading:boolean;error:boolean};
const endpoint=`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/monetization`;
const changed="itheurasia-server-monetization-change";
async function call(url:string, options?:RequestInit) {
 const response=await fetch(url,{...options,cache:"no-store"});
 const data=await response.json();if(!response.ok)throw Error(data.error||"unavailable");return data;
}
async function post(body:object) {const result=await call(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});window.dispatchEvent(new Event(changed));return result;}
export function useMonetization():Data {
 const {user,ready}=useAuth();const [result,setResult]=useState<{forId:string;data:Data}|null>(null);const [generation,setGeneration]=useState(0);
 useEffect(()=>{const refresh=()=>setGeneration(i=>i+1);window.addEventListener(changed,refresh);window.addEventListener("focus",refresh);return()=>{window.removeEventListener(changed,refresh);window.removeEventListener("focus",refresh);};},[]);
 useEffect(()=>{if(!ready||!user)return;let alive=true;call(endpoint+"?view=state").then(data=>{if(alive)setResult({forId:user.id,data:{subscriptions:data.subscription?[data.subscription]:[],rules:data.rules||[],active:!!data.active,loading:false,error:false}});}).catch(()=>{if(alive)setResult({forId:user.id,data:{subscriptions:[],rules:[],active:false,loading:false,error:true}});});return()=>{alive=false;};},[user?.id,ready,generation]);
 return result && result.forId===user?.id ? result.data : {subscriptions:[],rules:[],active:false,loading:true,error:false};
}
export function hasAccess(data:Data,actor?:Actor|null,now=Date.now()) {return !!actor && actor.role==="investor" && data.active && data.subscriptions.some(s=>s.investorId===actor.id && Date.parse(s.start)<=now && now<Date.parse(s.end));}
export async function startTrial(_actor:Actor) {return post({action:"trial"});}
export async function addRule(_actor:Actor,input:Pick<Rule,"scope"|"target"|"kopecks"|"from"|"to">) {return post({action:"addRule",...input});}
export async function disableRule(_actor:Actor,id:string) {return post({action:"disableRule",id});}
export async function getQuote(projectId:string):Promise<{quote:Rule|null;order:Order|null}> {return call(endpoint+"?view=quote&id="+encodeURIComponent(projectId));}
export async function confirmOrder(_actor:Actor,projectId:string,expected:Rule) {return post({action:"confirm",projectId,ruleId:expected.id,ruleVersion:expected.version});}
export function useServerCatalog(id?:string) {
 const {user,ready}=useAuth(); const [state,setState]=useState<{forId:string;id?:string;projects:Project[];loading:boolean;error:string}>({forId:"",projects:[],loading:true,error:""});
 useEffect(()=>{if(!ready||!user)return;let alive=true;const actorId=user.id;setState({forId:actorId,id,projects:[],loading:true,error:""});call(endpoint+"?view=catalog"+(id?"&id="+encodeURIComponent(id):"")).then(data=>{if(alive)setState({forId:actorId,id,projects:id?[data.project]:data.projects,loading:false,error:""});}).catch(error=>{if(alive)setState({forId:actorId,id,projects:[],loading:false,error:error instanceof Error?error.message:"unavailable"});});return()=>{alive=false;};},[id,user?.id,ready]);
 return state.forId===user?.id && state.id===id ? state : {projects:[] as Project[],loading:true,error:""};
}
