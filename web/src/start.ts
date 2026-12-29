import { createCsrfMiddleware, createMiddleware, createStart } from '@tanstack/react-start'

const csrf = createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' })

const personal = createMiddleware().server(async ({ next }) => {
  const result = await next()
  result.response.headers.set('cache-control', 'private, no-cache')
  result.response.headers.append('vary', 'Cookie')
  return result
})

export const startInstance = createStart(() => ({ requestMiddleware: [personal, csrf] }))
