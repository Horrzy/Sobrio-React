// Autor: Jan Raška
// Zalozka Historie - seznam seanci, inline prejmenovani, uzavreni a rozbalovaci detail bez modalu.

import { useState } from 'react'
import type { SessionSummary } from '@sobrio/shared'
import { useAppStore } from '../store'
import { formatDateTime, formatTime, isTouchDevice } from '../utils'
import { BacCurveChart } from './BacCurveChart'

export function HistoryView() {
  const sessions = useAppStore((state) => state.sessions)
  const selectedSessionDetail = useAppStore((state) => state.selectedSessionDetail)
  const selectSessionDetail = useAppStore((state) => state.selectSessionDetail)
  const renameSession = useAppStore((state) => state.renameSession)
  const finishSession = useAppStore((state) => state.finishSession)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const startRename = (summary: SessionSummary) => {
    setEditingId(summary.session.id)
    setEditName(summary.session.name ?? '')
  }

  const handleSaveName = async (id: string) => {
    const trimmed = editName.trim()
    await renameSession(id, trimmed.length > 0 ? trimmed : null)
    setEditingId(null)
  }

  const toggleDetail = (id: string) => {
    if (selectedSessionDetail?.summary.session.id === id) {
      void selectSessionDetail(null)
    } else {
      void selectSessionDetail(id)
    }
  }

  return (
    <section className="card">
      <h2>Historie seancí</h2>
      <p className="hint">
        Dvojklikem na název seance ji můžete pojmenovat (Enter nebo klik mimo = uložit). Aktivní seanci lze uzavřít, aby další drink začal nový večer.
      </p>

      {sessions.length === 0 ? (
        <p className="hint">Zatím nemáte žádné zaznamenané seance. Přidejte první drink na záložce Dnes.</p>
      ) : (
        <ul className="session-list">
          {sessions.map((summary) => {
            const { session } = summary
            const isActive = session.endedAt === null
            const isEditing = editingId === session.id
            const isExpanded = selectedSessionDetail?.summary.session.id === session.id

            return (
              <li key={session.id} className="session-card">
                <div className="session-card-head">
                  <div className="session-title-wrap">
                    {isEditing ? (
                      <input
                        type="text"
                        className="input input-session-name"
                        placeholder="Název večera (např. Páteční kvíz)"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveName(session.id)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        onBlur={() => void handleSaveName(session.id)}
                        autoFocus
                      />
                    ) : (
                      <strong
                        className="editable session-name"
                        onDoubleClick={() => startRename(summary)}
                        onClick={() => {
                          if (isTouchDevice()) startRename(summary)
                        }}
                        title="Dvojklikem pojmenujete seanci"
                      >
                        {session.name ?? 'Nepojmenovaná seance'}
                      </strong>
                    )}

                    <span className={isActive ? 'band-badge' : 'session-time'} data-band={isActive ? 'below-limit' : undefined}>
                      {isActive
                        ? `Aktivní od ${formatDateTime(session.startedAt)}`
                        : `${formatDateTime(session.startedAt)} – ${formatTime(session.endedAt!)}`}
                    </span>
                  </div>

                  <div className="row-actions">
                    {isActive && (
                      <button
                        type="button"
                        className="btn btn-subtle"
                        onClick={() => void finishSession(session.id)}
                      >
                        Uzavřít seanci
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn"
                      onClick={() => toggleDetail(session.id)}
                    >
                      {isExpanded ? 'Skrýt detail' : 'Detail'}
                    </button>
                  </div>
                </div>

                <div className="session-meta">
                  <span>
                    Drinků: <strong>{summary.drinks}</strong>
                  </span>
                  <span>
                    Alkohol: <strong>{summary.grams.toFixed(1)} g</strong>
                  </span>
                  <span>
                    Energie: <strong>{Math.round(summary.calories)} kcal</strong>
                  </span>
                  <span>
                    Maximum: <strong>{summary.peakPromile.toFixed(2)} ‰</strong>
                  </span>
                </div>

                {isExpanded && selectedSessionDetail && (
                  <div className="session-detail-panel">
                    {/* Znovu pouzijeme stejnou komponentu grafu jako na Dnes a Krivce */}
                    <BacCurveChart estimation={selectedSessionDetail.estimation} />

                    {selectedSessionDetail.entries.length > 0 && (
                      <ul className="session-detail-entries">
                        {selectedSessionDetail.entries.map((entry) => (
                          <li key={entry.id}>
                            <span>
                              <strong>{entry.label}</strong> ({entry.volumeMl} ml, {entry.abvPercent} %)
                            </span>
                            <span className="muted">{formatTime(entry.consumedAt)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
