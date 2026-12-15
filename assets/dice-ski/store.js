// 端末内の保存（IndexedDB）。データベース名は "dice-ski"。
// 授業字幕（classSubs.*）や講談字幕（kodanSubs.*）の localStorage には触らない。
const DB = "dice-ski", VERSION = 1;
let opening;
const wrap = (req) => new Promise((ok, ng) => { req.onsuccess = () => ok(req.result); req.onerror = () => ng(req.error); });
function open() {
  return (opening ||= new Promise((ok, ng) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore("entries", { keyPath: "id" });
      db.createObjectStore("attempts", { keyPath: "id", autoIncrement: true }).createIndex("entry", "entryId");
      db.createObjectStore("audio", { keyPath: "entryId" });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => { opening = null; ng(req.error); };
  }));
}
async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((ok, ng) => {
    const t = db.transaction(store, mode);
    let out;
    Promise.resolve(fn(t.objectStore(store))).then((v) => { out = v; }, ng);
    t.oncomplete = () => ok(out);
    t.onerror = t.onabort = () => ng(t.error);
  });
}
/** 旧名のページで保存したデータ（評価・採用・録音・設定）を、最初の1回だけ引き継ぐ。元のデータは消さない */
const OLD_DB = "eye-tie", OLD_PREFIX = "eyeTie.";
export async function adoptOldData() {
  if (prefs.get("adopted", false)) return;
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(OLD_PREFIX)) { const n = "diceSki." + k.slice(OLD_PREFIX.length); if (localStorage.getItem(n) == null) localStorage.setItem(n, localStorage.getItem(k)); }
    if ((await indexedDB.databases?.())?.some((d) => d.name === OLD_DB)) {
      const old = await wrap(indexedDB.open(OLD_DB));
      for (const name of old.objectStoreNames) {
        const rows = await wrap(old.transaction(name).objectStore(name).getAll());
        await tx(name, "readwrite", (s) => { for (const r of rows) s.put(r); });
      }
      old.close();
    }
  } catch (e) { console.warn("adopt", e); }
  prefs.set("adopted", true);
}
export const allEntries = () => tx("entries", "readonly", (s) => wrap(s.getAll()));
export const getEntry = (id) => tx("entries", "readonly", (s) => wrap(s.get(id)));
/** 保存するたびに版を1つ上げ、直前の内容を20版まで残す */
export async function saveEntry(entry, { keepVersion = false } = {}) {
  const before = await getEntry(entry.id);
  const now = new Date().toISOString();
  const next = { ...entry, createdAt: entry.createdAt || now, updatedAt: keepVersion ? entry.updatedAt || now : now };
  if (!keepVersion) {
    next.version = (before?.version || 0) + 1;
    const { history = [], ...snapshot } = before || {};
    next.history = before ? [...history, snapshot].slice(-20) : [];
  }
  await tx("entries", "readwrite", (s) => wrap(s.put(next)));
  return next;
}
export async function deleteEntry(id) {
  await tx("entries", "readwrite", (s) => wrap(s.delete(id)));
  await tx("audio", "readwrite", (s) => wrap(s.delete(id)));
}
export const addAttempt = (a) => tx("attempts", "readwrite", (s) => wrap(s.add({ ...a, at: new Date().toISOString() })));
export const allAttempts = () => tx("attempts", "readonly", (s) => wrap(s.getAll()));
export const getAudio = (entryId) => tx("audio", "readonly", (s) => wrap(s.get(entryId)));
export const saveAudio = (entryId, blob, name) => tx("audio", "readwrite", (s) => wrap(s.put({ entryId, blob, name, at: new Date().toISOString() })));
export const deleteAudio = (entryId) => tx("audio", "readwrite", (s) => wrap(s.delete(entryId)));

/** 軽い設定だけ localStorage に置く。使えない環境でも動くようにする */
export const prefs = {
  get(k, d) { try { const v = localStorage.getItem("diceSki." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("diceSki." + k, JSON.stringify(v)); } catch { /* 保存できなくても続ける */ } },
};
