// Autor: Tým / Společné
// Evidence konzumace: záznamy, automatické založení aktivní seance a přepočet odhadu.

import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  createEntryRequestSchema,
  updateEntryRequestSchema,
  type EntryDeletionResponse,
  type EntryMutationResponse,
} from '@sobrio/shared'
import { badRequest, notFound } from '../errors'
import {
  deleteEntry,
  deleteSession,
  getCatalogItem,
  getActiveSession,
  getEntry,
  getSession,
  insertEntry,
  insertSession,
  listSessionEntries,
  updateEntry,
  updateSession,
} from '../db/store'
import { estimateFromDatabase } from '../services/estimation'
import type { RouteContext } from '../context'

const idParamsSchema = z.object({ id: z.uuid() })

type DrinkParts = { label: string; volumeMl: number; abvPercent: number }
type DrinkInput = { label?: string; volumeMl?: number; abvPercent?: number }

export function entriesRoutes(app: FastifyInstance, context: RouteContext) {
  const { db, hub } = context

  /**
   * Záznam je snapshot: z katalogu se berou jen chybějící hodnoty, nikdy se nepřepisují
   * hodnoty zadané klientem (jinak by editace katalogu změnila historii).
   */
  const resolveDrinkParts = (catalogItemId: string | null | undefined, input: DrinkInput): DrinkParts => {
    const item = catalogItemId ? getCatalogItem(db, catalogItemId) : null
    if (catalogItemId && !item) throw notFound('Položka katalogu neexistuje.')

    const label = input.label ?? item?.name
    const volumeMl = input.volumeMl ?? item?.volumeMl
    const abvPercent = input.abvPercent ?? item?.abvPercent
    if (label === undefined) throw badRequest('Chybí název nápoje (label) nebo platný catalogItemId.')
    if (volumeMl === undefined) throw badRequest('Chybí objem (volumeMl) nebo platný catalogItemId.')
    if (abvPercent === undefined) throw badRequest('Chybí obsah alkoholu (abvPercent) nebo platný catalogItemId.')
    return { label, volumeMl, abvPercent }
  }

  app.post('/api/entries', async (request, reply): Promise<EntryMutationResponse> => {
    const input = createEntryRequestSchema.parse(request.body)
    const parts = resolveDrinkParts(input.catalogItemId, input)
    const consumedAt = input.consumedAt ?? new Date().toISOString()
    const consumedAtMs = Date.parse(consumedAt)

    // První záznam zakládá aktivní seanci; starší záznam posune její začátek.
    let session = getActiveSession(db)
    if (!session) {
      session = insertSession(db, consumedAt)
      hub.publish('session.created', session.id)
    } else if (Date.parse(session.startedAt) > consumedAtMs) {
      session = updateSession(db, session.id, { startedAt: consumedAt }) ?? session
      hub.publish('session.updated', session.id)
    }

    const entry = insertEntry(db, {
      catalogItemId: input.catalogItemId ?? null,
      label: parts.label,
      volumeMl: parts.volumeMl,
      abvPercent: parts.abvPercent,
      consumedAt,
      sessionId: session.id,
      note: input.note ?? null,
    })

    hub.publish('entry.created', entry.id)
    reply.status(201)
    return { entry, session, estimation: estimateFromDatabase(db) }
  })

  app.patch('/api/entries/:id', async (request): Promise<EntryMutationResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const patch = updateEntryRequestSchema.parse(request.body)
    const entry = updateEntry(db, id, patch)
    if (!entry) throw notFound('Záznam neexistuje.')

    const session = getSession(db, entry.sessionId)
    if (!session) throw notFound('Seance záznamu neexistuje.')

    // Posun záznamu před začátek seance musí posunout i seanci, jinak by vznikla díra.
    const shifted =
      Date.parse(session.startedAt) > Date.parse(entry.consumedAt)
        ? updateSession(db, session.id, { startedAt: entry.consumedAt })
        : null
    if (shifted) hub.publish('session.updated', shifted.id)
    hub.publish('entry.updated', entry.id)
    return {
      entry,
      session: shifted ?? session,
      estimation: estimateFromDatabase(db),
    }
  })

  app.delete('/api/entries/:id', async (request): Promise<EntryDeletionResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const entry = getEntry(db, id)
    if (!entry) throw notFound('Záznam neexistuje.')
    deleteEntry(db, id)

    // Běžící seance bez záznamů a bez jména nemá co představovat — zaniká s posledním záznamem.
    const session = getSession(db, entry.sessionId)
    if (
      session &&
      session.endedAt === null &&
      session.name === null &&
      listSessionEntries(db, session.id).length === 0
    ) {
      deleteSession(db, session.id)
      hub.publish('session.deleted', session.id)
    }

    hub.publish('entry.deleted', id)
    return { deletedId: id, estimation: estimateFromDatabase(db) }
  })
}
