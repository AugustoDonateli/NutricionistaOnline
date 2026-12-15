import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

type Kind = 'light' | 'medium' | 'success' | 'warning' | 'select';

export function haptic(kind: Kind = 'light') {
  if (Platform.OS === 'web') return;
  try {
    switch (kind) {
      case 'light':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'medium':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'success':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'warning':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'select':
        void Haptics.selectionAsync();
        break;
    }
  } catch {
    // sem vibração disponível
  }
}
