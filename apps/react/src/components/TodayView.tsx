// Autor: Jan Raška
// Zalozka Dnes - tabulka vypitych drinku s inline editaci, nahled krivky a bocni panel.

import { useState } from 'react'
import type { ConsumptionEntry } from '@sobrio/shared'
import { useAppStore } from '../store'
import {
  applyTimeInputToIso,
  formatTime,
  isTouchDevice,
  shiftIsoMinutes,
  toTimeInputValue,
} from '../utils'
import { QuickAddPanel } from './QuickAddPanel'
import { BacCurveChart } from './BacCurveChart'

export function TodayView() {
  const entries = useAppStore((state) => state.entries)
  const estimation = useAppStore((state) => state.estimation)
  const addDrink = useAppStore((state) => state.addDrink)
  const removeDrink = useAppStore((state) => state.removeDrink)
  const editDrink = useAppStore((state) => state.editDrink)

  // Stav pro rozpracovanou editaci drzime jen lokalne v komponente, do storu jde az ulozeny vysledek
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState('')
  const [editVolume, setEditVolume] = useState(0)
  const [editAbv, setEditAbv] = useState(0)
  const [editConsumedAt, setEditConsumedAt] = useState('')

  const startEdit = (entry: ConsumptionEntry) => {
    setEditingId(entry.id)
    setEditLabel(entry.label)
    setEditVolume(entry.volumeMl)
    setEditAbv(entry.abvPercent)
    setEditConsumedAt(entry.consumedAt)
  }

  const handleSave = async (id: string) => {
    await editDrink(id, {
      label: editLabel.trim() || 'Drink',
      volumeMl: editVolume,
      abvPercent: editAbv,
      consumedAt: editConsumedAt,
    })
    setEditingId(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') void handleSave(id)
    if (e.key === 'Escape') setEditingId(null)
  }

  return (
    <div className="two-col">
      <div className="main-col">
        <section className="card">
          <div className="section-head">
            <h2>Dnešní záznamy</h2>
            <span className="count-pill">{entries.length} záznamů</span>
          </div>

          {entries.length === 0 ? (
            <div className="empty-state">
              <p>Zatím jste dnes nic nevypili.</p>
              <span className="hint">Klikněte na libovolný oblíbený drink v panelu Rychlé přidání.</span>
            </div>
          ) : (
            <div className="data-table">
              <div className="table-head entries-grid">
                <span>Čas</span>
                <span>Drink</span>
                <span>Objem</span>
                <span>ABV</span>
                <span className="align-right">Akce</span>
              </div>

              <ul className="item-list">
                {entries.map((entry) => {
                  const isEditing = editingId === entry.id

                  if (isEditing) {
                    return (
                      <li
                        key={entry.id}
                        className="item-row editing"
                        // Ulozime az kdyz focus opusti cely radek, ne pri prepinani mezi inputy uvnitr
                        onBlur={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            void handleSave(entry.id)
                          }
                        }}
                      >
                        <input
                          type="time"
                          className="input input-time"
                          value={toTimeInputValue(editConsumedAt)}
                          onChange={(e) =>
                            setEditConsumedAt(applyTimeInputToIso(editConsumedAt, e.target.value))
                          }
                          onKeyDown={(e) => handleKeyDown(e, entry.id)}
                          aria-label="Čas vypití"
                        />
                        <input
                          type="text"
                          className="input input-name"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, entry.id)}
                          aria-label="Název drinku"
                          autoFocus
                        />
                        <label className="inline-unit">
                          <input
                            type="number"
                            className="input input-num"
                            value={editVolume}
                            onChange={(e) => setEditVolume(Number(e.target.value))}
                            onKeyDown={(e) => handleKeyDown(e, entry.id)}
                            aria-label="Objem v mililitrech"
                          />
                          <span>ml</span>
                        </label>
                        <label className="inline-unit">
                          <input
                            type="number"
                            step="0.1"
                            className="input input-small"
                            value={editAbv}
                            onChange={(e) => setEditAbv(Number(e.target.value))}
                            onKeyDown={(e) => handleKeyDown(e, entry.id)}
                            aria-label="Obsah alkoholu v procentech"
                          />
                          <span>%</span>
                        </label>
                        <div className="time-chips">
                          {/* preventDefault na mouseDown brani tomu, aby klik na tlacitko spustil onBlur a zavrel editor */}
                          <button
                            type="button"
                            className="chip"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setEditConsumedAt((prev) => shiftIsoMinutes(prev, -15))}
                          >
                            −15 min
                          </button>
                          <button
                            type="button"
                            className="chip"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => setEditConsumedAt((prev) => shiftIsoMinutes(prev, -30))}
                          >
                            −30 min
                          </button>
                        </div>
                      </li>
                    )
                  }

                  return (
                    <li key={entry.id} className="item-row entries-grid">
                      <span
                        className="tabular muted editable"
                        onDoubleClick={() => startEdit(entry)}
                        onClick={() => isTouchDevice() && startEdit(entry)}
                        title="Dvojklikem upravíte čas a hodnoty"
                      >
                        {formatTime(entry.consumedAt)}
                      </span>

                      <span
                        className="editable entry-title"
                        onDoubleClick={() => startEdit(entry)}
                        onClick={() => isTouchDevice() && startEdit(entry)}
                        title="Dvojklikem upravíte název, objem, % nebo čas"
                      >
                        <strong>{entry.label}</strong>
                      </span>

                      <span
                        className="tabular editable"
                        onDoubleClick={() => startEdit(entry)}
                        onClick={() => isTouchDevice() && startEdit(entry)}
                      >
                        {entry.volumeMl} ml
                      </span>

                      <span
                        className="tabular editable"
                        onDoubleClick={() => startEdit(entry)}
                        onClick={() => isTouchDevice() && startEdit(entry)}
                      >
                        {entry.abvPercent} %
                      </span>

                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-subtle"
                          onClick={() => void addDrink(entry.label, entry.volumeMl, entry.abvPercent)}
                          title="Přidat ještě jeden stejný drink"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          onClick={() => void removeDrink(entry.id)}
                          aria-label={`Smazat ${entry.label}`}
                        >
                          Smazat
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <p className="table-foot-hint">
            Dvojklik na libovolný údaj otevře inline editor (Enter nebo klik mimo uloží, Escape zruší).
          </p>
        </section>

        {/* Živý náhled křivky přímo na hlavní obrazovce */}
        {estimation && (
          <section className="card">
            <div className="section-head">
              <h2>Průběh promile</h2>
              <span className="count-pill">Živý výpočet</span>
            </div>
            <BacCurveChart estimation={estimation} />
          </section>
        )}
      </div>

      <QuickAddPanel />
    </div>
  )
}
