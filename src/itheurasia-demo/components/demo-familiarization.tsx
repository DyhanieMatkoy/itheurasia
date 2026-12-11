"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { useAuth } from "@/lib/auth";
import { getQuote, confirmOrder, type Rule, type Order } from "@/lib/demo-monetization";
import type { Project } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
export function Familiarization({project}:{project:Project}) {
 const m=useTranslations("demoMonetization");const {user}=useAuth();
 const [quote,setQuote]=useState<Rule|null>(null);const [order,setOrder]=useState<Order|null>(null);
 const [loading,setLoading]=useState(true);const [unverified,setUnverified]=useState(false);const [error,setError]=useState(false);
 const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);
 async function refresh() {const data=await getQuote(project.id);setQuote(data.quote);setOrder(data.order);}
 useEffect(()=>{let alive=true;setLoading(true);setError(false);setUnverified(false);setQuote(null);setOrder(null);
  getQuote(project.id).then(data=>{if(alive){setQuote(data.quote);setOrder(data.order);}}).catch(reason=>{if(alive){if(reason instanceof Error && reason.message==="notFound")setUnverified(true);else setError(true);}}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[project.id,user?.id]);
 async function confirm(){if(!user||!quote||busy)return;setBusy(true);setNotice("");try{await confirmOrder(user,project.id,quote);await refresh();setNotice(m("m016"));}catch(e){if(e instanceof Error && e.message==="changed"){try{await refresh();setNotice(m("m017"));}catch{setError(true);}}else setNotice(m("m018"));}finally{setBusy(false);}}
 return <Card className="p-5 space-y-3"><h3 className="font-medium">{m("m006")}</h3>
  {loading ? <p>{m("loadingData")}</p> : error ? <p role="alert">{m("monetizationLoadError")}</p> : unverified ? <p>{m("localProjectNotPriced")}</p> : order ? <p>{m("m010")} {(order.kopecks/100).toFixed(2)} ₽ {m("m009")}{order.ruleVersion}{m("m011")}</p> : quote ? <><p>{m("m007")} {(quote.kopecks/100).toFixed(2)} ₽ {m("m008")}{m(quote.scope==="catalog"?"m022":quote.scope==="section"?"m023":"m024")}{m("m009")} {quote.version}</p><Button onClick={confirm} disabled={busy}>{m("m012")}</Button></> : <p>{m("m013")}</p>}
  <p className="text-xs text-fg-muted">{m("m014")}</p><p role="status">{notice}</p>
  <Link className="text-mint text-sm" href={`/app/investor/requests?project=${encodeURIComponent(project.id)}`}>{m("m015")}</Link></Card>;
}
