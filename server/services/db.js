const { Pool } = require('pg');
const { execSync } = require('child_process');

const HOST = process.env.LAKEBASE_HOST;
const DATABASE = process.env.LAKEBASE_DATABASE;
const USER = process.env.LAKEBASE_USER;
const CLI_PROFILE = process.env.LAKEBASE_CLI_PROFILE || 'account-team';
const ENDPOINT_PATH = process.env.LAKEBASE_ENDPOINT_PATH;

// Token refresh interval: 50 minutes (tokens expire after 1 hour)
const TOKEN_REFRESH_MS = 50 * 60 * 1000;

let pool = null;
let refreshTimer = null;

function generateToken() {
  const result = execSync(
    `databricks postgres generate-database-credential ${ENDPOINT_PATH} -p ${CLI_PROFILE} -o json`,
    { encoding: 'utf8' }
  );
  return JSON.parse(result).token;
}

function createPool(token) {
  return new Pool({
    host: HOST,
    database: DATABASE,
    user: USER,
    password: token,
    port: 5432,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
  });
}

function initDb() {
  if (!HOST || !DATABASE || !USER || !ENDPOINT_PATH) {
    throw new Error('Missing Lakebase environment variables (LAKEBASE_HOST, LAKEBASE_DATABASE, LAKEBASE_USER, LAKEBASE_ENDPOINT_PATH)');
  }

  const token = generateToken();
  if (pool) {
    pool.end().catch(() => {});
  }
  pool = createPool(token);
  console.log('Lakebase pool created');

  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    try {
      const newToken = generateToken();
      if (pool) pool.end().catch(() => {});
      pool = createPool(newToken);
      console.log('Lakebase token refreshed');
    } catch (err) {
      console.error('Failed to refresh Lakebase token:', err.message);
    }
  }, TOKEN_REFRESH_MS);
}

function getPool() {
  if (!pool) initDb();
  return pool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

module.exports = { query, initDb };
