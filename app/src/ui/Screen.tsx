import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Row } from './layout';
import { Text } from './Text';
import { colors, MAX_CONTENT_WIDTH, space } from './theme';

export interface ScreenProps {
  children: ReactNode;
  /** Título grande no topo (telas das abas). */
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  headerLeft?: ReactNode;
  scroll?: boolean;
  /** Conteúdo fixo no rodapé (botões de ação). */
  footer?: ReactNode;
  /** Aplicar a margem segura do topo (telas sem cabeçalho do navegador). */
  safeTop?: boolean;
  padded?: boolean;
  gap?: number;
  maxWidth?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
  contentStyle?: ViewStyle;
  bg?: string;
}

export function Screen({
  children,
  title,
  subtitle,
  headerRight,
  headerLeft,
  scroll = true,
  footer,
  safeTop = false,
  padded = true,
  gap = space.lg,
  maxWidth = MAX_CONTENT_WIDTH,
  onRefresh,
  refreshing,
  contentStyle,
  bg = colors.bg,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const inner: ViewStyle = {
    width: '100%',
    maxWidth,
    alignSelf: 'center',
    paddingHorizontal: padded ? space.lg : 0,
    gap,
  };
  const header = (title || headerRight || headerLeft) && (
    <Row justify="space-between" align="flex-end" gap="md" style={{ paddingTop: space.sm }}>
      {headerLeft}
      <View style={{ flex: 1, gap: 2 }}>
        {title && <Text variant="title">{title}</Text>}
        {subtitle && (
          <Text variant="small" muted>
            {subtitle}
          </Text>
        )}
      </View>
      {headerRight}
    </Row>
  );
  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: (safeTop ? insets.top : 0) + space.md, paddingBottom: space.xxxl + (footer ? 0 : insets.bottom) }}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >
      <View style={[inner, contentStyle]}>
        {header}
        {children}
      </View>
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingTop: (safeTop ? insets.top : 0) + space.md }, inner, contentStyle]}>
      {header}
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: bg }}>
      {body}
      {footer && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.surface,
            paddingTop: space.md,
            paddingBottom: insets.bottom + space.md,
          }}
        >
          <View style={{ width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: space.lg, gap: space.sm }}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
