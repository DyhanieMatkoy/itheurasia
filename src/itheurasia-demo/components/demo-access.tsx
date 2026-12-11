"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import {
  hasAccess,
  startTrial,
  useMonetization,
} from "@/lib/demo-monetization";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
export function DemoAccess({ children }: { children: React.ReactNode }) {
  const m = useTranslations("demoMonetization");
  const { user, ready } = useAuth();
  const data = useMonetization();
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const sub = data.subscriptions.find((s) => s.investorId === user?.id);
  useEffect(() => {
    if (!sub) return;
    const remaining = Date.parse(sub.end) - Date.now();
    if (remaining <= 0) return;
    const timer = setTimeout(
      () => setTick((x) => x + 1),
      Math.min(remaining + 20, 2147483647),
    );
    return () => clearTimeout(timer);
  }, [sub?.end, tick]);
  if (!ready || !user || data.loading) return null;
  if (data.error) return <Card className="p-6" role="alert">{m("monetizationLoadError")}</Card>;
  if (hasAccess(data, user)) return <>{children}</>;
  return (
    <Card className="p-6 space-y-3">
      <h1 className="text-xl font-bold">{m("m000")}</h1>
      <p>{m("m001")}</p>
      {sub ? (
        <p>{m("m002")}</p>
      ) : (
        <>
          <p>{m("m003")}</p>
          <Button
            variant="primary"
            onClick={async () => {
              try {
                await startTrial(user);
              } catch {
                setError(m("m005"));
              }
            }}
          >
            {m("m004")}
          </Button>
        </>
      )}
      <p role="status">{error}</p>
    </Card>
  );
}
