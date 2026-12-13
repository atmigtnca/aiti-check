import { emulatorPortsForSlot, portFromEnvironment } from '../../src/firebase/emulatorPorts';

export interface EmulatorEnvironment {
  readonly [key: string]: string | undefined;
}

export function emulatorOrigin(env: EmulatorEnvironment): string {
  const host = env.FIREBASE_AUTH_EMULATOR_HOST?.trim() ?? '';
  if (host) return `http://${host}`;
  return `http://127.0.0.1:${emulatorPortsForSlot(env.AITI_EMU_SLOT).authPort}`;
}

export function viteEmulatorPorts(env: EmulatorEnvironment): { readonly authPort: number; readonly firestorePort: number } {
  const slotPorts = emulatorPortsForSlot(env.AITI_EMU_SLOT);
  return {
    authPort: portFromEnvironment(env.VITE_EMU_AUTH_PORT, slotPorts.authPort),
    firestorePort: portFromEnvironment(env.VITE_EMU_FIRESTORE_PORT, slotPorts.firestorePort),
  };
}
