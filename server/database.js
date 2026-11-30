const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH
  ? path.resolve(process.cwd(), process.env.DB_PATH)
  : process.env.VERCEL
    ? '/tmp/internhub.db'
    : path.resolve(__dirname, '../database/internhub.db');

let rawDb = null;
let initPromise = null;

function saveToDisk() {
  if (!rawDb) return;
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const data = rawDb.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (err) {
    console.error('DB save warning:', err.message);
  }
}

function normalizeArgs(args) {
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

const db = {
  pragma() {},
  exec(sql) {
    rawDb.exec(sql);
    saveToDisk();
  },
  transaction(fn) {
    return (...args) => {
      rawDb.exec('BEGIN TRANSACTION');
      try {
        const res = fn(...args);
        rawDb.exec('COMMIT');
        saveToDisk();
        return res;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    };
  },
  prepare(sql) {
    return {
      get(...args) {
        const stmt = rawDb.prepare(sql);
        try {
          const bound = normalizeArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally {
          stmt.free();
        }
      },
      all(...args) {
        const stmt = rawDb.prepare(sql);
        const rows = [];
        try {
          const bound = normalizeArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          return rows;
        } finally {
          stmt.free();
        }
      },
      run(...args) {
        const stmt = rawDb.prepare(sql);
        try {
          const bound = normalizeArgs(args);
          if (bound !== undefined) stmt.bind(bound);
          stmt.step();
        } finally {
          stmt.free();
        }
        const changes = rawDb.getRowsModified();
        const idRes = rawDb.exec('SELECT last_insert_rowid() AS id');
        const lastInsertRowid = idRes[0]?.values?.[0]?.[0] ?? 0;
        saveToDisk();
        return { changes, lastInsertRowid };
      }
    };
  }
};

async function initializeDatabase() {
  if (rawDb) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const SQL = await initSqlJs({
      locateFile: () => require.resolve('sql.js/dist/sql-wasm.wasm')
    });

    if (fs.existsSync(dbPath)) {
      const fileBuf = fs.readFileSync(dbPath);
      rawDb = new SQL.Database(fileBuf);
    } else {
      rawDb = new SQL.Database();
    }

    rawDb.exec('PRAGMA foreign_keys = ON;');
    const schemaPath = path.resolve(__dirname, '../database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    rawDb.exec(schema);
    saveToDisk();
    return db;
  })();

  return initPromise;
}

module.exports = { db, initializeDatabase };
