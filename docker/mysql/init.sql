-- MySQL initialization script for Docker
-- This runs once when the container is first created

CREATE DATABASE IF NOT EXISTS chatapp_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS chatapp_db_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON chatapp_db.* TO 'chatapp'@'%';
GRANT ALL PRIVILEGES ON chatapp_db_test.* TO 'chatapp'@'%';
FLUSH PRIVILEGES;
