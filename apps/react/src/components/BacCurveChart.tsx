// Autor: Jan Raška
// SVG graf krivky promile - nic nepocita, jen prevadi body z backendu na souradnice v SVG.

import type { Estimation } from '@sobrio/shared'

type BacCurveChartProps = {
  estimation: Estimation
}

const WIDTH = 640
const HEIGHT = 240
const PAD = { top: 24, right: 20, bottom: 34, left: 50 }
const PLOT_W = WIDTH - PAD.left - PAD.right
const PLOT_H = HEIGHT - PAD.top - PAD.bottom

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function buildPolyline(coords: Array<{ x: number; y: number }>): string {
  return coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}

export function BacCurveChart({ estimation }: BacCurveChartProps) {
  if (estimation.curve.length < 2) {
    return <p className="hint">Zatím nejsou k dispozici žádná data pro vykreslení křivky.</p>
  }

  const fromMs = Date.parse(estimation.from)
  const toMs = Date.parse(estimation.to)
  const nowMs = Date.parse(estimation.at)
  const spanMs = Math.max(toMs - fromMs, 1)

  const maxCurve = estimation.curve.reduce((max, p) => Math.max(max, p.promile), 0)
  const rawMax = Math.max(0.8, maxCurve, estimation.peakPromile, estimation.targetPromile)
  const yMax = Math.ceil((rawMax + 0.1) * 4) / 4

  // Prepocet casu a promile na pixely uvnitr SVG viewBoxu
  const toX = (ms: number) => PAD.left + ((ms - fromMs) / spanMs) * PLOT_W
  const toY = (promile: number) => PAD.top + (1 - Math.min(promile, yMax) / yMax) * PLOT_H

  const allPoints = estimation.curve.map((p) => ({
    ms: Date.parse(p.at),
    promile: p.promile,
  }))

  const nowPoint = {
    ms: Math.min(Math.max(nowMs, fromMs), toMs),
    promile: estimation.promile,
  }

  // Krivku rozdelime v bode "Ted": minulost kreslime plne, budoucnost carkovane
  const pastCoords = [
    ...allPoints.filter((p) => p.ms < nowPoint.ms),
    nowPoint,
  ].map((p) => ({ x: toX(p.ms), y: toY(p.promile) }))

  const futureCoords = [
    nowPoint,
    ...allPoints.filter((p) => p.ms > nowPoint.ms),
  ].map((p) => ({ x: toX(p.ms), y: toY(p.promile) }))

  const baselineY = toY(0)
  const pastAreaPath =
    pastCoords.length >= 2
      ? `M ${pastCoords[0].x.toFixed(1)} ${baselineY.toFixed(1)} ` +
        pastCoords.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${pastCoords[pastCoords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : ''

  // Značky na ose Y (5 úrovní)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const value = yMax * ratio
    return { value, y: toY(value) }
  })

  // Značky na ose X (5 rovnoměrných časů)
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const ms = fromMs + spanMs * ratio
    return { ms, x: toX(ms), label: formatTime(ms) }
  })

  const nowX = toX(nowPoint.ms)
  const nowY = toY(nowPoint.promile)

  const soberMs = estimation.soberAt ? Date.parse(estimation.soberAt) : null
  const showSoberMarker =
    soberMs !== null && soberMs >= fromMs && soberMs <= toMs && estimation.minutesUntilSober !== 0

  return (
    <div className="chart-wrap">
      <svg
        className="chart-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label="Křivka orientačního průběhu hladiny alkoholu v krvi v čase"
      >
        {/* Vodorovna mrizka a osa Y */}
        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={PAD.left} y1={tick.y} x2={WIDTH - PAD.right} y2={tick.y}
              stroke="var(--border)" strokeWidth={tick.value === 0 ? 1.2 : 0.8}
            />
            <text x={PAD.left - 8} y={tick.y + 4} textAnchor="end" fontSize="11" fill="var(--muted)">
              {tick.value.toFixed(2)} ‰
            </text>
          </g>
        ))}

        {/* Hranice 0,5 promile */}
        {0.5 <= yMax && (
          <line
            x1={PAD.left} y1={toY(0.5)} x2={WIDTH - PAD.right} y2={toY(0.5)}
            stroke="#c99a3e" strokeWidth="1" strokeDasharray="3 3"
          />
        )}

        {/* Cilova hladina, kdyz je vetsi nez nula */}
        {estimation.targetPromile > 0 && estimation.targetPromile <= yMax && (
          <line
            x1={PAD.left} y1={toY(estimation.targetPromile)}
            x2={WIDTH - PAD.right} y2={toY(estimation.targetPromile)}
            stroke="var(--accent)" strokeWidth="1" strokeDasharray="4 2"
          />
        )}

        {/* Vypln pod minulou krivkou */}
        {pastAreaPath && <path d={pastAreaPath} fill="var(--accent)" fillOpacity="0.1" />}

        {/* Minulost - plna cara */}
        {pastCoords.length >= 2 && (
          <polyline
            fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round"
            points={buildPolyline(pastCoords)}
          />
        )}

        {/* Predikce - carkovana cara */}
        {futureCoords.length >= 2 && (
          <polyline
            fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="6 4" strokeLinejoin="round"
            points={buildPolyline(futureCoords)}
          />
        )}

        {/* Znacka Ted */}
        <line
          x1={nowX} y1={PAD.top} x2={nowX} y2={baselineY}
          stroke="var(--ink)" strokeWidth="1" strokeDasharray="2 3" opacity="0.5"
        />
        <circle cx={nowX} cy={nowY} r="4.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
        <text x={nowX} y={PAD.top - 7} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
          Teď ({estimation.promile.toFixed(2)} ‰)
        </text>

        {/* Cas ocekavane strizlivosti */}
        {showSoberMarker && soberMs !== null && (
          <g>
            <circle
              cx={toX(soberMs)} cy={toY(estimation.targetPromile)} r="4"
              fill="var(--surface)" stroke="var(--accent)" strokeWidth="2"
            />
            <text
              x={Math.min(toX(soberMs), WIDTH - PAD.right - 22)}
              y={toY(estimation.targetPromile) - 9}
              textAnchor="middle" fontSize="11" fill="var(--accent)" fontWeight="600"
            >
              {formatTime(soberMs)}
            </text>
          </g>
        )}

        {/* Popisky osy X */}
        {xTicks.map((tick) => (
          <text key={tick.ms} x={tick.x} y={HEIGHT - 10} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {tick.label}
          </text>
        ))}
      </svg>

      <div className="chart-legend">
        <span>
          <i className="legend-line solid" /> Průběh (minulost)
        </span>
        <span>
          <i className="legend-line dashed" /> Predikce odbourávání
        </span>
        <span>
          <i className="legend-line limit" /> Hranice 0,5 ‰
        </span>
      </div>
    </div>
  )
}
