// Farid Dhiya Fairuz
// 247006111058
// B

import { createMiddleware } from 'hono/factory'

/**
 * Middleware otorisasi role-based
 * Hanya mengizinkan user dengan role 'admin'
 * Harus digunakan SETELAH jwtMiddleware
 */
export const isAdminMiddleware = createMiddleware(async (c, next) => {
  const user = c.get('user')

  if (!user || user.role !== 'admin') {
    return c.json({
      message: 'Forbidden. Hanya admin yang dapat mengakses endpoint ini.',
      data: null,
    }, 403)
  }

  await next()
})
