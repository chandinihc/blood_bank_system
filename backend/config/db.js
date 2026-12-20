require('dotenv').config();
const mysql = require('mysql2/promise');

if (process.env.NODE_ENV === 'production') {
  for (const name of ['DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME','JWT_SECRET']) {
    if (!process.env[name]) {
      throw new Error(`Missing required production environment variable: ${name}`);
    }
  }
}

const sslEnabled = String(process.env.DB_SSL || 'false').toLowerCase() === 'true';
const sslCa = process.env.DB_SSL_CA;
let ssl;
if (sslEnabled) {
  ssl = sslCa
    ? { ca: sslCa, rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true') !== 'false' }
    : { rejectUnauthorized: String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true') !== 'false' };
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bloodlink',
  ...(ssl ? { ssl } : {}),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true
});

module.exports = pool;
