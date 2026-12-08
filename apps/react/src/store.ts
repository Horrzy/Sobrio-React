// Autor: Jan Raška
// ViewModel (Zustand) - drzi aplikacni stav mimo React komponenty a vola api.ts

import { create } from 'zustand'
import type {
  ConsumptionEntry,
  UpdateEntryRequest,
  DrinkCatalogItem,
  UpdateCatalogItemRequest,
  UserProfile,
  UpdateProfileRequest,
  Estimation,
  SessionSummary,
  SessionDetail,
} from '@sobrio/shared'
import {
  createEntry,
  deleteEntry,
  updateEntry,
  getSnapshot,
  getEstimation,
  createCatalogItem,
  deleteCatalogItem,
  updateCatalogItem,
  updateProfile,
  getSessions,
  getSessionDetail,
  updateSession,
  closeSession,
  subscribeToEvents,
} from './api'

export type UndoNotice = {
  label: string
  restore: () => Promise<void>
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

// Tvar celeho storu (data + akce pro komponenty)
type AppState = {
  errorMessage: string | null
  undoNotice: UndoNotice | null
  clearError: () => void
  performUndo: () => Promise<void>
  dismissUndo: () => void

  currentPromile: number
  entries: ConsumptionEntry[]
  peakPromile: number
  soberAt: string | null

  addDrink: (label: string, volumeMl: number, abvPercent: number) => Promise<void>
  removeDrink: (id: string) => Promise<void>
  editDrink: (id: string, data: UpdateEntryRequest) => Promise<void>

  catalog: DrinkCatalogItem[]
  addCatalogItem: (name: string, volumeMl: number, abvPercent: number) => Promise<DrinkCatalogItem | null>
  removeCatalogItem: (id: string) => Promise<void>
  toggleFavoriteCatalogItem: (id: string) => Promise<void>
  editCatalogItem: (id: string, data: UpdateCatalogItemRequest) => Promise<void>

  profile: UserProfile | null
  editProfile: (data: UpdateProfileRequest) => Promise<void>

  estimation: Estimation | null
  refreshEstimation: () => Promise<void>

  sessions: SessionSummary[]
  activeSessionId: string | null
  selectedSessionDetail: SessionDetail | null
  loadSessions: () => Promise<void>
  selectSessionDetail: (id: string | null) => Promise<void>
  renameSession: (id: string, name: string | null) => Promise<void>
  finishSession: (id: string) => Promise<void>

  loadInitialData: () => Promise<void>
  startSync: () => void
  stopSync: () => void
}

// Casovace a SSE odpojovac mimo stav, jejich zmena nema prekreslovat UI
let stopEvents: (() => void) | null = null
let refreshTimer: number | null = null
let undoTimer: number | null = null

export const useAppStore = create<AppState>((set, get) => {
  // Zobrazi Undo listu na 6 sekund, pri dalsim smazani prepsani casovace
  const showUndo = (notice: UndoNotice) => {
    if (undoTimer) {
      clearTimeout(undoTimer)
    }
    set({ undoNotice: notice })
    undoTimer = window.setTimeout(() => {
      set({ undoNotice: null })
      undoTimer = null
    }, 6_000)
  }

  return {
    // Výchozí stav
    errorMessage: null,
    undoNotice: null,
    currentPromile: 0,
    entries: [],
    peakPromile: 0,
    soberAt: null,
    catalog: [],
    profile: null,
    estimation: null,
    sessions: [],
    activeSessionId: null,
    selectedSessionDetail: null,

    clearError: () => set({ errorMessage: null }),

    dismissUndo: () => {
      if (undoTimer) {
        clearTimeout(undoTimer)
        undoTimer = null
      }
      set({ undoNotice: null })
    },

    performUndo: async () => {
      const current = get().undoNotice
      if (!current) return
      get().dismissUndo()
      try {
        await current.restore()
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se vrátit smazanou položku.') })
      }
    },

    // Pridani drinku - server vrati rovnou zaznam i novy odhad promile
    addDrink: async (label: string, volumeMl: number, abvPercent: number) => {
      try {
        const response = await createEntry({ label, volumeMl, abvPercent })

        set({
          errorMessage: null,
          currentPromile: response.estimation.promile,
          peakPromile: response.estimation.peakPromile,
          soberAt: response.estimation.soberAt,
          entries: [response.entry, ...get().entries],
          estimation: response.estimation,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se přidat drink.') })
      }
    },

    // Smazani drinku s moznosti Undo (pred smazanim si ulozime puvodni polozku)
    removeDrink: async (id: string) => {
      const removed = get().entries.find((entry) => entry.id === id)
      try {
        const response = await deleteEntry(id)

        set({
          errorMessage: null,
          currentPromile: response.estimation.promile,
          peakPromile: response.estimation.peakPromile,
          soberAt: response.estimation.soberAt,
          entries: get().entries.filter((entry) => entry.id !== id),
          estimation: response.estimation,
        })

        if (removed) {
          showUndo({
            label: `Smazán drink: ${removed.label} (${removed.volumeMl} ml)`,
            restore: async () => {
              // Obnovi drink na backendu se stejnym puvodnim casem vypiti
              const restored = await createEntry({
                catalogItemId: removed.catalogItemId,
                label: removed.label,
                volumeMl: removed.volumeMl,
                abvPercent: removed.abvPercent,
                consumedAt: removed.consumedAt,
                note: removed.note,
              })
              const nextEntries = [restored.entry, ...get().entries].sort(
                (a, b) => Date.parse(b.consumedAt) - Date.parse(a.consumedAt),
              )
              set({
                errorMessage: null,
                currentPromile: restored.estimation.promile,
                peakPromile: restored.estimation.peakPromile,
                soberAt: restored.estimation.soberAt,
                entries: nextEntries,
                estimation: restored.estimation,
              })
            },
          })
        }
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se smazat drink.') })
      }
    },

    // Uprava drinku (pri zmene casu se seznam hned seradi chronologicky)
    editDrink: async (id: string, data: UpdateEntryRequest) => {
      try {
        const response = await updateEntry(id, data)
        const updatedEntries = get()
          .entries.map((entry) => (entry.id === id ? response.entry : entry))
          .sort((a, b) => Date.parse(b.consumedAt) - Date.parse(a.consumedAt))

        set({
          errorMessage: null,
          currentPromile: response.estimation.promile,
          peakPromile: response.estimation.peakPromile,
          soberAt: response.estimation.soberAt,
          entries: updatedEntries,
          estimation: response.estimation,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se upravit drink.') })
      }
    },

    // Vytvori novou polozku rovnou v backendu a vrati ji pro okamzitou inline editaci
    addCatalogItem: async (name: string, volumeMl: number, abvPercent: number) => {
      try {
        const response = await createCatalogItem({ name, volumeMl, abvPercent, iconKey: 'drink' })
        set({
          errorMessage: null,
          catalog: [...get().catalog, response.item],
        })
        return response.item
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se přidat položku do katalogu.') })
        return null
      }
    },

    // Smazání drinku z nabídky
    removeCatalogItem: async (id: string) => {
      const removed = get().catalog.find((item) => item.id === id)
      try {
        await deleteCatalogItem(id)
        set({
          errorMessage: null,
          catalog: get().catalog.filter((item) => item.id !== id),
        })

        if (removed) {
          showUndo({
            label: `Odebráno z katalogu: ${removed.name}`,
            restore: async () => {
              const restored = await createCatalogItem({
                name: removed.name,
                volumeMl: removed.volumeMl,
                abvPercent: removed.abvPercent,
                iconKey: removed.iconKey,
                isFavorite: removed.isFavorite,
              })
              set({
                errorMessage: null,
                catalog: [...get().catalog, restored.item],
              })
            },
          })
        }
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se smazat položku z katalogu.') })
      }
    },

    // Přepnutí hvězdičky oblíbeného
    toggleFavoriteCatalogItem: async (id: string) => {
      const item = get().catalog.find((i) => i.id === id)
      if (!item) return

      try {
        const response = await updateCatalogItem(id, {
          isFavorite: !item.isFavorite,
        })
        set({
          errorMessage: null,
          catalog: get().catalog.map((i) => (i.id === id ? response.item : i)),
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se upravit oblíbenost drinku.') })
      }
    },

    editCatalogItem: async (id: string, data: UpdateCatalogItemRequest) => {
      try {
        const response = await updateCatalogItem(id, data)
        set({
          errorMessage: null,
          // Najde položku se shodným ID a nahradí ji upravenou verzí ze serveru
          catalog: get().catalog.map((item) => (item.id === id ? response.item : item)),
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se upravit položku v katalogu.') })
      }
    },

    // Úprava profilu
    editProfile: async (data: UpdateProfileRequest) => {
      try {
        // Ulozeni noveho profilu
        const response = await updateProfile(data)
        // Aktualizace odhadu
        const snapshot = await getSnapshot()
        set({
          errorMessage: null,
          profile: response.profile,
          currentPromile: snapshot.estimation.promile,
          peakPromile: snapshot.estimation.peakPromile,
          soberAt: snapshot.estimation.soberAt,
          estimation: snapshot.estimation,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se upravit profil.') })
      }
    },

    // Nacteni vychozich dat pri startu a po SSE udalostech
    loadInitialData: async () => {
      try {
        const [snapshot, sessionList] = await Promise.all([getSnapshot(), getSessions()])
        set({
          errorMessage: null,
          currentPromile: snapshot.estimation.promile,
          peakPromile: snapshot.estimation.peakPromile,
          soberAt: snapshot.estimation.soberAt,
          entries: snapshot.entries,
          catalog: snapshot.catalog,
          profile: snapshot.profile,
          estimation: snapshot.estimation,
          sessions: sessionList.sessions,
          activeSessionId: sessionList.activeSessionId,
        })
      } catch (error) {
        set({
          errorMessage: toErrorMessage(error, 'Nepodařilo se připojit k serveru.'),
        })
      }
    },

    // Obnovení seznamu seancí
    loadSessions: async () => {
      try {
        const sessionList = await getSessions()
        set({
          errorMessage: null,
          sessions: sessionList.sessions,
          activeSessionId: sessionList.activeSessionId,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se načíst historii seancí.') })
      }
    },

    // Načtení nebo zavření inline detailu vybrané seance
    selectSessionDetail: async (id: string | null) => {
      if (!id) {
        set({ selectedSessionDetail: null })
        return
      }
      try {
        const detail = await getSessionDetail(id)
        set({ errorMessage: null, selectedSessionDetail: detail })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se načíst detail seance.') })
      }
    },

    // Inline přejmenování seance
    renameSession: async (id: string, name: string | null) => {
      try {
        const response = await updateSession(id, { name })
        const currentDetail = get().selectedSessionDetail
        set({
          errorMessage: null,
          sessions: get().sessions.map((s) => (s.session.id === id ? response.session : s)),
          selectedSessionDetail:
            currentDetail && currentDetail.summary.session.id === id
              ? { ...currentDetail, summary: response.session }
              : currentDetail,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se přejmenovat seanci.') })
      }
    },

    // Uzavření aktivní seance
    finishSession: async (id: string) => {
      try {
        await closeSession(id)
        await get().loadInitialData()
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se uzavřít seanci.') })
      }
    },

    // Periodický přepočet promile a křivky (když plyne čas bez klikání)
    refreshEstimation: async () => {
      try {
        const estimation = await getEstimation()
        set({
          estimation,
          currentPromile: estimation.promile,
          peakPromile: estimation.peakPromile,
          soberAt: estimation.soberAt,
        })
      } catch (error) {
        set({ errorMessage: toErrorMessage(error, 'Nepodařilo se obnovit odhad promile.') })
      }
    },

    // Zapne SSE synchronizaci mezi okny + 20s casovac pro posun promile v case
    startSync: () => {
      if (!stopEvents) {
        stopEvents = subscribeToEvents(() => {
          void get().loadInitialData()
        })
      }
      if (!refreshTimer) {
        refreshTimer = window.setInterval(() => {
          void get().refreshEstimation()
        }, 20_000)
      }
    },

    // Uklid spojeni a casovacu pri odpojeni aplikace
    stopSync: () => {
      if (stopEvents) {
        stopEvents()
        stopEvents = null
      }
      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }
      if (undoTimer) {
        clearTimeout(undoTimer)
        undoTimer = null
      }
    },
  }
})
