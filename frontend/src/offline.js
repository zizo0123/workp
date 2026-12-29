import initSqlJs from 'sql.js';
import sqliteWasm from 'sql.js/dist/sql-wasm.wasm?url';

let databasePromise;
const databaseName = 'passerelle-offline-file';

function openFileStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('sqlite');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getStoredDatabase() {
  const store = await openFileStore();
  return new Promise((resolve, reject) => {
    const request = store.transaction('sqlite', 'readonly').objectStore('sqlite').get('main');
    request.onsuccess = () => { store.close(); resolve(request.result || null); };
    request.onerror = () => { store.close(); reject(request.error); };
  });
}

async function saveDatabaseFile(bytes) {
  const store = await openFileStore();
  return new Promise((resolve, reject) => {
    const tx = store.transaction('sqlite', 'readwrite');
    tx.objectStore('sqlite').put(bytes, 'main');
    tx.oncomplete = () => { store.close(); resolve(); };
    tx.onerror = () => { store.close(); reject(tx.error); };
  });
}

async function database() {
  if (!databasePromise) databasePromise = (async () => {
    const SQL = await initSqlJs({ locateFile: () => sqliteWasm });
    const stored = await getStoredDatabase();
    const db = stored ? new SQL.Database(new Uint8Array(stored)) : new SQL.Database();
    db.run('CREATE TABLE IF NOT EXISTS public_offers (id INTEGER PRIMARY KEY, json TEXT NOT NULL)');
    db.run('CREATE TABLE IF NOT EXISTS saved_favorites (user_id INTEGER NOT NULL, offer_id INTEGER NOT NULL, PRIMARY KEY(user_id, offer_id))');
    db.run('CREATE TABLE IF NOT EXISTS favorite_intents (user_id INTEGER NOT NULL, offer_id INTEGER NOT NULL, saved INTEGER NOT NULL, PRIMARY KEY(user_id, offer_id))');
    db.run('CREATE TABLE IF NOT EXISTS pending_applications (user_id INTEGER NOT NULL, request_id TEXT PRIMARY KEY, offer_id INTEGER NOT NULL, message TEXT NOT NULL, file_name TEXT NOT NULL, cv BLOB NOT NULL, created_at TEXT NOT NULL)');
    const persist = async () => saveDatabaseFile(db.export());
    await persist();
    return { db, persist };
  })();
  return databasePromise;
}

function queryRows(db, sql, values = []) {
  const statement = db.prepare(sql, values); const rows = [];
  while (statement.step()) rows.push(statement.getAsObject());
  statement.free(); return rows;
}

export const offline = {
  async cacheOffers(offers) {
    const { db, persist } = await database();
    db.run('DELETE FROM public_offers');
    const statement = db.prepare('INSERT OR REPLACE INTO public_offers (id, json) VALUES (?, ?)');
    for (const offer of offers) statement.run([offer.id, JSON.stringify(offer)]);
    statement.free(); await persist();
  },
  async getOffers() {
    const { db } = await database();
    return queryRows(db, 'SELECT json FROM public_offers ORDER BY id DESC').map((row) => JSON.parse(row.json));
  },
  async cacheFavorites(userId, ids) {
    const { db, persist } = await database();
    db.run('DELETE FROM saved_favorites WHERE user_id = ?', [userId]);
    const statement = db.prepare('INSERT OR IGNORE INTO saved_favorites (user_id, offer_id) VALUES (?, ?)');
    ids.forEach((id) => statement.run([userId, id])); statement.free(); await persist();
  },
  async favoriteIds(userId) {
    const { db } = await database();
    const ids = new Set(queryRows(db, 'SELECT offer_id FROM saved_favorites WHERE user_id = ?', [userId]).map((r) => Number(r.offer_id)));
    queryRows(db, 'SELECT offer_id, saved FROM favorite_intents WHERE user_id = ?', [userId]).forEach((r) => r.saved ? ids.add(Number(r.offer_id)) : ids.delete(Number(r.offer_id)));
    return [...ids];
  },
  async setFavoriteIntent(userId, offerId, saved) {
    const { db, persist } = await database();
    db.run('INSERT OR REPLACE INTO favorite_intents (user_id, offer_id, saved) VALUES (?, ?, ?)', [userId, offerId, saved ? 1 : 0]);
    await persist();
  },
  async favoriteIntents(userId) {
    const { db } = await database();
    return queryRows(db, 'SELECT offer_id, saved FROM favorite_intents WHERE user_id = ?', [userId]).map((r) => ({ offerId: Number(r.offer_id), saved: Boolean(r.saved) }));
  },
  async clearFavoriteIntents(userId) {
    const { db, persist } = await database(); db.run('DELETE FROM favorite_intents WHERE user_id = ?', [userId]); await persist();
  },
  async enqueueApplication(userId, offerId, message, file) {
    const { db, persist } = await database();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const requestId = crypto.randomUUID();
    db.run('INSERT INTO pending_applications (user_id, request_id, offer_id, message, file_name, cv, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [userId, requestId, offerId, message, file.name, bytes, new Date().toISOString()]);
    await persist(); return requestId;
  },
  async pendingApplications(userId) {
    const { db } = await database();
    return queryRows(db, 'SELECT request_id, offer_id, message, file_name, cv, created_at FROM pending_applications WHERE user_id = ? ORDER BY created_at', [userId]);
  },
  async removePendingApplication(requestId) {
    const { db, persist } = await database(); db.run('DELETE FROM pending_applications WHERE request_id = ?', [requestId]); await persist();
  },
  async clearUser(userId) {
    const { db, persist } = await database();
    db.run('DELETE FROM saved_favorites WHERE user_id = ?', [userId]);
    db.run('DELETE FROM favorite_intents WHERE user_id = ?', [userId]);
    db.run('DELETE FROM pending_applications WHERE user_id = ?', [userId]);
    await persist();
  },
};
