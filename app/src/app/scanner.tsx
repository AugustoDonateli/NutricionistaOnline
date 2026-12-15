import { CameraView, useCameraPermissions } from 'expo-camera';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { today } from '@/core/dates';
import type { MealSlot } from '@/core/types';
import { lookupBarcode } from '@/features/customFood';
import { useFoods } from '@/state/foods';
import { live } from '@/state/persist';
import { Button, Card, Field, Notice, Screen, Text, colors, radius, space } from '@/ui';

export default function Scanner() {
  const router = useRouter();
  const p = useLocalSearchParams<{ date?: string; slot?: MealSlot }>();
  const date = p.date ?? today();
  const slot = p.slot ?? 'almoco';
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const handled = useRef(false);

  const handle = async (raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length < 8 || busy) return;
    setBusy(true);
    setMsg(null);
    // já cadastrado por você?
    const mine = live(useFoods.getState().custom).find((f) => f.barcode === clean);
    if (mine) {
      router.replace({ pathname: '/alimento/[id]', params: { id: mine.id, date, slot } });
      return;
    }
    try {
      const prod = await lookupBarcode(clean);
      if (prod) {
        router.replace({
          pathname: '/alimento/novo',
          params: {
            date,
            slot,
            barcode: clean,
            from: 'off',
            name: prod.name,
            brand: prod.brand ?? '',
            kcal: String(prod.per100.kcal),
            prot: String(prod.per100.p),
            carb: String(prod.per100.c),
            fat: String(prod.per100.f),
            fib: String(prod.per100.fib),
            serving: prod.servingG ? String(prod.servingG) : '',
          },
        });
        return;
      }
      setMsg('Não achamos este código na base aberta. Você pode cadastrar o produto com os dados do rótulo.');
    } catch {
      setMsg('Sem conexão para consultar o código agora. Tente de novo ou cadastre pelo rótulo.');
    }
    handled.current = false;
    setBusy(false);
  };

  const cameraAvailable = Platform.OS !== 'web';

  return (
    <Screen>
      {cameraAvailable && permission?.granted ? (
        <View style={{ height: 300, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={(r) => {
              if (handled.current) return;
              handled.current = true;
              void handle(r.data);
            }}
          />
          <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '40%', height: 70, borderWidth: 3, borderColor: colors.accent, borderRadius: 12 }} />
        </View>
      ) : cameraAvailable ? (
        <Card tone="soft">
          <Text>Para ler o código de barras, precisamos da câmera.</Text>
          <Button title="Permitir câmera" icon="camera" onPress={() => void requestPermission()} />
        </Card>
      ) : (
        <Notice tone="info">No navegador, digite os números do código de barras (ficam embaixo das barras).</Notice>
      )}
      <Field
        label="Ou digite o código"
        keyboardType="number-pad"
        inputMode="numeric"
        value={code}
        onChangeText={setCode}
        placeholder="7891234567890"
        onSubmitEditing={() => void handle(code)}
      />
      <Button title="Buscar" icon="search" loading={busy} disabled={code.replace(/\D/g, '').length < 8} onPress={() => void handle(code)} />
      {msg && (
        <Card tone="warning" gap={space.sm}>
          <Text>{msg}</Text>
          <Button title="Cadastrar pelo rótulo" variant="secondary" onPress={() => router.replace({ pathname: '/alimento/novo', params: { date, slot, barcode: code.replace(/\D/g, '') } })} />
        </Card>
      )}
      <Text variant="caption" faint>
        Dados de produtos: Open Food Facts (base aberta e colaborativa, licença ODbL).
      </Text>
    </Screen>
  );
}
