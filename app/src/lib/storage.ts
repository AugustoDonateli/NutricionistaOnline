import 'expo-sqlite/localStorage/install';

/** Armazenamento chave-valor local (no celular usa SQLite por baixo). */
export const kv: Storage = globalThis.localStorage;
