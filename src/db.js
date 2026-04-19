// Farid Dhiya Fairuz
// 247006111058
// B

import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

export const db = await mysql.createConnection({
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'ridnovel_auth',
})

console.log('✅ Koneksi database berhasil')

