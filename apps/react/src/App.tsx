// Autor: Jan Raška
// Hlavni komponenta aplikace - navigace, staly prehled stavu a prepinani zalozek.

import { useEffect, useState } from 'react'
import { useAppStore } from './store'
import { StatusBar } from './components/StatusBar'
import { TodayView } from './components/TodayView'
import { CurveView } from './components/CurveView'
import { HistoryView } from './components/HistoryView'
import { CatalogView } from './components/CatalogView'
import { ProfileView } from './components/ProfileView'
import { ErrorBanner, UndoToast } from './components/FeedbackBar'

type TabKey = 'dnes' | 'krivka' | 'historie' | 'katalog' | 'profil'

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'dnes', label: 'Dnes' },
  { key: 'krivka', label: 'Křivka' },
  { key: 'historie', label: 'Historie' },
  { key: 'katalog', label: 'Katalog' },
  { key: 'profil', label: 'Profil' },
]

export function App() {
  const loadInitialData = useAppStore((state) => state.loadInitialData)
  const startSync = useAppStore((state) => state.startSync)
  const stopSync = useAppStore((state) => state.stopSync)

  const errorMessage = useAppStore((state) => state.errorMessage)
  const clearError = useAppStore((state) => state.clearError)
  const undoNotice = useAppStore((state) => state.undoNotice)
  const performUndo = useAppStore((state) => state.performUndo)
  const dismissUndo = useAppStore((state) => state.dismissUndo)

  const [activeTab, setActiveTab] = useState<TabKey>('dnes')

  // Pri startu stahneme data a zapneme SSE + casovac; pri zavreni uklidime
  useEffect(() => {
    void loadInitialData()
    startSync()
    return () => stopSync()
  }, [loadInitialData, startSync, stopSync])

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1 className="wordmark">Sobrio</h1>
          <p>Počítadlo drinků a orientační odhad střízlivosti</p>
        </div>

        <nav className="nav" aria-label="Hlavní navigace">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={() => setActiveTab(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="content">
        <ErrorBanner message={errorMessage} onClose={clearError} />
        {/* StatusBar zustava viditelny nad vsemi zalozkami, aby byla hned videt reaktivni zmena */}
        <StatusBar />

        {activeTab === 'dnes' && <TodayView />}
        {activeTab === 'krivka' && <CurveView />}
        {activeTab === 'historie' && <HistoryView />}
        {activeTab === 'katalog' && <CatalogView />}
        {activeTab === 'profil' && <ProfileView />}
      </main>

      <footer className="disclaimer">
        Orientační matematický odhad - nikoli měření ani lékařský či právní údaj. Skutečná hladina alkoholu závisí na jídle, hydrataci, lécích a individuálním metabolismu. Nepoužívejte k rozhodování o řízení motorových vozidel.
      </footer>

      <UndoToast notice={undoNotice} onUndo={() => void performUndo()} onDismiss={dismissUndo} />
    </div>
  )
}
