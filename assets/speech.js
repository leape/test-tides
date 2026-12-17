import { createLog, copyReport } from './common.js';

const log = createLog(document.getElementById('log'));
const support = document.getElementById('support');
const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');
const localBox = document.getElementById('local');
const transcript = document.getElementById('transcript');

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const WATCHDOG_MS = 5000;
const DELAY_MS = 2000;

let recognition = null;      // current instance
let reusable = null;         // instance for mode B
let watchdog = null;
let gotSignal = false;
let attempt = 0;
let lastEndAt = 0;
let startedAt = 0;
let running = false;

const MODE_LABEL = {
  new: 'A neue Instanz',
  reuse: 'B Instanz wiederverwenden',
  delay: 'C neue Instanz + 2 s Pause',
  continuous: 'D continuous',
};

function mode() {
  return document.querySelector('input[name="mode"]:checked').value;
}

async function detect() {
  if (!SR) {
    support.textContent = 'Web Speech API nicht vorhanden.';
    log.err('SpeechRecognition / webkitSpeechRecognition fehlt');
    startBtn.disabled = true;
    localBox.disabled = true;
    return;
  }
  const name = window.SpeechRecognition ? 'SpeechRecognition' : 'webkitSpeechRecognition';
  support.textContent = `Web Speech API vorhanden (${name}).`;
  log.ok(`${name} vorhanden`);

  const hasProcessLocally = 'processLocally' in SR.prototype;
  log.info(`processLocally-Eigenschaft: ${hasProcessLocally ? 'ja' : 'nein'}`);
  if (typeof SR.available === 'function') {
    try {
      const state = await SR.available({ langs: ['de-DE'], processLocally: true });
      log.info(`SpeechRecognition.available(de-DE, lokal): ${state}`);
    } catch (error) {
      log.warn(`available() Fehler: ${error.name}`);
    }
  } else {
    log.info('SpeechRecognition.available(): nicht vorhanden');
  }
  if (!hasProcessLocally) localBox.disabled = true;
}

function clearWatchdog() {
  if (watchdog) clearTimeout(watchdog);
  watchdog = null;
}

function signal(event) {
  gotSignal = true;
  clearWatchdog();
  log.info(`#${attempt} Ereignis: ${event}`);
}

function setRunning(value) {
  running = value;
  startBtn.disabled = value;
  stopBtn.disabled = !value;
}

function wire(instance) {
  instance.onstart = () => log.info(`#${attempt} Ereignis: start`);
  instance.onaudiostart = () => signal('audiostart');
  instance.onsoundstart = () => signal('soundstart');
  instance.onspeechstart = () => signal('speechstart');
  instance.onnomatch = () => log.warn(`#${attempt} Ereignis: nomatch`);
  instance.onresult = (event) => {
    gotSignal = true;
    clearWatchdog();
    let text = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      text += result[0].transcript;
      if (result.isFinal) {
        const ms = Math.round(performance.now() - startedAt);
        log.ok(`#${attempt} Ergebnis (final, nach ${ms} ms): „${result[0].transcript.trim()}“`);
      }
    }
    transcript.value = text;
  };
  instance.onerror = (event) => {
    gotSignal = true;
    clearWatchdog();
    log.err(`#${attempt} Fehler: ${event.error}${event.message ? ` (${event.message})` : ''}`);
  };
  instance.onend = () => {
    clearWatchdog();
    lastEndAt = performance.now();
    log.info(`#${attempt} Ereignis: end`);
    setRunning(false);
  };
}

function create(continuous) {
  const instance = new SR();
  instance.lang = 'de-DE';
  instance.interimResults = true;
  instance.continuous = continuous;
  if (localBox.checked && 'processLocally' in instance) {
    instance.processLocally = true;
    log.info('processLocally = true gesetzt');
  }
  wire(instance);
  return instance;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function start() {
  if (running) return;
  const m = mode();
  attempt += 1;
  setRunning(true);

  if (m === 'reuse') {
    reusable = reusable || create(false);
    recognition = reusable;
  } else if (m === 'continuous') {
    recognition = create(true);
  } else {
    if (m === 'delay' && lastEndAt) {
      const remaining = DELAY_MS - (performance.now() - lastEndAt);
      if (remaining > 0) {
        log.info(`#${attempt} warte ${Math.round(remaining)} ms`);
        await wait(remaining);
      }
    }
    recognition = create(false);
  }

  gotSignal = false;
  startedAt = performance.now();
  watchdog = setTimeout(() => {
    if (!gotSignal) {
      log.err(`#${attempt} Watchdog: ${WATCHDOG_MS / 1000} s ohne audiostart, Ergebnis oder Fehler → abgebrochen`);
      try { recognition.abort(); } catch { /* ignore */ }
    }
  }, WATCHDOG_MS);

  try {
    recognition.start();
    log.info(`#${attempt} start() aufgerufen (Variante ${MODE_LABEL[m]})`);
  } catch (error) {
    clearWatchdog();
    setRunning(false);
    log.err(`#${attempt} start() Ausnahme: ${error.name} ${error.message}`);
  }
}

startBtn.addEventListener('click', start);
stopBtn.addEventListener('click', () => recognition && recognition.stop());
for (const radio of document.querySelectorAll('input[name="mode"]')) {
  radio.addEventListener('change', () => log.info(`Variante gewechselt: ${MODE_LABEL[mode()]} (für saubere Messung Seite neu laden)`));
}
document.getElementById('copy').addEventListener('click', () =>
  copyReport('Spracheingabe', log, document.getElementById('fallback')));

detect();
