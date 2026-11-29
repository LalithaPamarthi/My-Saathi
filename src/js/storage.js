const DB_NAME = "my-saathi-db";
const DB_VERSION = 1;
const STORE = "state";

export function createLocalStorage() {
  let database = null;
  let saveQueue = Promise.resolve();

  function open() {
    return new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error("This browser does not support local database storage. Please try a current version of Chrome, Edge, Firefox or Safari."));
        return;
      }
      const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const openedDatabase = request.result;
        if (!openedDatabase.objectStoreNames.contains(STORE)) openedDatabase.createObjectStore(STORE, { keyPath: "id" });
      };
      request.onsuccess = () => {
        database = request.result;
        resolve(database);
      };
      request.onerror = () => reject(request.error || new Error("Could not open the local database."));
    });
  }

  function read() {
    return new Promise((resolve, reject) => {
      if (!database) {
        reject(new Error("Local storage is unavailable; saved data could not be read."));
        return;
      }
      const request = database.transaction(STORE, "readonly").objectStore(STORE).get("main");
      request.onsuccess = () => resolve(request.result?.value ?? null);
      request.onerror = () => reject(request.error || new Error("Could not read saved data."));
    });
  }

  function write(value) {
    return new Promise((resolve, reject) => {
      if (!database) {
        reject(new Error("Local storage is unavailable; changes could not be saved."));
        return;
      }
      const transaction = database.transaction(STORE, "readwrite");
      transaction.objectStore(STORE).put({ id: "main", value });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("Could not save your changes."));
      transaction.onabort = () => reject(transaction.error || new Error("Saving your changes was cancelled."));
    });
  }

  async function save(value) {
    const queuedSave = () => write(value);
    saveQueue = saveQueue.then(queuedSave, queuedSave);
    return saveQueue;
  }

  return { open, read, save };
}
