import { createLog, copyReport } from './common.js';

const log = createLog(document.getElementById('log'));
const support = document.getElementById('support');
const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');
const localBox = document.getElementById('local');
const transcript = document.getElementById('transcript');

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const WATCHDOG_MS = 5000;

let recognition = null;
let watchdog = null;
let gotSignal = false;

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
  log.info(`Ereignis: ${event}`);
}

function start() {
  recognition = new SR();
  recognition.lang = 'de-DE';
  recognition.interimResults = true;
  recognition.continuous = false;
  if (localBox.checked && 'processLocally' in recognition) {
    recognition.processLocally = true;
    log.info('processLocally = true gesetzt');
  }

  gotSignal = false;
  const startedAt = performance.now();

  recognition.onstart = () => log.info('Ereignis: start');
  recognition.onaudiostart = () => signal('audiostart');
  recognition.onsoundstart = () => signal('soundstart');
  recognition.onspeechstart = () => signal('speechstart');
  recognition.onnomatch = () => log.warn('Ereignis: nomatch');
  recognition.onresult = (event) => {
    gotSignal = true;
    clearWatchdog();
    let text = '';
    let final = false;
    for (const result of event.results) {
      text += result[0].transcript;
      final = final || result.isFinal;
    }
    transcript.value = text;
    if (final) {
      const ms = Math.round(performance.now() - startedAt);
      log.ok(`Ergebnis (final, nach ${ms} ms): „${text}“`);
    }
  };
  recognition.onerror = (event) => {
    gotSignal = true;
    clearWatchdog();
    log.err(`Fehler: ${event.error}${event.message ? ` (${event.message})` : ''}`);
  };
  recognition.onend = () => {
    clearWatchdog();
    log.info('Ereignis: end');
    startBtn.disabled = false;
    stopBtn.disabled = true;
  };

  watchdog = setTimeout(() => {
    if (!gotSignal) {
      log.err(`Watchdog: ${WATCHDOG_MS / 1000} s ohne audiostart, Ergebnis oder Fehler → abgebrochen (API vorhanden, aber stumm?)`);
      try { recognition.abort(); } catch { /* ignore */ }
    }
  }, WATCHDOG_MS);

  try {
    recognition.start();
    startBtn.disabled = true;
    stopBtn.disabled = false;
    log.info('start() aufgerufen');
  } catch (error) {
    clearWatchdog();
    log.err(`start() Ausnahme: ${error.name} ${error.message}`);
  }
}

startBtn.addEventListener('click', start);
stopBtn.addEventListener('click', () => recognition && recognition.stop());
document.getElementById('copy').addEventListener('click', () =>
  copyReport('Spracheingabe', log, document.getElementById('fallback')));

detect();
