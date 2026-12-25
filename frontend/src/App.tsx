import { useEffect, useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { OverviewView } from "./components/OverviewView";
import { ScannerView } from "./components/ScannerView";
import { SidecarView } from "./components/SidecarView";
import { DowngradeView } from "./components/DowngradeView";
import { RoiView } from "./components/RoiView";
import { ViewFooterNav } from "./components/ViewFooterNav";
import { checkBackendHealth } from "./lib/scannerApi";
import type { BackendHealth } from "./types/scan";
import type { ViewId } from "./types/view";

const VALID_VIEWS: ViewId[] = ["overview", "scanner", "sidecar", "downgrade", "roi"];

function readInitialView(): ViewId {
  const hash = window.location.hash.replace(/^#/, "") as ViewId;
  return VALID_VIEWS.includes(hash) ? hash : "overview";
}

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>(readInitialView);
  const [plainMode, setPlainMode] = useState(true);
  const [health, setHealth] = useState<BackendHealth>({ status: "checking" });

  useEffect(() => {
    let mounted = true;
    void checkBackendHealth().then((res) => {
      if (mounted) setHealth(res);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    function handleHashChange() {
      setActiveView(readInitialView());
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function selectView(view: ViewId) {
    setActiveView(view);
    window.location.hash = view;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-h-screen bg-stone text-graphite">
      <Sidebar
        activeView={activeView}
        onSelectView={selectView}
        plainMode={plainMode}
        onTogglePlainMode={() => setPlainMode((p) => !p)}
        health={health}
      />

      <main className="lg:pl-[256px]">
        <div className="mx-auto max-w-[1220px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">
          {activeView === "overview" && (
            <OverviewView plainMode={plainMode} onSelectView={selectView} />
          )}
          {activeView === "scanner" && (
            <ScannerView plainMode={plainMode} health={health} />
          )}
          {activeView === "sidecar" && <SidecarView plainMode={plainMode} />}
          {activeView === "downgrade" && <DowngradeView plainMode={plainMode} />}
          {activeView === "roi" && <RoiView plainMode={plainMode} />}

          <ViewFooterNav currentView={activeView} onSelectView={selectView} />
        </div>
      </main>
    </div>
  );
}
