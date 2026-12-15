import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { haptic } from '@/lib/haptics';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Row } from './layout';
import { Text } from './Text';
import { colors, radius, shadowStrong, space } from './theme';

// ---------------------------------------------------------------------------
// Diálogo (o Alert do React Native não funciona no navegador)
// ---------------------------------------------------------------------------

interface DialogButton {
  label: string;
  value: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}

interface DialogState {
  open: boolean;
  title: string;
  message?: string;
  icon?: IconName;
  buttons: DialogButton[];
  resolve?: (v: string | null) => void;
  show: (o: { title: string; message?: string; icon?: IconName; buttons: DialogButton[] }) => Promise<string | null>;
  close: (v: string | null) => void;
}

const useDialog = create<DialogState>((set, get) => ({
  open: false,
  title: '',
  buttons: [],
  show: (o) =>
    new Promise((resolve) => {
      get().resolve?.(null);
      set({ open: true, ...o, resolve });
    }),
  close: (v) => {
    get().resolve?.(v);
    set({ open: false, resolve: undefined });
  },
}));

export const dialog = {
  alert(title: string, message?: string) {
    return useDialog.getState().show({ title, message, buttons: [{ label: 'Entendi', value: 'ok', variant: 'primary' }] });
  },
  async confirm(title: string, message?: string, opts: { confirm?: string; cancel?: string; danger?: boolean; icon?: IconName } = {}) {
    const r = await useDialog.getState().show({
      title,
      message,
      icon: opts.icon,
      buttons: [
        { label: opts.cancel ?? 'Cancelar', value: 'cancel', variant: 'secondary' },
        { label: opts.confirm ?? 'Confirmar', value: 'ok', variant: opts.danger ? 'danger' : 'primary' },
      ],
    });
    return r === 'ok';
  },
  choose(title: string, buttons: DialogButton[], message?: string) {
    return useDialog.getState().show({ title, message, buttons });
  },
};

function DialogHost() {
  const d = useDialog();
  return (
    <Modal visible={d.open} transparent animationType="fade" onRequestClose={() => d.close(null)}>
      <Pressable style={{ flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.xl }} onPress={() => d.close(null)}>
        <Pressable
          onPress={() => {}}
          style={{ width: '100%', maxWidth: 420, backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl, gap: space.md, ...shadowStrong }}
        >
          {d.icon && <Icon name={d.icon} size={28} color="primary" />}
          <Text variant="h2">{d.title}</Text>
          {d.message && <Text muted>{d.message}</Text>}
          <View style={{ gap: space.sm, marginTop: space.sm, flexDirection: d.buttons.length === 2 ? 'row-reverse' : 'column' }}>
            {d.buttons
              .slice()
              .reverse()
              .map((b) => (
                <Button key={b.value} title={b.label} variant={b.variant ?? 'secondary'} onPress={() => d.close(b.value)} style={d.buttons.length === 2 ? { flex: 1 } : undefined} full />
              ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Avisos rápidos (toast)
// ---------------------------------------------------------------------------

interface ToastMsg {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
  action?: { label: string; onPress: () => void };
}

const useToast = create<{ items: ToastMsg[]; push: (t: Omit<ToastMsg, 'id'>) => void; remove: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items.slice(-2), { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), t.action ? 5000 : 2800);
  },
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

export const toast = {
  success(text: string, action?: ToastMsg['action']) {
    haptic('success');
    useToast.getState().push({ text, tone: 'success', action });
  },
  info(text: string, action?: ToastMsg['action']) {
    useToast.getState().push({ text, tone: 'info', action });
  },
  error(text: string) {
    haptic('warning');
    useToast.getState().push({ text, tone: 'error' });
  },
};

function ToastItem({ t }: { t: ToastMsg }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [anim]);
  const remove = useToast((s) => s.remove);
  const icon: IconName = t.tone === 'success' ? 'checkmark-circle' : t.tone === 'error' ? 'alert-circle' : 'information-circle';
  return (
    <Animated.View
      style={{
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
        backgroundColor: '#1E2A22',
        borderRadius: radius.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        maxWidth: 520,
        width: '100%',
        ...shadowStrong,
      }}
    >
      <Icon name={icon} size={18} color={t.tone === 'error' ? '#FF8A80' : '#8EE0B2'} />
      <Text style={{ color: colors.white, flex: 1 }} variant="small">
        {t.text}
      </Text>
      {t.action && (
        <Pressable
          onPress={() => {
            t.action!.onPress();
            remove(t.id);
          }}
          hitSlop={8}
        >
          <Text variant="label" style={{ color: '#8EE0B2' }}>
            {t.action.label}
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

function ToastHost() {
  const items = useToast((s) => s.items);
  const insets = useSafeAreaInsets();
  if (!items.length) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 84, alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg }}>
      {items.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </View>
  );
}

export function OverlayHost() {
  return (
    <>
      <ToastHost />
      <DialogHost />
    </>
  );
}

// ---------------------------------------------------------------------------
// Folha inferior (bottom sheet)
// ---------------------------------------------------------------------------

export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  scroll = true,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const wide = width >= 700;
  return (
    <Modal visible={visible} transparent animationType={wide ? 'fade' : 'slide'} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}>
          <Pressable accessibilityLabel="Fechar" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: colors.overlay }} />
          <View
            style={{
              width: '100%',
              maxWidth: wide ? 560 : undefined,
              maxHeight: height * (wide ? 0.85 : 0.9),
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              borderBottomLeftRadius: wide ? radius.xl : 0,
              borderBottomRightRadius: wide ? radius.xl : 0,
              paddingBottom: wide ? space.lg : insets.bottom + space.md,
              ...shadowStrong,
            }}
          >
            {!wide && <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: space.sm }} />}
            {(title || subtitle) && (
              <Row justify="space-between" align="flex-start" style={{ paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.sm }}>
                <View style={{ flex: 1, gap: 2 }}>
                  {title && <Text variant="h2">{title}</Text>}
                  {subtitle && (
                    <Text variant="small" muted>
                      {subtitle}
                    </Text>
                  )}
                </View>
                <Pressable accessibilityLabel="Fechar" onPress={onClose} hitSlop={10} style={{ padding: 4 }}>
                  <Icon name="close" size={22} color="textMuted" />
                </Pressable>
              </Row>
            )}
            {scroll ? (
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.md }}>
                {children}
              </ScrollView>
            ) : (
              <View style={{ paddingHorizontal: space.xl, paddingBottom: space.lg, gap: space.md, flexShrink: 1 }}>{children}</View>
            )}
            {footer && <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm, gap: space.sm }}>{footer}</View>}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
