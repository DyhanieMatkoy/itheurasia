"use client";
import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import type { Role } from "./types";

type SessionUser = { id:string; name:string; email:string; role:Role; avatar:string; contractor?:boolean };
type Result = {ok:true; role:Role} | {ok:false; error:string};
interface AuthCtx {
  user:SessionUser|null; ready:boolean; pendingEmail:string|null; protectedDemo:boolean; emailVerification:boolean; googleEnabled:boolean;
  loginEmail:(email:string,password:string)=>Promise<Result>;
  loginAs:(role:Role)=>Promise<Result>;
  register:(name:string,email:string,password:string,confirm:string,role:Role)=>Promise<{ok:boolean;error?:string}>;
  enableContractor:()=>Promise<boolean>;
  resendCode:()=>Promise<string|null>;
  verifyCode:(code:string)=>Promise<Result>;
  logout:()=>Promise<void>; clearPendingRegistration:()=>Promise<void>;
}
const Ctx = createContext<AuthCtx|null>(null);
const endpoint = `${process.env.NEXT_PUBLIC_ITHEURASIA_BASE_PATH || "/itheurasia-demo"}/api/demo/auth`;
async function post(body:object) {
  const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});
  const value = await response.json(); if (!response.ok) throw new Error(value.error || "demoStorageError"); return value;
}
export function AuthProvider({children}:{children:ReactNode}) {
  const [user,setUser] = useState<SessionUser|null>(null); const [ready,setReady] = useState(false);
  const [protectedDemo,setProtectedDemo] = useState(true);
  const [googleEnabled,setGoogleEnabled] = useState(false);
  const [emailVerification,setEmailVerification] = useState(false);
  const [pendingEmail,setPendingEmail] = useState<string|null>(null);
  useEffect(() => { let alive=true; fetch(endpoint,{cache:"no-store"}).then(r => {if(!r.ok) throw Error();return r.json();}).then(data => {if(alive){setUser(data.user);setPendingEmail(data.pendingEmail);setProtectedDemo(data.protectedDemo !== false);setEmailVerification(data.emailVerification === true);setGoogleEnabled(data.googleEnabled === true);}}).catch(() => {if(alive) setUser(null);}).finally(() => {if(alive)setReady(true);}); return () => {alive=false;}; },[]);
  async function signIn(body:object):Promise<Result> { try {const data=await post(body);setUser(data.user);return {ok:true,role:data.user.role};} catch(error){return {ok:false,error:error instanceof Error && error.message === "invalidCreds" ? "invalidCreds" : "demoStorageError"};} }
  async function loginEmail(email:string,password:string) {return signIn({action:"login",email,password});}
  async function loginAs(role:Role) {return signIn({action:"preset",role});}
  async function register(name:string,email:string,password:string,confirm:string,role:Role) {
    try {const data=await post({action:"register",name,email,password,confirm,role});setPendingEmail(data.pendingEmail);return {ok:true};}
    catch(error) {return {ok:false,error:error instanceof Error ? error.message : "demoStorageError"};}
  }
  async function enableContractor() {
    try {const data=await post({action:"enableContractor"});setUser(data.user);return true;}
    catch {return false;}
  }
  async function resendCode() {
    try { await post({action:"resend"}); return null; }
    catch (error) { return error instanceof Error ? error.message : "demoStorageError"; }
  }
  async function verifyCode(code:string):Promise<Result> {
    try {const data=await post({action:"verify",code});setUser(data.user);setPendingEmail(null);return {ok:true,role:data.user.role};}
    catch(error) {return {ok:false,error:error instanceof Error && error.message === "invalidCode" ? "invalidCode" : "demoStorageError"};}
  }
  async function logout() {await post({action:"logout"});setUser(null);}
  async function clearPendingRegistration() {await post({action:"cancel"});setPendingEmail(null);}
  return <Ctx.Provider value={{user,ready,pendingEmail,protectedDemo,emailVerification,googleEnabled,enableContractor,resendCode,loginEmail,loginAs,register,verifyCode,logout,clearPendingRegistration}}>{children}</Ctx.Provider>;
}
export function useAuth() { const ctx=useContext(Ctx); if(!ctx) throw Error("useAuth must be used within AuthProvider"); return ctx; }
