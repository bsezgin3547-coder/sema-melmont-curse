// Browser-made games live in IndexedDB: { id, manifest, files: [{ name, text }] }.
const DB = "ghost-engine",
  STORE = "games";

function open() {
  return new Promise((done, fail) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });
}
async function run(mode, work) {
  const db = await open();
  return new Promise((done, fail) => {
    const tx = db.transaction(STORE, mode),
      request = work(tx.objectStore(STORE));
    tx.oncomplete = () => (db.close(), done(request.result));
    tx.onerror = tx.onabort = () => (db.close(), fail(tx.error));
  });
}
export const loadGames = () => run("readonly", (s) => s.getAll());
export const saveGame = (record) => run("readwrite", (s) => s.put(record));
export const removeGame = (id) => run("readwrite", (s) => s.delete(id));
