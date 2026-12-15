import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { formatDayMonth, today } from '@/core/dates';
import { pickPhoto } from '@/features/ai/photo';
import { deleteProgressPhoto, storeProgressPhoto } from '@/features/progress/photos';
import { uid } from '@/lib/id';
import { live } from '@/state/persist';
import { useProgress, type PhotoPose, type PhotoRec } from '@/state/progress';
import { Button, Card, Col, EmptyState, Notice, Row, Screen, SectionHeader, Segmented, Sheet, Text, colors, dialog, radius, space, toast } from '@/ui';

const POSES: { value: PhotoPose; label: string }[] = [
  { value: 'frente', label: 'Frente' },
  { value: 'lado', label: 'Lado' },
  { value: 'costas', label: 'Costas' },
];

export default function Photos() {
  const photos = useProgress((s) => s.photos);
  const [pose, setPose] = useState<PhotoPose>('frente');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<PhotoRec | null>(null);
  const list = useMemo(() => live(photos).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt), [photos]);
  const byDate = useMemo(() => {
    const m = new Map<string, PhotoRec[]>();
    for (const p of list) m.set(p.date, [...(m.get(p.date) ?? []), p]);
    return [...m.entries()];
  }, [list]);
  const ofPose = list.filter((p) => p.pose === pose);
  const compare = ofPose.length >= 2 ? [ofPose[ofPose.length - 1], ofPose[0]] : null;

  const add = async (src: 'camera' | 'library') => {
    const ph = await pickPhoto(src);
    if (!ph) return;
    setBusy(true);
    try {
      const uri = await storeProgressPhoto(ph);
      useProgress.getState().addPhoto({ id: uid(), date: today(), pose, uri });
      toast.success('Foto guardada no aparelho');
    } catch {
      toast.error('Não foi possível guardar a foto.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Notice tone="soft" icon="lock-closed-outline" title="Suas fotos ficam só neste aparelho">
        Elas não vão para a nuvem nem para a IA.{Platform.OS === 'web' ? ' No navegador, guardamos uma versão reduzida; limpar os dados do site apaga as fotos.' : ''} Mesma luz, mesma roupa e mesma distância a cada 2 a 4 semanas deixam a comparação justa.
      </Notice>

      <Segmented options={POSES} value={pose} onChange={setPose} />
      <Row gap="sm">
        <Button title="Tirar foto" icon="camera" style={{ flex: 1 }} loading={busy} onPress={() => add('camera')} />
        <Button title="Da galeria" icon="images-outline" variant="secondary" style={{ flex: 1 }} disabled={busy} onPress={() => add('library')} />
      </Row>

      {compare && (
        <>
          <SectionHeader title="Antes e agora" subtitle={`${POSES.find((p) => p.value === pose)!.label}: primeira x mais recente`} />
          <Row gap="sm">
            {compare.map((p) => (
              <Col key={p.id} flex={1} gap={4}>
                <Image source={{ uri: p.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }} contentFit="cover" />
                <Text variant="caption" muted center>
                  {formatDayMonth(p.date)}
                </Text>
              </Col>
            ))}
          </Row>
        </>
      )}

      {!list.length ? (
        <EmptyState icon="images-outline" title="Nenhuma foto ainda" message="As fotos mostram mudanças que a balança não pega, principalmente para quem está ganhando músculo." />
      ) : (
        byDate.map(([date, ps]) => (
          <Col key={date} gap="xs">
            <Text variant="overline" muted>
              {formatDayMonth(date)}
            </Text>
            <Row gap="sm" wrap>
              {ps.map((p) => (
                <Pressable key={p.id} onPress={() => setOpen(p)} accessibilityLabel={`Foto ${p.pose} de ${formatDayMonth(p.date)}`}>
                  <Image source={{ uri: p.uri }} style={{ width: 96, height: 128, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }} contentFit="cover" />
                  <View style={{ position: 'absolute', left: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 2 }}>
                    <Text variant="caption" style={{ color: '#fff' }}>
                      {p.pose}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </Row>
          </Col>
        ))
      )}

      <Sheet
        visible={!!open}
        onClose={() => setOpen(null)}
        title={open ? `${POSES.find((p) => p.value === open.pose)?.label} · ${formatDayMonth(open.date)}` : ''}
        footer={
          <Button
            title="Apagar foto"
            variant="danger"
            icon="trash-outline"
            full
            onPress={async () => {
              if (!open) return;
              if (!(await dialog.confirm('Apagar esta foto?', 'Ela será removida do aparelho.', { confirm: 'Apagar', danger: true }))) return;
              useProgress.getState().removePhoto(open.id);
              void deleteProgressPhoto(open.uri);
              setOpen(null);
            }}
          />
        }
      >
        {open && (
          <Card padded={false}>
            <Image source={{ uri: open.uri }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.lg }} contentFit="contain" />
          </Card>
        )}
      </Sheet>
    </Screen>
  );
}
