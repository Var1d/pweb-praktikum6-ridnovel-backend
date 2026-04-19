// Farid Dhiya Fairuz
// 247006111058
// B

import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'

dotenv.config()

const SECRET = process.env.JWT_SECRET || 'ridnovel_secret_key_praktikum6'

/**
 * Generate JWT token dari payload user
 * @param {{ id: number, username: string, email: string, role: string }} payload
 * @returns {string} JWT token
 */
export function generateToken(payload) {
  return jwt.sign(payload, SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  })
}

/**
 * Verifikasi JWT token
 * @param {string} token
 * @returns {object|null} decoded payload atau null jika tidak valid
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, SECRET)
  } catch {
    return null
  }
}
