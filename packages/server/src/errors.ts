// Autor: Tým / Společné
// Jednotný tvar chyby API: { error: { code, message } }.

import type { FastifyError, FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import type { ApiError } from '@sobrio/shared'

export type ErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL_ERROR'

export class AppError extends Error {
  readonly statusCode: number
  readonly code: ErrorCode

  constructor(statusCode: number, code: ErrorCode, message: string) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
  }
}

export const notFound = (message: string): AppError => new AppError(404, 'NOT_FOUND', message)

export const conflict = (message: string): AppError => new AppError(409, 'CONFLICT', message)

export const badRequest = (message: string): AppError =>
  new AppError(400, 'VALIDATION_ERROR', message)

export const apiError = (code: string, message: string): ApiError => ({ error: { code, message } })

function zodMessage(error: ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'Neplatná data požadavku.'
  const path = issue.path.join('.')
  return path ? `${path}: ${issue.message}` : issue.message
}

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error instanceof AppError) {
      reply.status(error.statusCode).send(apiError(error.code, error.message))
      return
    }
    if (error instanceof ZodError) {
      reply.status(400).send(apiError('VALIDATION_ERROR', zodMessage(error)))
      return
    }
    // Chyby samotného Fastify (neplatné JSON tělo, nepodporovaný typ obsahu) mají statusCode.
    const statusCode = error.statusCode ?? 500
    if (statusCode < 500) {
      reply.status(statusCode).send(apiError('VALIDATION_ERROR', error.message))
      return
    }
    request.log.error({ err: error }, 'Neočekávaná chyba')
    reply.status(500).send(apiError('INTERNAL_ERROR', 'Interní chyba serveru.'))
  })

  app.setNotFoundHandler((request, reply) => {
    reply
      .status(404)
      .send(apiError('NOT_FOUND', `Endpoint ${request.method} ${request.url} neexistuje.`))
  })
}
