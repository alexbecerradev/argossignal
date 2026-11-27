import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileTabBar, SiteHeader } from "@/components/layout/SiteHeader";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/LocaleProvider";
import { AccuracyPage } from "@/pages/AccuracyPage";
import { AuthCallbackPage } from "@/pages/AuthCallbackPage";
import { CalendarPage } from "@/pages/CalendarPage";
import { FeedPage } from "@/pages/FeedPage";
import { HomePage } from "@/pages/HomePage";
import { LoginPage } from "@/pages/LoginPage";
import { PulsePage } from "@/pages/PulsePage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  const t = useT();

  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full border border-brand/25 bg-brand/[0.06] text-brand">
        <CalendarDays className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-brand">{t.notFound.code}</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{t.notFound.title}</h1>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">{t.notFound.description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        <Button asChild>
          <a href="/">{t.notFound.home}</a>
        </Button>
        <Button asChild variant="outline">
          <a href="/calendar">{t.notFound.calendar}</a>
        </Button>
      </div>
    </div>
  );
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="flex-1 pb-20 pt-16 md:pb-0">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/pulse" element={<PulsePage />} />
            <Route path="/accuracy" element={<AccuracyPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <div className="pb-16 md:pb-0">
          <SiteFooter />
        </div>
        <MobileTabBar />
      </div>
    </>
  );
}
