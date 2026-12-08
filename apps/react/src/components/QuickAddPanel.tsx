// Autor: Jan Raška
// Bocni panel s oblibenymi drinky z katalogu pro zapis jednim kliknutim.

import { useAppStore } from '../store'

export function QuickAddPanel() {
  const catalog = useAppStore((state) => state.catalog)
  const addDrink = useAppStore((state) => state.addDrink)

  const favorites = catalog.filter((item) => item.isFavorite)

  return (
    <aside className="card side-panel" aria-label="Rychlé přidání drinku">
      <div className="side-panel-head">
        <h2>Rychlé přidání</h2>
        <span className="side-panel-sub">1 klik = zápis do aktivní seance</span>
      </div>

      {favorites.length === 0 ? (
        <p className="hint">
          Označte drinky v Katalogu hvězdičkou (★) pro rychlý zápis jedním kliknutím.
        </p>
      ) : (
        <div className="quick-list">
          {favorites.map((item) => (
            <button
              key={item.id}
              type="button"
              className="quick-tile"
              onClick={() => void addDrink(item.name, item.volumeMl, item.abvPercent)}
            >
              <span className="quick-tile-info">
                <strong>{item.name}</strong>
                <span className="quick-tile-meta">
                  {item.volumeMl} ml · {item.abvPercent} %
                </span>
              </span>
              <span className="quick-tile-plus" aria-hidden="true">
                +
              </span>
            </button>
          ))}
        </div>
      )}
    </aside>
  )
}
