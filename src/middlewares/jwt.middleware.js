// Farid Dhiya Fairuz
// 247006111058
// B

import { createMiddleware } from 'hono/factory'
import { verifyToken } from '../utils/jwt.js'

/**
 * Middleware autentikasi JWT
 * Memvalidasi Bearer token dari header Authorization
 * Menyimpan data user ke context (c.get('user'))
 */
export const jwtMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header('Authorization')

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({
      message: 'Akses ditolak. Token tidak ditemukan.',
      data: null,
    }, 401)
  }

  const token = authHeader.split(' ')[1]
  const user = verifyToken(token)

  if (!user) {
    return c.json({
      message: 'Token tidak valid atau sudah kedaluwarsa.',
      data: null,
    }, 401)
  }

  c.set('user', user)  // Simpan data user ke context
  await next()  // Lanjut ke handler berikutnya
})
