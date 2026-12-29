const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

let pool = null;
let mysqlConnected = false;

async function initMySQL() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'sk_facility';

  try {
    const conn = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    await conn.query(schemaSql);
    await conn.end();

    pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit: 10,
    });
    mysqlConnected = true;
    console.log(`[MySQL] Connected to ${host}:${port}/${database}`);
  } catch (err) {
    mysqlConnected = false;
    console.log(`[MySQL] Not connected (${err.code || err.message}). Using local JSON store fallback (server/data/db.json).`);
  }
}

function getPool() {
  return pool;
}

function isMySQLConnected() {
  return mysqlConnected;
}

module.exports = { initMySQL, getPool, isMySQLConnected };
