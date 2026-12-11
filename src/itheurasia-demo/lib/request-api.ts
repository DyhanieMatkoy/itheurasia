"use client";
export type ServiceRequest = {
  id:string; investorId:string; investorName:string; projectId:string; projectName:string;
  kind:"materials"|"research"; service:string; text:string; city:string; plot:string;
  samplePrice:string; grade:string; status:string; at:string; updatedAt:string;
  messages:{id:string;by:string;name:string;text:string;at:string}[];
  history:{id:string;fromStatus:string|null;toStatus:string;name:string;at:string}[];
};
const endpoint=`${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/requests`;
export async function listServerRequests():Promise<ServiceRequest[]> {
  const response=await fetch(endpoint,{cache:"no-store"});
  if(!response.ok) throw Error("load");
  return (await response.json()).requests;
}
export async function mutateServerRequest(body:object):Promise<{id:string}> {
  const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
  if(!response.ok) throw Error("save");
  return response.json();
}
