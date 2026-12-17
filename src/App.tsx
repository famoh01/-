import { useCallback, useState } from "react";
import { MotionConfig } from "framer-motion";
import { AlertCenterModal, AlertModalTab } from "./components/AlertCenterModal";
import { AlertToast } from "./components/AlertToast";
import { CtaSection } from "./components/CtaSection";
import { FaqSection } from "./components/FaqSection";
import { Footer } from "./components/Footer";
import { HeroTerminal } from "./components/HeroTerminal";
import { LiveMatrixSection } from "./components/LiveMatrixSection";
import { LiveWorkbench } from "./components/LiveWorkbench";
import { MethodologySection } from "./components/MethodologySection";
import { Navbar } from "./components/Navbar";
import { useLiveGold } from "./hooks/useLiveGold";

export function App() {
  const gold = useLiveGold();
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertModalTab, setAlertModalTab] = useState<AlertModalTab>("monitor");

  const handleOpenAlerts = useCallback((tab: AlertModalTab = "monitor") => {
    setAlertModalTab(tab);
    setAlertModalOpen(true);
  }, []);

  const { currentAnalysis, dispatchSignalAlert } = gold;
  const handleSendTestAlert = useCallback(async () => {
    if (!currentAnalysis) return;
    await dispatchSignalAlert(currentAnalysis, { isTest: true });
  }, [currentAnalysis, dispatchSignalAlert]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-clip bg-[#0A0B0E] text-[#F5F3ED]">
        <Navbar
          liveRawPrice={gold.liveRawPrice}
          changePct24h={gold.ticker?.priceChangePercent ?? null}
          basisCtx={gold.basisCtx}
          autoMonitor={gold.settings.autoMonitor}
          wsConnected={gold.health.ws.connected}
          onOpenAlerts={handleOpenAlerts}
        />

        <main id="main-content">
          <HeroTerminal
            spot={gold.spot}
            ticker={gold.ticker}
            thaiGold={gold.thaiGold}
            macro={gold.macro}
            liveRawPrice={gold.liveRawPrice}
            basisCtx={gold.basisCtx}
            health={gold.health}
            loading={gold.loading}
            refreshing={gold.refreshing}
            tickFlash={gold.tickFlash}
            clockNow={gold.clockNow}
            selectedTf={gold.selectedTf}
            onSelectTf={gold.setSelectedTf}
            refMode={gold.refMode}
            onSelectRefMode={gold.setRefMode}
            analysis={gold.currentAnalysis}
            threshold={gold.settings.threshold}
            autoMonitor={gold.settings.autoMonitor}
            onRefresh={() => void gold.refreshAll()}
            onOpenAlerts={handleOpenAlerts}
            onSendTestAlert={handleSendTestAlert}
          />

          <LiveMatrixSection
            analyses={gold.analyses}
            consensus={gold.consensus}
            selectedTf={gold.selectedTf}
            onSelectTf={gold.setSelectedTf}
            orderBook={gold.orderBook}
            basisCtx={gold.basisCtx}
          />

          <LiveWorkbench
            selectedTf={gold.selectedTf}
            onSelectTf={gold.setSelectedTf}
            analysis={gold.currentAnalysis}
            backtest={gold.backtest}
            basisCtx={gold.basisCtx}
            liveRawPrice={gold.liveRawPrice}
            threshold={gold.settings.threshold}
            onChangeThreshold={(val) => gold.updateSettings({ threshold: val })}
            priceAlerts={gold.priceAlerts}
            onAddPriceAlert={gold.addPriceAlert}
            onRemovePriceAlert={gold.removePriceAlert}
            alertHistory={gold.alertHistory}
            onClearHistory={gold.clearAlertHistory}
            onOpenAlerts={handleOpenAlerts}
            onSendTestAlert={handleSendTestAlert}
          />

          <MethodologySection
            liveWebhookJson={gold.liveWebhookJson}
            health={gold.health}
          />

          <FaqSection onOpenAlerts={handleOpenAlerts} />

          <CtaSection
            liveRawPrice={gold.liveRawPrice}
            basisCtx={gold.basisCtx}
            consensus={gold.consensus}
            autoMonitor={gold.settings.autoMonitor}
            onOpenAlerts={handleOpenAlerts}
          />
        </main>

        <Footer health={gold.health} onOpenAlerts={handleOpenAlerts} />

        <AlertCenterModal
          open={alertModalOpen}
          initialTab={alertModalTab}
          onClose={() => setAlertModalOpen(false)}
          settings={gold.settings}
          onUpdateSettings={gold.updateSettings}
          analysis={gold.currentAnalysis}
          basisCtx={gold.basisCtx}
          health={gold.health}
          refreshing={gold.refreshing}
          onRefresh={() => void gold.refreshAll()}
        />

        <AlertToast alert={gold.activeToast} onDismiss={gold.dismissToast} />
      </div>
    </MotionConfig>
  );
}

export default App;
