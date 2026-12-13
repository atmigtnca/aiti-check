export interface EmulatorPorts {
  readonly authPort: number;
  readonly firestorePort: number;
  readonly hubPort: number;
  readonly loggingPort: number;
  readonly firestoreWebsocketPort: number;
}

export const EMULATOR_BASE_PORTS: EmulatorPorts = {
  authPort: 19099,
  firestorePort: 18080,
  hubPort: 14400,
  loggingPort: 14500,
  firestoreWebsocketPort: 14600,
};

export function slotNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 0 ? value : 0;
  if (typeof value !== 'string') return 0;
  const text = value.trim();
  if (!/^\d+$/.test(text)) return 0;
  const slot = Number(text);
  return Number.isSafeInteger(slot) ? slot : 0;
}

export function emulatorPortsForSlot(value: unknown): EmulatorPorts {
  const offset = slotNumber(value) * 1000;
  return {
    authPort: EMULATOR_BASE_PORTS.authPort + offset,
    firestorePort: EMULATOR_BASE_PORTS.firestorePort + offset,
    hubPort: EMULATOR_BASE_PORTS.hubPort + offset,
    loggingPort: EMULATOR_BASE_PORTS.loggingPort + offset,
    firestoreWebsocketPort: EMULATOR_BASE_PORTS.firestoreWebsocketPort + offset,
  };
}

export function portFromEnvironment(value: unknown, fallback: number): number {
  if (typeof value === 'number') return Number.isInteger(value) && value >= 1 && value <= 65535 ? value : fallback;
  if (typeof value !== 'string') return fallback;
  const text = value.trim();
  if (!/^\d+$/.test(text)) return fallback;
  const port = Number(text);
  return port >= 1 && port <= 65535 ? port : fallback;
}
