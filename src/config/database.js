const mysql = require('mysql2/promise');
const config = require('./env');

let pool = null;

async function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      connectTimeout: 20000,
      maxIdle: 2,
      idleTimeout: 30000,
    });
    console.log('Connected to MySQL');
  }
  return pool;
}

async function query(sql, params = []) {
  const pool = await getPool();
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (err) {
    // On stale connection errors, reset pool and retry once
    if (err.code === 'ETIMEDOUT' || err.code === 'ECONNRESET' || err.code === 'PROTOCOL_CONNECTION_LOST') {
      console.warn('DB connection lost, resetting pool and retrying...');
      pool = null;
      const freshPool = await getPool();
      const [rows] = await freshPool.execute(sql, params);
      return rows;
    }
    console.error('DB Query Error:', err.message, err.code, err.errno, '\nSQL:', sql, '\nParams:', params);
    throw err;
  }
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('MySQL connection closed');
  }
}

module.exports = {
  getPool,
  query,
  closePool,
};
