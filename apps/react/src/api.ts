// Autor: Jan Raška
// Komunikace s backendem - jedine misto v Reactu, kde se vola fetch a SSE.

import { eventTypeSchema } from '@sobrio/shared'
import type {
  CreateEntryRequest, //Vstup zaznamu nazev, objem, obsah alkoholu
  EntryMutationResponse, //Vystup zaznamu
  EntryDeletionResponse, //Smazani zaznamu
  Snapshot, //Nacteni dat po reloadu
  UpdateEntryRequest, //Upraveni zaznamu
  CreateCatalogItemRequest, //Vytvoreni polozky katalogu
  CatalogItemResponse, //Vystup polozky katalogu
  CatalogDeletionResponse, //Smazani polozky katalogu
  UpdateCatalogItemRequest, //Upraveni polozky katalogu
  UpdateProfileRequest, //Upraveni profilu
  ProfileResponse, //Vystup profilu
  Estimation, //Odhad promile a krivky
  SessionList, //Seznam seanci
  SessionDetail, //Detail seance vcetne zaznamu a krivky
  SessionResponse, //Odpoved po uprave nebo uzavreni seance
  UpdateSessionRequest, //Prejmenovani seance
  CloseSessionRequest, //Uzavreni seance
} from '@sobrio/shared'

// Vytahne zpravu chyby z backend odpovedi { error: { message } }
async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } }
    if (body?.error?.message) {
      return body.error.message
    }
  } catch {
    // kdyz odpoved neni JSON, vratime zakladni text se statusem
  }
  return `${fallback} (${response.status})`
}

// Vytvoreni zaznamu drinku
export async function createEntry(data: CreateEntryRequest): Promise<EntryMutationResponse> {
  const response = await fetch('/api/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se uložit drink'))
  }
  return response.json() as Promise<EntryMutationResponse>
}

// Smazani zaznamu drinku
export async function deleteEntry(id: string): Promise<EntryDeletionResponse> {
  const response = await fetch(`/api/entries/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se smazat drink'))
  }
  return response.json() as Promise<EntryDeletionResponse>
}

// Nacteni celeho stavu pri startu nebo po SSE udalosti
export async function getSnapshot(): Promise<Snapshot> {
  const response = await fetch('/api/snapshot')

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se načíst data'))
  }
  return response.json() as Promise<Snapshot>
}

// Periodicky prepocet promile a krivky bez stahovani celeho katalogu
export async function getEstimation(): Promise<Estimation> {
  const response = await fetch('/api/estimation')

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se načíst odhad'))
  }
  return response.json() as Promise<Estimation>
}

// Uprava zaznamu drinku (inline editace)
export async function updateEntry(id: string, data: UpdateEntryRequest): Promise<EntryMutationResponse> {
  const response = await fetch(`/api/entries/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se upravit drink'))
  }
  return response.json() as Promise<EntryMutationResponse>
}

// Přidání drinku do katalogu
export async function createCatalogItem(data: CreateCatalogItemRequest): Promise<CatalogItemResponse> {
  const response = await fetch('/api/catalog', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se vytvořit položku v katalogu'))
  }
  return response.json() as Promise<CatalogItemResponse>
}

// Smazání drinku z katalogu
export async function deleteCatalogItem(id: string): Promise<CatalogDeletionResponse> {
  const response = await fetch(`/api/catalog/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se smazat položku z katalogu'))
  }
  return response.json() as Promise<CatalogDeletionResponse>
}

// Úprava drinku v katalogu
export async function updateCatalogItem(id: string, data: UpdateCatalogItemRequest): Promise<CatalogItemResponse> {
  const response = await fetch(`/api/catalog/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se upravit položku v katalogu'))
  }
  return response.json() as Promise<CatalogItemResponse>
}

// Úprava profilu
export async function updateProfile(data: UpdateProfileRequest): Promise<ProfileResponse> {
  const response = await fetch('/api/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se upravit profil'))
  }
  return response.json() as Promise<ProfileResponse>
}

// Seznam všech seancí (aktivní i uzavřené)
export async function getSessions(): Promise<SessionList> {
  const response = await fetch('/api/sessions')

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se načíst historii seancí'))
  }
  return response.json() as Promise<SessionList>
}

// Detail jedné seance včetně jejích drinků a křivky
export async function getSessionDetail(id: string): Promise<SessionDetail> {
  const response = await fetch(`/api/sessions/${id}`)

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se načíst detail seance'))
  }
  return response.json() as Promise<SessionDetail>
}

// Přejmenování seance
export async function updateSession(id: string, data: UpdateSessionRequest): Promise<SessionResponse> {
  const response = await fetch(`/api/sessions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se upravit seanci'))
  }
  return response.json() as Promise<SessionResponse>
}

// Uzavření aktivní seance
export async function closeSession(id: string, data: CloseSessionRequest = {}): Promise<SessionResponse> {
  const response = await fetch(`/api/sessions/${id}/close`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response, 'Nepodařilo se uzavřít seanci'))
  }
  return response.json() as Promise<SessionResponse>
}

// Pripojeni na SSE stream ze serveru; pri zmene v jinem okne zavola callback
export function subscribeToEvents(onChange: () => void): () => void {
  const source = new EventSource('/api/events')
  const handler = () => onChange()

  // registrujeme vsechny typy udalosti ze sdileneho kontraktu
  eventTypeSchema.options.forEach((type) => {
    source.addEventListener(type, handler)
  })

  return () => source.close()
}
