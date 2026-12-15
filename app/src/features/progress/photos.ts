import * as FS from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { photoToBase64, type Photo } from '@/features/ai/photo';
import { uid } from '@/lib/id';

/**
 * Fotos de progresso ficam só no aparelho (nunca vão para a nuvem sem pedido).
 * No celular: cópia na pasta de documentos do app. No navegador: imagem reduzida guardada como data URL.
 */
export async function storeProgressPhoto(photo: Photo): Promise<string> {
  if (Platform.OS === 'web') {
    const b64 = await photoToBase64(photo, 720);
    return `data:image/jpeg;base64,${b64}`;
  }
  const dir = `${FS.documentDirectory}progresso/`;
  const info = await FS.getInfoAsync(dir);
  if (!info.exists) await FS.makeDirectoryAsync(dir, { intermediates: true });
  const to = `${dir}${uid()}.jpg`;
  await FS.copyAsync({ from: photo.uri, to });
  return to;
}

export async function deleteProgressPhoto(uri: string) {
  if (Platform.OS === 'web' || !uri.startsWith('file:')) return;
  try {
    await FS.deleteAsync(uri, { idempotent: true });
  } catch {
    // já não existe
  }
}
