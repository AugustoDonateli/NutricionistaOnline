import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

export interface Photo {
  uri: string;
  width: number;
  height: number;
}

/** Abre a câmera ou a galeria. Devolve null se a pessoa cancelar ou negar a permissão. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<Photo | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85, exif: false };
  if (source === 'camera' && Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  return { uri: a.uri, width: a.width || 1280, height: a.height || 1280 };
}

/**
 * Reduz a foto (lado maior até 1280 px, JPEG) e devolve em base64 para enviar à IA.
 * Fotos menores gastam menos tokens e sobem mais rápido no 4G.
 */
export async function photoToBase64(photo: Photo, maxSide = 1280): Promise<string> {
  const ctx = ImageManipulator.manipulate(photo.uri);
  const scale = Math.min(1, maxSide / Math.max(photo.width, photo.height));
  if (scale < 1) {
    ctx.resize(photo.width >= photo.height ? { width: Math.round(photo.width * scale) } : { height: Math.round(photo.height * scale) });
  }
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ base64: true, compress: 0.72, format: SaveFormat.JPEG });
  const b64 = out.base64 ?? '';
  return b64.replace(/^data:[^,]+,/, '');
}
