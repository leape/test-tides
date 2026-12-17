import { createLog, copyReport } from './common.js';

const log = createLog(document.getElementById('log'));
const support = document.getElementById('support');
const shareBtn = document.getElementById('share');
const promptArea = document.getElementById('prompt');
const lengthInfo = document.getElementById('length');
const apps = document.getElementById('apps');

// Synthetic sample data only. No real entries.
const HEADER = `Du wertest ein persönliches Gesundheits-Tagebuch aus. Stelle keine Diagnosen, formuliere beschreibend und verweise bei Auffälligkeiten auf eine ärztliche Abklärung. Gliedere die Antwort in: Überblick, Beobachtungen, mögliche Zusammenhänge, Fragen für ein Gespräch mit Fachleuten.

DIES IST EIN TEST MIT ERFUNDENEN DATEN.

Zeitraum: 2026-10-01 bis 2026-12-15
Fakten: 42 Tage mit Einträgen; Kopfschmerzen an 9 Tagen; schlecht geschlafen an 14 Tagen.

Einträge:
`;
const LINES = [
  'Schlaf: schlecht; Stimmung: gereizt | Notiz: unruhige Nacht, früh aufgewacht',
  'Schmerzen: Kopfschmerzen (leicht) | Notiz: nachmittags, nach langem Bildschirmtag',
  'Stimmung: ausgeglichen; Energie: normal',
  'Schlaf: gut; Bewegung: Spaziergang, draußen',
  'Verdauung: Blähungen; Auslöser: großes Essen',
  'Schmerzen: Nacken (mittel); Stress: gestresst (stark)',
];

function buildPrompt(target) {
  let text = HEADER;
  const firstDay = Date.UTC(2026, 9, 1);
  const lastDay = Date.UTC(2026, 11, 15);
  let day = new Date(firstDay);
  let i = 0;
  while (text.length < target - 20) {
    // Wrap around inside the stated range so dates never exceed it.
    if (day.getTime() > lastDay) day = new Date(firstDay);
    const date = day.toISOString().slice(0, 10);
    const hour = String(7 + (i % 14)).padStart(2, '0');
    text += `${date} ${hour}:${String((i * 7) % 60).padStart(2, '0')} | ${LINES[i % LINES.length]}\n`;
    if (i % 2 === 1) day = new Date(day.getTime() + 86400000);
    i += 1;
  }
  return `${text}ENDE-MARKER`;
}

function currentSize() {
  return Number(document.querySelector('input[name="size"]:checked').value);
}

let prompt = '';
function refresh() {
  prompt = buildPrompt(currentSize());
  promptArea.value = prompt;
  lengthInfo.textContent = `${prompt.length.toLocaleString('de-DE')} Zeichen`;
}

function detect() {
  const canShare = 'share' in navigator;
  const canShareText = canShare && (!navigator.canShare || navigator.canShare({ text: 'x' }));
  support.textContent = canShareText ? 'Teilen per Web Share API möglich.' : 'Teilen per Web Share API nicht möglich.';
  log.info(`navigator.share: ${canShare ? 'ja' : 'nein'}; canShare(text): ${canShareText ? 'ja' : 'nein'}`);
  log.info(`navigator.clipboard.writeText: ${navigator.clipboard && navigator.clipboard.writeText ? 'ja' : 'nein'}`);
  if (!canShareText) shareBtn.disabled = true;
}

// Prompt is built before the click so share() runs directly in the click handler (user activation).
shareBtn.addEventListener('click', async () => {
  const size = prompt.length;
  try {
    await navigator.share({ title: 'Tides', text: prompt });
    log.ok(`Teilen abgeschlossen (${size} Zeichen). Ziel-App und Vollständigkeit notieren.`);
  } catch (error) {
    if (error.name === 'AbortError') log.info(`Teilen abgebrochen (${size} Zeichen)`);
    else log.err(`Teilen fehlgeschlagen: ${error.name} ${error.message}`);
  }
});

document.getElementById('copy-prompt').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(prompt);
    log.ok(`Kopiert (${prompt.length} Zeichen)`);
    apps.hidden = false;
  } catch (error) {
    log.err(`Kopieren fehlgeschlagen: ${error.name}. Fallback: Text im Feld markieren.`);
    promptArea.closest('details').open = true;
    promptArea.select();
  }
});

for (const radio of document.querySelectorAll('input[name="size"]')) {
  radio.addEventListener('change', refresh);
}

document.getElementById('copy').addEventListener('click', () =>
  copyReport('Teilen und Kopieren', log, document.getElementById('fallback')));

refresh();
detect();
