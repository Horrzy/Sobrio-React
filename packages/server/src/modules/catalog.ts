// Autor: Tým / Společné
// Katalog drinků: CRUD nad oblíbenými a vlastními položkami.

import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  catalogItemResponseSchema,
  catalogListSchema,
  catalogDeletionResponseSchema,
  createCatalogItemRequestSchema,
  updateCatalogItemRequestSchema,
  type CatalogDeletionResponse,
  type CatalogItemResponse,
  type CatalogList,
} from '@sobrio/shared'
import { notFound } from '../errors'
import {
  deleteCatalogItem,
  insertCatalogItem,
  listCatalog,
  updateCatalogItem,
} from '../db/store'
import type { RouteContext } from '../context'

const idParamsSchema = z.object({ id: z.uuid() })

export function catalogRoutes(app: FastifyInstance, context: RouteContext) {
  const { db, hub } = context

  app.get('/api/catalog', async (): Promise<CatalogList> => ({ items: listCatalog(db) }))

  app.post('/api/catalog', async (request, reply): Promise<CatalogItemResponse> => {
    const input = createCatalogItemRequestSchema.parse(request.body)
    const item = insertCatalogItem(db, input)
    hub.publish('catalog.created', item.id)
    reply.status(201)
    return { item }
  })

  app.patch('/api/catalog/:id', async (request): Promise<CatalogItemResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    const patch = updateCatalogItemRequestSchema.parse(request.body)
    const item = updateCatalogItem(db, id, patch)
    if (!item) throw notFound('Položka katalogu neexistuje.')
    hub.publish('catalog.updated', item.id)
    return { item }
  })

  app.delete('/api/catalog/:id', async (request): Promise<CatalogDeletionResponse> => {
    const { id } = idParamsSchema.parse(request.params)
    if (!deleteCatalogItem(db, id)) throw notFound('Položka katalogu neexistuje.')
    hub.publish('catalog.deleted', id)
    return { deletedId: id }
  })
}
