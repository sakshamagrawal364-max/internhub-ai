const initSqlJs = require('sql.js');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const usePostgres = Boolean(process.env.DATABASE_URL);

const dbPath = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : process.env.VERCEL
    ? '/tmp/internhub.db'
    : path.resolve(__dirname, '../database/internhub.db');

let rawSqlite = null;
let pgPool = null;
let initPromise = null;

function saveToDisk() {
  if (!rawSqlite) return;
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const data = rawSqlite.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (err) {
    console.error('DB save warning:', err.message);
  }
}

function normalizeSqliteArgs(args) {
  if (args.length === 0) return undefined;
  if (args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    const named = {};
    for (const [k, v] of Object.entries(args[0])) {
      named[k.startsWith('@') || k.startsWith(':') || k.startsWith('$') ? k : `@${k}`] =
        v === undefined ? null : v;
    }
    return named;
  }
  const flat = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
  return flat.map((v) => (v === undefined ? null : v));
}

function toPostgresQuery(sql, args) {
  // Handle single object of named parameters (@key)
  if (args.length === 1 && args[0] && typeof args[0] === 'object' && !Array.isArray(args[0])) {
    const obj = args[0];
    const values = [];
    const keyIndex = new Map();
    const converted = sql.replace(/@([a-zA-Z0-9_]+)/g, (_, key) => {
      if (!keyIndex.has(key)) {
        values.push(obj[key] === undefined ? null : obj[key]);
        keyIndex.set(key, values.length);
      }
      return `$${keyIndex.get(key)}`;
    });
    return { text: converted, values };
  }

  // Handle positional ? parameters
  const flat = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
  let idx = 0;
  const converted = sql.replace(/\?/g, () => `$${++idx}`);
  return { text: converted, values: flat.map((v) => (v === undefined ? null : v)) };
}

const db = {
  isPostgres: usePostgres,
  pragma() {},
  async exec(sql) {
    if (usePostgres) {
      await pgPool.query(sql);
      return;
    }
    rawSqlite.exec(sql);
    saveToDisk();
  },
  transaction(fn) {
    return async (...args) => {
      if (usePostgres) {
        const client = await pgPool.connect();
        try {
          await client.query('BEGIN');
          const res = await fn(...args);
          await client.query('COMMIT');
          return res;
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        } finally {
          client.release();
        }
      }

      rawSqlite.exec('BEGIN TRANSACTION');
      try {
        const res = await fn(...args);
        rawSqlite.exec('COMMIT');
        saveToDisk();
        return res;
      } catch (err) {
        rawSqlite.exec('ROLLBACK');
        throw err;
      }
    };
  },
  prepare(sql) {
    return {
      async get(...args) {
        if (usePostgres) {
          const { text, values } = toPostgresQuery(sql, args);
          const res = await pgPool.query(text, values);
          return res.rows[0];
        }
        const stmt = rawSqlite.prepare(sql);
        try {
          const bound = normalizeSqliteArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally {
          stmt.free();
        }
      },
      async all(...args) {
        if (usePostgres) {
          const { text, values } = toPostgresQuery(sql, args);
          const res = await pgPool.query(text, values);
          return res.rows;
        }
        const stmt = rawSqlite.prepare(sql);
        const rows = [];
        try {
          const bound = normalizeSqliteArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          return rows;
        } finally {
          stmt.free();
        }
      },
      async run(...args) {
        if (usePostgres) {
          let { text, values } = toPostgresQuery(sql, args);
          const isInsertWithId =
            /^\s*INSERT\s+INTO\s+/i.test(text) &&
            !/\bINTO\s+sessions\b/i.test(text) &&
            !/\bRETURNING\b/i.test(text);
          if (isInsertWithId) {
            text = `${text.replace(/;\s*$/, '')} RETURNING id`;
          }
          const res = await pgPool.query(text, values);
          return {
            changes: res.rowCount ?? 0,
            lastInsertRowid: res.rows?.[0]?.id ?? 0
          };
        }

        const stmt = rawSqlite.prepare(sql);
        try {
          const bound = normalizeSqliteArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          stmt.step();
        } finally {
          stmt.free();
        }
        const changes = rawSqlite.getRowsModified();
        const idRes = rawSqlite.exec('SELECT last_insert_rowid() AS id');
        const lastInsertRowid = idRes[0]?.values?.[0]?.[0] ?? 0;
        saveToDisk();
        return { changes, lastInsertRowid };
      }
    };
  }
};

async function initializeDatabase() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (usePostgres) {
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }
      });
      const schemaPath = path.resolve(__dirname, '../database/schema.postgres.sql');
      const schema = fs.readFileSync(schemaPath, 'utf-8');
      await pgPool.query(schema);
      return db;
    }

    const SQL = await initSqlJs({
      locateFile: () => require.resolve('sql.js/dist/sql-wasm.wasm')
    });

    if (fs.existsSync(dbPath)) {
      const fileBuf = fs.readFileSync(dbPath);
      rawSqlite = new SQL.Database(fileBuf);
    } else {
      rawSqlite = new SQL.Database();
    }

    rawSqlite.exec('PRAGMA foreign_keys = ON;');
    const schemaPath = path.resolve(__dirname, '../database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    rawSqlite.exec(schema);
    saveToDisk();
    return db;
  })();

  return initPromise;
}

module.exports = { db, initializeDatabase };
