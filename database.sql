-- ================================================
-- Farid Dhiya Fairuz
-- 247006111058
-- B
-- Praktikum 6 - Autentikasi dan Autorisasi
-- Database Setup
-- ================================================

CREATE DATABASE IF NOT EXISTS ridnovel_auth
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ridnovel_auth;

-- Tabel users dengan kolom role
CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  username   VARCHAR(50)  NOT NULL UNIQUE,
  email      VARCHAR(100) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,
  role       VARCHAR(20)  DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel novels
CREATE TABLE IF NOT EXISTS novels (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(200) NOT NULL,
  author     VARCHAR(100) NOT NULL,
  genre      VARCHAR(100) NOT NULL,
  chapters   INT          DEFAULT 0,
  rating     FLOAT        DEFAULT 0.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Data awal: user admin
INSERT INTO users (username, email, password, role)
VALUES ('admin', 'admin@mail.com', '$2a$10$hashedpassword', 'admin');
-- Note: password di atas hanya placeholder, gunakan endpoint /register untuk membuat user sesungguhnya

-- Data contoh novels
INSERT INTO novels (title, author, genre, chapters, rating) VALUES
  ('Solo Leveling', 'Chugong', 'Action / Fantasy', 179, 9.5),
  ('Omniscient Reader', 'Sing Shong', 'Fantasy / Adventure', 551, 9.7),
  ('The Beginning After The End', 'TurtleMe', 'Fantasy / Isekai', 420, 9.2),
  ('Shadow Slave', 'Guiltythree', 'Dark Fantasy', 1200, 9.4);

SELECT 'Database berhasil dibuat!' AS status;
SHOW TABLES;
