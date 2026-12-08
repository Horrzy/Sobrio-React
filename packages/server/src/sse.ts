// Autor: Tým / Společné
// SSE hub: drží otevřené klienty a rozesílá události o změnách stavu.

import type { ServerResponse } from 'node:http'
import type { FastifyInstance } from 'fastify'
import { serverEventSchema, type EventType, type ServerEvent } from '@sobrio/shared'

/** Jak často poslat komentář, aby proxy a prohlížeč spojení neuzavřely. */
const HEARTBEAT_MS = 25_000

export type EventHub = {
  /** Otevřený stream; klient dostane `retry` a pak jen změny. */
  subscribe: (response: ServerResponse) => () => void
  publish: (type: EventType, id: string) => void
  close: () => void
}

export function createEventHub(): EventHub {
  const clients = new Set<ServerResponse>()
  const heartbeat = setInterval(() => {
    for (const client of clients) client.write(': heartbeat\n\n')
  }, HEARTBEAT_MS)
  heartbeat.unref()

  return {
    subscribe(response) {
      clients.add(response)
      response.write('retry: 3000\n\n')
      const detach = () => {
        clients.delete(response)
      }
      return detach
    },
    publish(type, id) {
      const event: ServerEvent = {
        type,
        id,
        at: new Date().toISOString(),
      }
      const payload = `event: ${type}\ndata: ${JSON.stringify(serverEventSchema.parse(event))}\n\n`
      for (const client of clients) client.write(payload)
    },
    close() {
      clearInterval(heartbeat)
      for (const client of clients) client.end()
      clients.clear()
    },
  }
}

export function eventRoutes(app: FastifyInstance, hub: EventHub) {
  app.get('/api/events', (request, reply) => {
    reply.hijack()
    const response = reply.raw
    response.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    })

    const detach = hub.subscribe(response)
    const cleanup = () => {
      detach()
      response.end()
    }
    request.raw.on('close', cleanup)
    response.on('close', detach)
  })
}
