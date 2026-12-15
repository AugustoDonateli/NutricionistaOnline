import { Platform, Share } from 'react-native';
import { toast } from '@/ui/overlay';

/** Compartilha um texto (WhatsApp, notas...). No navegador sem compartilhamento, copia. */
export async function shareText(message: string, copiedMsg = 'Copiado. É só colar onde quiser.') {
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ text: message });
        return;
      }
      await nav?.clipboard?.writeText(message);
      toast.success(copiedMsg);
      return;
    }
    await Share.share({ message });
  } catch {
    // cancelado pela pessoa
  }
}
