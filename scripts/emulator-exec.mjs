import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = [...process.argv.slice(2)];

let slotValue = process.env.AITI_EMU_SLOT;
let explicit = slotValue !== undefined;
if (args[0] === '--slot') {
  slotValue = args[1];
  explicit = true;
  args.splice(0, 2);
} else if (args[0]?.startsWith('--slot=')) {
  slotValue = args[0].slice('--slot='.length);
  explicit = true;
  args.shift();
}
if (args.length === 0) {
  console.error('emulator-exec: command is required');
  process.exit(2);
}

function slotNumber(value) {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 ? value : 0;
  if (typeof value !== 'string') return 0;
  const text = value.trim();
  if (!/^\d+$/.test(text)) return 0;
  const slot = Number(text);
  return Number.isSafeInteger(slot) ? slot : 0;
}

const slot = slotNumber(slotValue);
const offset = slot * 1000;
const config = JSON.parse(readFileSync(join(root, 'firebase.json'), 'utf8'));
const emulators = config.emulators;
const authPort = emulators.auth.port + offset;
const firestorePort = emulators.firestore.port + offset;
emulators.auth.port = authPort;
emulators.firestore.port = firestorePort;
emulators.hub.port += offset;
emulators.logging.port += offset;
emulators.firestore.websocketPort = (emulators.firestore.websocketPort ?? 14600) + offset;
const configName = `firebase.emu-slot${slot}.json`;
writeFileSync(join(root, configName), `${JSON.stringify(config)}\n`);

const env = { ...process.env };
if (explicit || !env.VITE_EMU_AUTH_PORT) env.VITE_EMU_AUTH_PORT = String(authPort);
if (explicit || !env.VITE_EMU_FIRESTORE_PORT) env.VITE_EMU_FIRESTORE_PORT = String(firestorePort);

const result = spawnSync('firebase', ['--config', configName, 'emulators:exec', '--only', 'auth,firestore', args.join(' ')], {
  cwd: root,
  env,
  stdio: 'inherit',
});
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
