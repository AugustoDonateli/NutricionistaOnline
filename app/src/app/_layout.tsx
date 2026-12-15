import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider, router, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { listenReminderTaps } from '@/features/reminders';
import { useSync } from '@/lib/sync';
import { useProfile } from '@/state/profile';
import { OverlayHost, colors, font } from '@/ui';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 60_000 } } });

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, primary: colors.primary, text: colors.text, border: colors.border },
};

export default function RootLayout() {
  const onboarded = useProfile((s) => s.onboarded);
  useSync();

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = 'pt-BR';
      document.body.style.backgroundColor = colors.bg;
    }
    let stop = () => {};
    void listenReminderTaps((href) => router.push(href as Href)).then((s) => (stop = s));
    return () => stop();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navTheme}>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: colors.bg },
              headerTitleStyle: { fontWeight: '700', fontSize: 17, fontFamily: font.family, color: colors.text },
              headerTintColor: colors.primary,
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Protected guard={onboarded} redirectTo="/inicio">
              <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Início' }} />
              <Stack.Screen name="prato/[date]/[slot]" options={{ title: 'Montador de prato' }} />
              <Stack.Screen name="alimento/buscar" options={{ title: 'Adicionar alimento' }} />
              <Stack.Screen name="alimento/[id]" options={{ title: 'Alimento' }} />
              <Stack.Screen name="alimento/novo" options={{ title: 'Novo alimento' }} />
              <Stack.Screen name="scanner" options={{ title: 'Código de barras' }} />
              <Stack.Screen name="ia/texto" options={{ title: 'Escrever o que comi' }} />
              <Stack.Screen name="ia/foto" options={{ title: 'Foto da refeição' }} />
              <Stack.Screen name="compras" options={{ title: 'Lista de compras' }} />
              <Stack.Screen name="despensa" options={{ title: 'Minha despensa' }} />
              <Stack.Screen name="favoritos" options={{ title: 'Refeições favoritas' }} />
              <Stack.Screen name="peso" options={{ title: 'Peso' }} />
              <Stack.Screen name="medidas" options={{ title: 'Medidas' }} />
              <Stack.Screen name="fotos" options={{ title: 'Fotos de progresso' }} />
              <Stack.Screen name="checkin" options={{ title: 'Ajuste da semana' }} />
              <Stack.Screen name="perfil/index" options={{ title: 'Perfil' }} />
              <Stack.Screen name="perfil/dados" options={{ title: 'Meus dados' }} />
              <Stack.Screen name="perfil/preferencias" options={{ title: 'Preferências' }} />
              <Stack.Screen name="perfil/metas" options={{ title: 'Minhas metas' }} />
              <Stack.Screen name="perfil/lembretes" options={{ title: 'Lembretes' }} />
              <Stack.Screen name="perfil/privacidade" options={{ title: 'Privacidade e dados' }} />
              <Stack.Screen name="premium" options={{ title: 'Premium', presentation: 'modal' }} />
            </Stack.Protected>
            <Stack.Protected guard={!onboarded} redirectTo="/">
              <Stack.Screen name="inicio" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Screen name="conta" options={{ title: 'Conta' }} />
            <Stack.Screen name="sobre" options={{ title: 'Sobre e termos' }} />
          </Stack>
          <OverlayHost />
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
