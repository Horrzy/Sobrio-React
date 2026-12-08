// Autor: Jan Raška
// Horni karta s aktualnim odhadem promile, pasmem a souhrnem aktivni seance.

import { alcoholBands } from '@sobrio/shared'
import { useAppStore } from '../store'
import { formatDuration, formatTime } from '../utils'

export function StatusBar() {
  const estimation = useAppStore((state) => state.estimation)
  const currentPromile = useAppStore((state) => state.currentPromile)
  const peakPromile = useAppStore((state) => state.peakPromile)
  const soberAt = useAppStore((state) => state.soberAt)

  const currentBand = alcoholBands.find((b) => b.id === estimation?.band) ?? alcoholBands[0]
  const targetLabel = estimation ? estimation.targetPromile.toFixed(1) : '0.0'

  // Jen sirka indikacniho pruhu v procentech (skala 0 az 2 promile)
  const meterPercent = Math.min(100, (currentPromile / 2.0) * 100)

  return (
    <section className="card status-bar" aria-label="Aktuální odhad promile">
      <div className="status-top">
        <div className="status-hero">
          <span className="metric-label">Teď v krvi</span>
          <div className="hero-value-row">
            <span className="hero-promile">{currentPromile.toFixed(2)} ‰</span>
            <span className="band-badge" data-band={currentBand.id}>
              {currentBand.label}
            </span>
          </div>
        </div>

        <div className="status-tiles">
          <div className="stat-tile">
            <span className="metric-label">Očekávané maximum</span>
            <strong className="stat-tile-value accent">{peakPromile.toFixed(2)} ‰</strong>
          </div>
          <div className="stat-tile">
            <span className="metric-label">Střízlivý ({targetLabel} ‰)</span>
            <strong className="stat-tile-value">{soberAt ? formatTime(soberAt) : 'Teď'}</strong>
            {estimation && estimation.minutesUntilSober !== null && estimation.minutesUntilSober > 0 && (
              <span className="stat-tile-sub">{formatDuration(estimation.minutesUntilSober)}</span>
            )}
          </div>
          <div className="stat-tile">
            <span className="metric-label">Aktivní seance</span>
            <strong className="stat-tile-value">
              {estimation?.activeSession ? `${estimation.activeSession.drinks} drinků` : '0 drinků'}
            </strong>
            <span className="stat-tile-sub">
              {estimation?.activeSession
                ? `${estimation.activeSession.grams.toFixed(1)} g · ${Math.round(estimation.activeSession.calories)} kcal`
                : 'Zatím bez záznamu'}
            </span>
          </div>
        </div>
      </div>

      {/* Vizuální pásmový indikátor 0 – 2,0 ‰ */}
      <div className="bac-meter" aria-hidden="true">
        <div className="bac-meter-track">
          <div className="bac-meter-fill" data-band={currentBand.id} style={{ width: `${meterPercent}%` }} />
        </div>
        <div className="bac-meter-scale">
          <span>0,0 ‰</span>
          <span>0,5 ‰</span>
          <span>1,0 ‰</span>
          <span>1,5 ‰</span>
          <span>2,0+ ‰</span>
        </div>
      </div>
    </section>
  )
}
