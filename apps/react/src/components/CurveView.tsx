// Autor: Jan Raška
// Zalozka Krivka - detailni graf prubehu promile a prehled orientacnich pasem.

import { alcoholBands } from '@sobrio/shared'
import { useAppStore } from '../store'
import { BacCurveChart } from './BacCurveChart'

export function CurveView() {
  const estimation = useAppStore((state) => state.estimation)

  return (
    <section className="card">
      <div className="section-head">
        <h2>Křivka střízlivosti</h2>
        <span className="count-pill">Widmarkův model · vzorkování po minutách</span>
      </div>
      <p className="hint">
        Plná čára zobrazuje dosavadní průběh (včetně 30minutové absorpce), čárkovaná predikuje odbourávání játry.
      </p>

      {estimation ? (
        <BacCurveChart estimation={estimation} />
      ) : (
        <p className="hint">Načítám křivku…</p>
      )}

      {/* Orientační pásma promile ze sdíleného kontraktu */}
      <div className="bands-overview" aria-label="Přehled pásem promile">
        {alcoholBands.map((band) => {
          const isCurrent = estimation?.band === band.id
          const rangeText =
            band.maxPromile === null
              ? `≥ ${band.minPromile.toFixed(1)} ‰`
              : `${band.minPromile.toFixed(1)} – ${band.maxPromile.toFixed(1)} ‰`

          return (
            <div
              key={band.id}
              className={`band-tile${isCurrent ? ' active' : ''}`}
              data-band={band.id}
            >
              <strong>{band.label}</strong>
              <span className="tabular">{rangeText}</span>
            </div>
          )
        })}
      </div>

      {estimation?.activeSession && (
        <div className="session-stats">
          <span>
            Aktivní seance: <strong>{estimation.activeSession.drinks}</strong> drinků
          </span>
          <span>
            Čistý alkohol: <strong>{estimation.activeSession.grams.toFixed(1)} g</strong>
          </span>
          <span>
            Energie: <strong>{Math.round(estimation.activeSession.calories)} kcal</strong>
          </span>
        </div>
      )}
    </section>
  )
}
