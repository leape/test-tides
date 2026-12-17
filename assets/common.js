// Shared helpers: environment info, result log, report copy, service worker.

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export function environment() {
  return {
    Kontext: isStandalone() ? 'installierte App (standalone)' : 'Browser',
    'Secure Context': String(window.isSecureContext),
    Herkunft: location.origin,
    Browser: navigator.userAgent,
    Sprache: navigator.language,
    Zeit: new Date().toISOString(),
  };
}

export function renderEnvironment(dl) {
  if (!dl) return;
  dl.replaceChildren();
  for (const [key, value] of Object.entries(environment())) {
    const dt = document.createElement('dt');
    dt.textContent = key;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
  }
}

/** Creates a log bound to a <ul> element. Entries are kept for the report. */
export function createLog(list) {
  const entries = [];
  function add(level, message) {
    const time = new Date().toLocaleTimeString('de-DE');
    entries.push(`[${time}] ${level.toUpperCase()} ${message}`);
    const li = document.createElement('li');
    li.className = level;
    li.textContent = `${time} ${message}`;
    list.append(li);
    list.scrollTop = list.scrollHeight;
  }
  return {
    ok: (m) => add('ok', m),
    warn: (m) => add('warn', m),
    err: (m) => add('err', m),
    info: (m) => add('info', m),
    entries,
  };
}

/** Copies a plain-text report (environment + log) to the clipboard, with a textarea fallback. */
export async function copyReport(title, log, fallbackArea) {
  const env = Object.entries(environment()).map(([k, v]) => `- ${k}: ${v}`).join('\n');
  const text = `## ${title}\n\n${env}\n\n${log.entries.map((e) => `- ${e}`).join('\n')}\n`;
  try {
    await navigator.clipboard.writeText(text);
    log.ok('Ergebnis in die Zwischenablage kopiert');
  } catch (error) {
    log.warn(`Kopieren fehlgeschlagen (${error.name}), Ergebnis steht im Textfeld`);
    if (fallbackArea) {
      fallbackArea.hidden = false;
      fallbackArea.value = text;
      fallbackArea.select();
    }
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {
    // Not critical for the tests; ignore.
  });
}

renderEnvironment(document.getElementById('env'));
