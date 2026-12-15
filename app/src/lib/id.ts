import * as Crypto from 'expo-crypto';

/** Identificador único (UUID v4), compatível com o banco. */
export function uid(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    // reserva: não criptográfico, mas único o suficiente para dados locais
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }
}
