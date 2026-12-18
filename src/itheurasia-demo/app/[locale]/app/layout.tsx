"use client";
import { useAuth } from "@/lib/auth";
import { usePathname, useRouter } from "@/i18n/routing";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function AppGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) {
      if (pathname === "/app/investor/catalog") {
        const industry = new URLSearchParams(window.location.search).get("industry");
        router.replace({ pathname: "/login", query: { catalog: "1", ...(industry && { industry }) } });
      } else {
        router.replace("/login");
      }
    }
  }, [user, ready, router, pathname]);

  if (!ready || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-mint" size={24} />
      </div>
    );
  }

  return <>{children}</>;
}
