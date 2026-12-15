import { Platform, Share } from 'react-native';
import { BRAND } from '@/brand';
import { householdMeasure } from '@/core/food';
import type { Plate } from '@/core/plate/compose';
import { IconButton, toast } from '@/ui';
import { getCatalog } from '../engine';

export function plateText(plate: Plate, title: string): string {
  const catalog = getCatalog();
  const lines = plate.items.map((it) => {
    const f = catalog.get(it.foodId);
    if (!f) return '';
    const hm = householdMeasure(f, it.grams);
    return `• ${f.name} — ${hm ? `${hm.text} (${it.grams} g)` : `${it.grams} g`}`;
  });
  const t = plate.totals;
  return [
    `${title} montado no ${BRAND.name}:`,
    ...lines,
    '',
    `${Math.round(t.kcal)} kcal · proteína ${Math.round(t.protein)} g · carboidratos ${Math.round(t.carbs)} g · gorduras ${Math.round(t.fat)} g`,
  ].join('\n');
}

export async function sharePlate(plate: Plate, title: string) {
  const message = plateText(plate, title);
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined;
      if (nav?.share) {
        await nav.share({ text: message });
        return;
      }
      await nav?.clipboard?.writeText(message);
      toast.success('Prato copiado. É só colar onde quiser.');
      return;
    }
    await Share.share({ message });
  } catch {
    // cancelado pelo usuário
  }
}

export function SharePlateButton({ plate, title }: { plate: Plate; title: string }) {
  return <IconButton icon="share-outline" label="Compartilhar prato" onPress={() => void sharePlate(plate, title)} />;
}
