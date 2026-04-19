// Farid Dhiya Fairuz
// 247006111058
// B

import { Hono } from 'hono'
import { db } from '../db.js'
import { generateToken } from '../utils/jwt.js'
import dotenv from 'dotenv'

dotenv.config()

export const googleAuthRoute = new Hono()

// ─── Langkah 1: Redirect ke Google OAuth ─────────────────────────────────────
googleAuthRoute.get('/google', (c) => {
  const params = new URLSearchParams({
    client_id:     process.env.GOOGLE_CLIENT_ID,
    redirect_uri:  'http://localhost:3000/auth/google/callback',
    response_type: 'code',
    scope:         'openid email profile',
    access_type:   'offline',
  })
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
})

// ─── Langkah 2: Handle callback dari Google ───────────────────────────────────
googleAuthRoute.get('/google/callback', async (c) => {
  const code = c.req.query('code')

  if (!code) {
    return c.json({ message: 'Authorization code tidak ditemukan.', data: null }, 400)
  }

  // Tukar code dengan access_token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      client_id:     process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri:  'http://localhost:3000/auth/google/callback',
      grant_type:    'authorization_code',
    }),
  })

  const tokenData = await tokenRes.json()
  const access_token = tokenData.access_token

  if (!access_token) {
    console.error('Google token error:', tokenData)
    return c.json({ message: 'Gagal mendapatkan access token dari Google.', data: null }, 400)
  }

  // Ambil data user dari Google
  const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  const googleUser = await userRes.json()
  console.log('Google user:', googleUser)

  const { email, name } = googleUser

  if (!email) {
    return c.json({ message: 'Email tidak ditemukan dari akun Google.', data: null }, 400)
  }

  // Cek apakah user sudah ada di database
  const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', [email])
  let dbUser = rows[0]

  // Jika belum ada, buat user baru dengan role 'user'
  if (!dbUser) {
    const username = name?.replace(/\s+/g, '_').toLowerCase() || email.split('@')[0]
    const [result] = await db.execute(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, '', 'user']
    )
    dbUser = { id: result.insertId, username, email, role: 'user' }
    console.log('User baru dibuat via OAuth:', dbUser)
  }

  // Generate JWT token
  const token = generateToken({
    id:       dbUser.id,
    username: dbUser.username,
    email:    dbUser.email,
    role:     dbUser.role,
  })

  return c.json({
    message: 'Login dengan Google berhasil.',
    data: { token, user: { id: dbUser.id, username: dbUser.username, email: dbUser.email, role: dbUser.role } },
  })
})
