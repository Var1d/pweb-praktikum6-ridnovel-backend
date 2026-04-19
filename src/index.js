// Farid Dhiya Fairuz
// 247006111058
// B
// Praktikum 6 - Autentikasi dan Autorisasi
// Framework: Hono | Runtime: Node.js

import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import bcrypt from 'bcryptjs'
import { db } from './db.js'
import { generateToken } from './utils/jwt.js'
import { jwtMiddleware } from './middlewares/jwt.middleware.js'
import { isAdminMiddleware } from './middlewares/isAdmin.middleware.js'
import { googleAuthRoute } from './auth/google.js'
import dotenv from 'dotenv'

dotenv.config()

const app = new Hono()

// ─── Root ─────────────────────────────────────────────────────────────────────
app.get('/', (c) => c.json({
  message: 'RidNovel API - Praktikum 6 Autentikasi & Autorisasi',
  endpoints: {
    public:    ['GET /', 'POST /register', 'POST /login-jwt'],
    protected: ['GET /profile', 'GET /novels'],
    admin:     ['GET /admin', 'POST /novels', 'DELETE /novels/:id'],
    oauth:     ['GET /auth/google', 'GET /auth/google/callback'],
  },
}))

// ═════════════════════════════════════════════════════════════════════════════
// AUTENTIKASI - Register & Login
// ═════════════════════════════════════════════════════════════════════════════

// ─── Register ─────────────────────────────────────────────────────────────────
app.post('/register', async (c) => {
  try {
    const { username, email, password } = await c.req.json()

    if (!username || !email || !password) {
      return c.json({ message: 'Username, email, dan password wajib diisi.', data: null }, 400)
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return c.json({ message: 'Format email tidak valid.', data: null }, 400)
    }

    if (password.length < 6) {
      return c.json({ message: 'Password minimal 6 karakter.', data: null }, 400)
    }

    // Cek duplikat email
    const [emailRows] = await db.execute('SELECT id FROM users WHERE email = ?', [email])
    if (emailRows[0]) {
      return c.json({ message: 'Email sudah terdaftar.', data: null }, 409)
    }

    // Cek duplikat username
    const [usernameRows] = await db.execute('SELECT id FROM users WHERE username = ?', [username])
    if (usernameRows[0]) {
      return c.json({ message: 'Username sudah digunakan.', data: null }, 409)
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const [result] = await db.execute(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, 'user']
    )

    return c.json({
      message: 'Registrasi berhasil.',
      data: { id: result.insertId, username, email, role: 'user' },
    }, 201)

  } catch (error) {
    console.error('Register error:', error)
    return c.json({ message: 'Terjadi kesalahan pada server.', data: null }, 500)
  }
})

// ─── Login JWT ─────────────────────────────────────────────────────────────────
app.post('/login-jwt', async (c) => {
  try {
    const { email, password } = await c.req.json()

    if (!email || !password) {
      return c.json({ message: 'Email dan password wajib diisi.', data: null }, 400)
    }

    const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email])
    const user = rows[0]

    if (!user) {
      return c.json({ message: 'Email atau password salah.', data: null }, 401)
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return c.json({ message: 'Email atau password salah.', data: null }, 401)
    }

    const token = generateToken({
      id:       user.id,
      username: user.username,
      email:    user.email,
      role:     user.role,
    })

    return c.json({
      message: 'Login berhasil.',
      data: {
        token,
        user: { id: user.id, username: user.username, email: user.email, role: user.role },
      },
    })

  } catch (error) {
    console.error('Login error:', error)
    return c.json({ message: 'Terjadi kesalahan pada server.', data: null }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
// PROTECTED ROUTES - Butuh JWT (semua user yang login)
// ═════════════════════════════════════════════════════════════════════════════

// ─── Profile ──────────────────────────────────────────────────────────────────
app.get('/profile', jwtMiddleware, (c) => {
  const user = c.get('user')
  return c.json({
    message: 'Data profil berhasil diambil.',
    data: user,
  })
})

// ─── GET semua novel (user biasa bisa baca) ───────────────────────────────────
app.get('/novels', jwtMiddleware, async (c) => {
  try {
    const [rows] = await db.execute('SELECT * FROM novels ORDER BY created_at DESC')
    return c.json({ message: 'Data novel berhasil diambil.', data: rows })
  } catch (error) {
    console.error('Get novels error:', error)
    return c.json({ message: 'Terjadi kesalahan pada server.', data: null }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN ROUTES - Butuh JWT + Role Admin
// ═════════════════════════════════════════════════════════════════════════════

// ─── Dashboard admin ─────────────────────────────────────────────────────────
app.get('/admin', jwtMiddleware, isAdminMiddleware, async (c) => {
  const [userRows]  = await db.execute('SELECT COUNT(*) AS total FROM users')
  const [novelRows] = await db.execute('SELECT COUNT(*) AS total FROM novels')

  return c.json({
    message: 'Selamat datang, Admin!',
    data: {
      totalUsers:  userRows[0].total,
      totalNovels: novelRows[0].total,
    },
  })
})

// ─── Tambah novel (admin only) ────────────────────────────────────────────────
app.post('/novels', jwtMiddleware, isAdminMiddleware, async (c) => {
  try {
    const { title, author, genre, chapters, rating } = await c.req.json()

    if (!title || !author || !genre) {
      return c.json({ message: 'Title, author, dan genre wajib diisi.', data: null }, 400)
    }

    const [result] = await db.execute(
      'INSERT INTO novels (title, author, genre, chapters, rating) VALUES (?, ?, ?, ?, ?)',
      [title, author, genre, chapters || 0, rating || 0.0]
    )

    return c.json({
      message: 'Novel berhasil ditambahkan.',
      data: { id: result.insertId, title, author, genre, chapters, rating },
    }, 201)

  } catch (error) {
    console.error('Add novel error:', error)
    return c.json({ message: 'Terjadi kesalahan pada server.', data: null }, 500)
  }
})

// ─── Hapus novel (admin only) ─────────────────────────────────────────────────
app.delete('/novels/:id', jwtMiddleware, isAdminMiddleware, async (c) => {
  try {
    const id = c.req.param('id')
    const [rows] = await db.execute('SELECT id FROM novels WHERE id = ?', [id])

    if (!rows[0]) {
      return c.json({ message: 'Novel tidak ditemukan.', data: null }, 404)
    }

    await db.execute('DELETE FROM novels WHERE id = ?', [id])
    return c.json({ message: `Novel dengan id ${id} berhasil dihapus.`, data: null })

  } catch (error) {
    console.error('Delete novel error:', error)
    return c.json({ message: 'Terjadi kesalahan pada server.', data: null }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
// OAUTH ROUTES
// ═════════════════════════════════════════════════════════════════════════════
app.route('/auth', googleAuthRoute)

// ─── Jalankan server ─────────────────────────────────────────────────────────
const PORT = 3000
serve({ fetch: app.fetch, port: PORT })
console.log(`🚀 Server berjalan di http://localhost:${PORT}`)
