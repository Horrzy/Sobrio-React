// Autor: Jan Raška
// Zalozka Profil - inline uprava vahy, pohlavi, rychlosti odbouravani a cile strizlivosti.

import { useState } from 'react'
import { useAppStore } from '../store'
import { isTouchDevice } from '../utils'

type ProfileField = 'weight' | 'sex' | 'elimination' | 'target'

export function ProfileView() {
  const profile = useAppStore((state) => state.profile)
  const editProfile = useAppStore((state) => state.editProfile)

  // Docasne hodnoty pro prave editovanou dlazdici profilu
  const [editingField, setEditingField] = useState<ProfileField | null>(null)
  const [tempWeight, setTempWeight] = useState(80)
  const [tempSex, setTempSex] = useState<'m' | 'f'>('m')
  const [tempElimination, setTempElimination] = useState(0.15)
  const [tempTarget, setTempTarget] = useState(0)

  const openField = (field: ProfileField) => {
    if (!profile) return
    setTempWeight(profile.weightKg)
    setTempSex(profile.sex === 'f' ? 'f' : 'm')
    setTempElimination(profile.eliminationRatePerHour)
    setTempTarget(profile.targetPromile)
    setEditingField(field)
  }

  return (
    <section className="card">
      <div className="section-head">
        <h2>Uživatelský profil a metabolismus</h2>
      </div>
      <p className="hint">
        Parametry přímo vstupují do Widmarkova výpočtu.
      </p>

      {!profile ? (
        <p className="hint">Načítám profil…</p>
      ) : (
        <div className="profile-grid">
          {/* Tělesná hmotnost */}
          <div className="profile-tile">
            <span className="metric-label">Tělesná hmotnost</span>
            {editingField === 'weight' ? (
              <label className="inline-unit profile-edit">
                <input
                  type="number"
                  className="input input-profile"
                  value={tempWeight}
                  onChange={(e) => setTempWeight(Number(e.target.value))}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter') {
                      await editProfile({ weightKg: tempWeight })
                      setEditingField(null)
                    }
                    if (e.key === 'Escape') setEditingField(null)
                  }}
                  onBlur={async () => {
                    await editProfile({ weightKg: tempWeight })
                    setEditingField(null)
                  }}
                  autoFocus
                />
                <span>kg</span>
              </label>
            ) : (
              <div
                className="profile-value tabular editable"
                onDoubleClick={() => openField('weight')}
                onClick={() => {
                  if (isTouchDevice()) openField('weight')
                }}
                title="Dvojklikem upravíte hmotnost"
              >
                {profile.weightKg} kg
              </div>
            )}
            <span className="profile-note">Určuje distribuční objem krve</span>
          </div>

          {/* Biologické pohlaví */}
          <div className="profile-tile">
            <span className="metric-label">Biologické pohlaví</span>
            {editingField === 'sex' ? (
              <div className="profile-edit">
                <select
                  className="input input-select"
                  value={tempSex}
                  onChange={async (e) => {
                    const nextSex = e.target.value as 'm' | 'f'
                    setTempSex(nextSex)
                    await editProfile({ sex: nextSex })
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditingField(null)
                  }}
                  autoFocus
                >
                  <option value="m">Muž</option>
                  <option value="f">Žena</option>
                </select>
              </div>
            ) : (
              <div
                className="profile-value editable"
                onDoubleClick={() => openField('sex')}
                onClick={() => {
                  if (isTouchDevice()) openField('sex')
                }}
                title="Dvojklikem upravíte pohlaví"
              >
                {profile.sex === 'f' ? 'Žena' : 'Muž'}
              </div>
            )}
            <span className="profile-note">
              Widmarkův faktor r = {profile.sex === 'f' ? '0,55' : '0,68'}
            </span>
          </div>

          {/* Rychlost odbourávání */}
          <div className="profile-tile">
            <span className="metric-label">Odbourávání játry (β)</span>
            {editingField === 'elimination' ? (
              <label className="inline-unit profile-edit">
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  max="0.2"
                  className="input input-profile"
                  value={tempElimination}
                  onChange={(e) => setTempElimination(Number(e.target.value))}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter') {
                      await editProfile({ eliminationRatePerHour: tempElimination })
                      setEditingField(null)
                    }
                    if (e.key === 'Escape') setEditingField(null)
                  }}
                  onBlur={async () => {
                    await editProfile({ eliminationRatePerHour: tempElimination })
                    setEditingField(null)
                  }}
                  autoFocus
                />
                <span>‰ / h</span>
              </label>
            ) : (
              <div
                className="profile-value tabular editable"
                onDoubleClick={() => openField('elimination')}
                onClick={() => {
                  if (isTouchDevice()) openField('elimination')
                }}
                title="Dvojklikem upravíte rychlost odbourávání (0,10–0,20 ‰/h)"
              >
                {profile.eliminationRatePerHour.toFixed(2)} ‰ / h
              </div>
            )}
            <span className="profile-note">Běžný rozsah 0,10 – 0,20 ‰/h</span>
          </div>

          {/* Cílová hranice střízlivosti */}
          <div className="profile-tile">
            <span className="metric-label">Cíl střízlivosti</span>
            {editingField === 'target' ? (
              <div className="profile-edit">
                <select
                  className="input input-select"
                  value={tempTarget}
                  onChange={async (e) => {
                    const nextTarget = Number(e.target.value)
                    setTempTarget(nextTarget)
                    await editProfile({ targetPromile: nextTarget })
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditingField(null)
                  }}
                  autoFocus
                >
                  <option value={0}>0,0 ‰ (plná střízlivost)</option>
                  <option value={0.5}>0,5 ‰ (podlimitní)</option>
                </select>
              </div>
            ) : (
              <div
                className="profile-value tabular editable"
                onDoubleClick={() => openField('target')}
                onClick={() => {
                  if (isTouchDevice()) openField('target')
                }}
                title="Dvojklikem změníte cílovou hranici střízlivosti"
              >
                {profile.targetPromile.toFixed(1)} ‰
              </div>
            )}
            <span className="profile-note">Hranice pro odpočet času</span>
          </div>
        </div>
      )}
    </section>
  )
}
