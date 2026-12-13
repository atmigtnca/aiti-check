import { EMULATOR } from '../src/firebase/config';
import { emulatorPortsForSlot, slotNumber } from '../src/firebase/emulatorPorts';

describe('emulator slot ports', () => {
  test('slot 0 uses the base ports', () => {
    expect(emulatorPortsForSlot(0)).toEqual({
      authPort: 19099,
      firestorePort: 18080,
      hubPort: 14400,
      loggingPort: 14500,
      firestoreWebsocketPort: 14600,
    });
    expect(emulatorPortsForSlot('0')).toEqual(emulatorPortsForSlot(0));
  });

  test('slot 2 shifts every port by 2000', () => {
    expect(emulatorPortsForSlot(2)).toEqual({
      authPort: 21099,
      firestorePort: 20080,
      hubPort: 16400,
      loggingPort: 16500,
      firestoreWebsocketPort: 16600,
    });
    expect(emulatorPortsForSlot(' 2 ')).toEqual(emulatorPortsForSlot(2));
  });

  test('invalid slot values fall back to slot 0', () => {
    for (const value of ['', 'abc', '-1', '1.5', undefined, null, -1, 1.5]) {
      expect(slotNumber(value)).toBe(0);
      expect(emulatorPortsForSlot(value)).toEqual(emulatorPortsForSlot(0));
    }
  });

  test('EMULATOR defaults to slot 0 ports without build environment', () => {
    expect(EMULATOR.authPort).toBe(19099);
    expect(EMULATOR.firestorePort).toBe(18080);
  });
});
