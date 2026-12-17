import { createLog, copyReport, isStandalone } from './common.js';

// Own DB name so this test never collides with the real Tides app on the same origin.
const DB_NAME = 'test-tides-probe';
const STORE = 'markers';

const log = createLog(document.getElementById('log'));
const markersList = document.getElementById('markers');
const statusList = document.getElementById('status');
const context = isStandalone() ? 'installierte App' : 'Browser';
document.getElementById('context').textContent = `Aktueller Kontext: ${context}`;

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

async function listMarkers() {
  const db = await openDb();
  const all = await tx(db, 'readonly', (s) => s.getAll());
  db.close();
  markersList.replaceChildren();
  if (!all.length) {
    const li = document.createElement('li');
    li.textContent = 'Keine Marker gefunden.';
    markersList.append(li);
  }
  for (const m of all) {
    const li = document.createElement('li');
    li.textContent = `${m.context} · ${new Date(m.at).toLocaleString('de-DE')}`;
    markersList.append(li);
  }
  const fromBrowser = all.filter((m) => m.context === 'Browser').length;
  const fromApp = all.filter((m) => m.context === 'installierte App').length;
  log.info(`Marker gefunden: ${all.length} (Browser: ${fromBrowser}, installierte App: ${fromApp}) im Kontext „${context}“`);
  if (context === 'installierte App' && fromBrowser > 0) log.ok('Installierte App sieht Browser-Marker → gemeinsamer Speicher');
  if (context === 'installierte App' && fromBrowser === 0) log.warn('Installierte App sieht keine Browser-Marker → vermutlich getrennter Speicher (vorher in Safari einen Marker geschrieben?)');
}

async function writeMarker() {
  const db = await openDb();
  const marker = { id: crypto.randomUUID(), context, at: new Date().toISOString() };
  await tx(db, 'readwrite', (s) => s.put(marker));
  db.close();
  log.ok(`Marker geschrieben (${context})`);
  await listMarkers();
}

async function clearMarkers() {
  const db = await openDb();
  await tx(db, 'readwrite', (s) => s.clear());
  db.close();
  log.info('Alle Marker in diesem Kontext gelöscht');
  await listMarkers();
}

async function renderStatus() {
  const rows = {};
  if (navigator.storage && navigator.storage.persisted) {
    rows['Dauerhaft'] = (await navigator.storage.persisted()) ? 'ja' : 'nein';
  } else {
    rows['Dauerhaft'] = 'API nicht vorhanden';
  }
  if (navigator.storage && navigator.storage.estimate) {
    const { usage, quota } = await navigator.storage.estimate();
    rows['Belegt'] = `${Math.round((usage || 0) / 1024)} KB`;
    rows['Kontingent'] = quota ? `${Math.round(quota / 1024 / 1024)} MB` : 'unbekannt';
  }
  statusList.replaceChildren();
  for (const [k, v] of Object.entries(rows)) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    statusList.append(dt, dd);
  }
  log.info(`Speicherstatus: ${Object.entries(rows).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}

document.getElementById('write').addEventListener('click', () => writeMarker().catch((e) => log.err(`Schreiben fehlgeschlagen: ${e.name}`)));
document.getElementById('clear').addEventListener('click', () => clearMarkers().catch((e) => log.err(`Löschen fehlgeschlagen: ${e.name}`)));
document.getElementById('persist').addEventListener('click', async () => {
  if (!navigator.storage || !navigator.storage.persist) {
    log.warn('navigator.storage.persist() nicht vorhanden');
    return;
  }
  const granted = await navigator.storage.persist();
  log[granted ? 'ok' : 'warn'](`persist(): ${granted ? 'gewährt' : 'nicht gewährt'}`);
  await renderStatus();
});
document.getElementById('copy').addEventListener('click', () =>
  copyReport('Speicher', log, document.getElementById('fallback')));

listMarkers().catch((e) => log.err(`IndexedDB nicht nutzbar: ${e.name}`));
renderStatus();
