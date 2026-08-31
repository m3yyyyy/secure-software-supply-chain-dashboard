import { AuditPanel } from "./components/AuditPanel.js";
import { ChecksPanel } from "./components/ChecksPanel.js";
import { EvidencePanel } from "./components/EvidencePanel.js";
import { GatePanel } from "./components/GatePanel.js";
import { InventoryPanel } from "./components/InventoryPanel.js";
import { LoadingScreen } from "./components/LoadingScreen.js";
import { ProvenancePanel } from "./components/ProvenancePanel.js";
import { ReviewPanel } from "./components/ReviewPanel.js";
import { RiskPanel } from "./components/RiskPanel.js";
import { ScenarioBar } from "./components/ScenarioBar.js";
import { Sidebar } from "./components/Sidebar.js";
import { SummaryCards } from "./components/SummaryCards.js";
import { Topbar } from "./components/Topbar.js";
import { usePosture } from "./usePosture.js";

export function App() {
  const posture = usePosture();
  if (!posture.snapshot && posture.loading) return <LoadingScreen />;
  if (!posture.snapshot) return <main className="fatal-state"><h1>Supply-chain evidence unavailable</h1><p>{posture.error}</p><button onClick={posture.refresh}>Try again</button></main>;
  const snapshot = posture.snapshot;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" id="overview">
        <Topbar snapshot={snapshot} loading={posture.loading} onRefresh={posture.refresh} />
        {posture.error ? <div className="error-banner" role="alert"><span>{posture.error}</span><button onClick={() => posture.setError(null)}>Dismiss</button></div> : null}
        <ScenarioBar scenarios={posture.scenarios} active={posture.scenarioId} loading={posture.loading} onSelect={posture.selectScenario} />
        <SummaryCards snapshot={snapshot} />
        <div className="two-column hero-grid">
          <GatePanel snapshot={snapshot} />
          <ProvenancePanel snapshot={snapshot} />
        </div>
        <EvidencePanel sources={snapshot.evidenceSources} />
        <RiskPanel matches={snapshot.matches} />
        <ChecksPanel checks={snapshot.checks} />
        <InventoryPanel components={snapshot.components} />
        <ReviewPanel findings={snapshot.findings} submitting={posture.submitting} onSubmit={posture.submitException} />
        <AuditPanel events={snapshot.auditTrail} />
        <footer className="page-footer"><span>ChainGuard Control · Portfolio lab</span><span>CycloneDX 1.7 · SLSA 1.2 · Synthetic OSV fixtures</span></footer>
      </main>
    </div>
  );
}
