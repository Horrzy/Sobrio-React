// Autor: Jan Raška
// Zalozka Katalog - sprava nabidky drinku, hvezdicky pro oblibene a inline editace.

import { useState } from 'react'
import type { DrinkCatalogItem } from '@sobrio/shared'
import { useAppStore } from '../store'
import { isTouchDevice } from '../utils'
import { QuickAddPanel } from './QuickAddPanel'

export function CatalogView() {
  const catalog = useAppStore((state) => state.catalog)
  const addCatalogItem = useAppStore((state) => state.addCatalogItem)
  const removeCatalogItem = useAppStore((state) => state.removeCatalogItem)
  const toggleFavoriteCatalogItem = useAppStore((state) => state.toggleFavoriteCatalogItem)
  const editCatalogItem = useAppStore((state) => state.editCatalogItem)

  // Lokalni stav jen pro prave editovany radek
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editVolume, setEditVolume] = useState(0)
  const [editAbv, setEditAbv] = useState(0)

  const favoriteCount = catalog.filter((item) => item.isFavorite).length

  const startEdit = (item: DrinkCatalogItem) => {
    setEditingId(item.id)
    setEditName(item.name)
    setEditVolume(item.volumeMl)
    setEditAbv(item.abvPercent)
  }

  // Nejdriv polozku vytvorime primo v backendu (zadny draft formular) a hned ji otevreme v editoru
  const handleAdd = async () => {
    const created = await addCatalogItem('Nový drink', 500, 5.0)
    if (!created) return
    startEdit(created)
  }

  const handleSave = async (id: string) => {
    await editCatalogItem(id, {
      name: editName.trim() || 'Nový drink',
      volumeMl: editVolume,
      abvPercent: editAbv,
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
            <h2>Katalog nápojů</h2>
            <span className="count-pill">
              {catalog.length} položek · {favoriteCount} oblíbených
            </span>
          </div>

          <div className="data-table">
            <div className="table-head catalog-grid">
              <span>Drink</span>
              <span>Objem</span>
              <span>ABV</span>
              <span className="align-center">Oblíbené</span>
              <span className="align-right">Akce</span>
            </div>

            <ul className="item-list">
              {catalog.map((item) => {
                const isEditing = editingId === item.id

                if (isEditing) {
                  return (
                    <li
                      key={item.id}
                      className="item-row editing"
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                          void handleSave(item.id)
                        }
                      }}
                    >
                      <input
                        type="text"
                        className="input input-name"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onFocus={(e) => e.currentTarget.select()}
                        onKeyDown={(e) => handleKeyDown(e, item.id)}
                        aria-label="Název položky v katalogu"
                        autoFocus
                      />
                      <label className="inline-unit">
                        <input
                          type="number"
                          className="input input-num"
                          value={editVolume}
                          onChange={(e) => setEditVolume(Number(e.target.value))}
                          onKeyDown={(e) => handleKeyDown(e, item.id)}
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
                          onKeyDown={(e) => handleKeyDown(e, item.id)}
                          aria-label="Obsah alkoholu v procentech"
                        />
                        <span>%</span>
                      </label>
                    </li>
                  )
                }

                return (
                  <li key={item.id} className="item-row catalog-grid">
                    <span
                      className="editable entry-title"
                      onDoubleClick={() => startEdit(item)}
                      onClick={() => isTouchDevice() && startEdit(item)}
                      title="Dvojklikem upravíte hodnoty v katalogu"
                    >
                      <strong>{item.name}</strong>
                    </span>

                    <span
                      className="tabular editable"
                      onDoubleClick={() => startEdit(item)}
                      onClick={() => isTouchDevice() && startEdit(item)}
                    >
                      {item.volumeMl} ml
                    </span>

                    <span
                      className="tabular editable"
                      onDoubleClick={() => startEdit(item)}
                      onClick={() => isTouchDevice() && startEdit(item)}
                    >
                      {item.abvPercent} %
                    </span>

                    <div className="align-center">
                      <button
                        type="button"
                        className="star-btn"
                        onClick={() => void toggleFavoriteCatalogItem(item.id)}
                        title={item.isFavorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}
                        aria-label={item.isFavorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}
                      >
                        {item.isFavorite ? '★' : '☆'}
                      </button>
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        onClick={() => void removeCatalogItem(item.id)}
                      >
                        Smazat
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="table-add-footer">
            <button type="button" className="btn-inline-add" onClick={() => void handleAdd()}>
              + Přidat vlastní drink
            </button>
            <span className="table-foot-hint">
              Dvojklik na řádek upraví drink; mazání nabízí Undo.
            </span>
          </div>
        </section>
      </div>

      <QuickAddPanel />
    </div>
  )
}
