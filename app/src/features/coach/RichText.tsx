import { Fragment } from 'react';
import { View } from 'react-native';
import { Text, space } from '@/ui';

/** Markdown mínimo das respostas do coach: parágrafos, listas com "-" ou "1." e **negrito**. */
export function RichText({ text, color }: { text: string; color?: string }) {
  const lines = text.split('\n');
  return (
    <View style={{ gap: 6 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return null;
        const bullet = line.match(/^\s*(?:[-•*]|(\d+)[.)])\s+(.*)$/);
        const content = bullet ? bullet[2] : line.replace(/^#+\s*/, '');
        const inline = renderInline(content, color);
        if (bullet) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm, paddingLeft: 2 }}>
              <Text variant="body" style={{ color, minWidth: 14 }}>
                {bullet[1] ? `${bullet[1]}.` : '•'}
              </Text>
              <Text variant="body" style={{ color, flex: 1 }}>
                {inline}
              </Text>
            </View>
          );
        }
        return (
          <Text key={i} variant="body" style={{ color }}>
            {inline}
          </Text>
        );
      })}
    </View>
  );
}

function renderInline(s: string, color?: string) {
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? (
      <Text key={i} variant="bodyStrong" style={{ color }}>
        {p.slice(2, -2)}
      </Text>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}
