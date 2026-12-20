import initSqlJs from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm.wasm?url';
import { get, update } from 'idb-keyval';

const key = 'forgefuel:demo:v1';
let engine, db, revision = 0;
const routes = [];
export function Router() {
  return Object.fromEntries(['get','put','post','delete'].map(method => [method,
    (path, handler) => routes.push({method, path, handler})
  ]));
}

export class DatabaseSync {
  constructor() { this.raw = new engine.Database(snapshot?.bytes); }
  exec(sql) { this.raw.run(sql); }
  close() { this.raw.close(); }
  prepare(sql) {
    const rows = args => {
      const stmt = this.raw.prepare(sql);
      try {
        stmt.bind(args);
        const result = [];
        while (stmt.step()) result.push(stmt.getAsObject());
        return result;
      } finally { stmt.free(); }
    };
    return {
      get: (...args) => rows(args)[0],
      all: (...args) => rows(args),
      run: (...args) => {
        this.raw.run(sql, args);
        return { changes: this.raw.getRowsModified() };
      }
    };
  }
}

let snapshot;
async function save() {
  const bytes = db.raw.export();
  db.exec('PRAGMA foreign_keys = ON');
  await update(key, old => {
    if ((old?.revision ?? 0) !== revision) throw Error('Updated in another tab. Reload this page.');
    return { revision: revision + 1, bytes };
  });
  revision++;
}

let ready;
async function start() {
  const {getDb} = await import('./db.js');
  await import('./routes.js');
  engine = await initSqlJs({locateFile: () => wasm});
  snapshot = await get(key);
  revision = snapshot?.revision ?? 0;
  db = getDb();
  if (!snapshot) await save();
  snapshot = undefined;
}

async function dispatch(input, options) {
  await (ready ??= start());
  const url = new URL(input, location.origin);
  const method = (options.method || 'GET').toLowerCase();
  const path = url.pathname.replace(/^\/api\//, '/');
  const route = routes.find(r => r.method === method &&
    (r.path === path || (r.path.endsWith('/:id') && path.slice(0,path.lastIndexOf('/')) === r.path.slice(0,-4))));
  if (!route) throw Error('Unsupported demo request: ' + path);
  let status = 200, payload;
  const response = {
    status(code) { status = code; return this; },
    setHeader() {},
    json(value) { payload = JSON.stringify(value); }
  };
  route.handler({
    params: {id: decodeURIComponent(path.split('/').pop())},
    query: Object.fromEntries(url.searchParams),
    body: options.body ? JSON.parse(options.body) : {}
  }, response);
  if (method !== 'get' && status < 400) await save();
  return new Response(payload, {status,headers:{'Content-Type':'application/json'}});
}

// Serialize writes and reopen the last committed snapshot if a write fails.
let queue = Promise.resolve();
export function localFetch(input, options = {}) {
  const task = queue.then(() => dispatch(input, options));
  queue = task.catch(async () => {
    ready = undefined;
    if (db) {
      (await import('./db.js')).closeDb();
      db = undefined;
    }
  });
  return task;
}

export async function download(event) {
  event.preventDefault();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await (await localFetch('/api/data/export')).blob());
  link.download = 'forgefuel-export.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
