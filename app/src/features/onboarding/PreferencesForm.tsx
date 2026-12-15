import type { OnboardingDraft } from '@/state/profile';
import { BUDGET_OPTIONS, DIET_OPTIONS, DISLIKE_GROUPS, RESTRICTION_OPTIONS } from '@/features/profileOptions';
import { Chip, ChipGroup, ChoiceCards, Col, MultiChipGroup, Row, Segmented, Text } from '@/ui';

const MEALS = [3, 4, 5, 6].map((n) => ({ value: n, label: `${n} refeições` }));

export function PreferencesForm({ value, onChange }: { value: OnboardingDraft; onChange: (p: Partial<OnboardingDraft>) => void }) {
  const dislikes = value.dislikes ?? [];
  return (
    <>
      <Col gap="sm">
        <Text variant="label">Como você come?</Text>
        <ChoiceCards options={DIET_OPTIONS} value={value.dietStyle ?? 'omnivore'} onChange={(dietStyle) => onChange({ dietStyle })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Alguma restrição?</Text>
        <MultiChipGroup options={RESTRICTION_OPTIONS} value={value.restrictions ?? []} onChange={(restrictions) => onChange({ restrictions })} />
        <Text variant="caption" faint>
          Por preferência ou intolerância leve. Alergia alimentar grave precisa de acompanhamento profissional.
        </Text>
      </Col>
      <Col gap="sm">
        <Text variant="label">Quantas refeições por dia?</Text>
        <ChipGroup options={MEALS} value={value.mealsPerDay ?? 5} onChange={(mealsPerDay) => onChange({ mealsPerDay })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Orçamento do mercado</Text>
        <ChoiceCards options={BUDGET_OPTIONS} value={value.budget ?? 'moderado'} onChange={(budget) => onChange({ budget })} />
      </Col>
      <Col gap="sm">
        <Text variant="label">Usa whey ou outro suplemento de proteína?</Text>
        <Segmented
          options={[
            { value: 'nao', label: 'Não uso' },
            { value: 'sim', label: 'Uso' },
          ]}
          value={value.useSupplements ? 'sim' : 'nao'}
          onChange={(v) => onChange({ useSupplements: v === 'sim' })}
        />
        <Text variant="caption" faint>
          Só incluímos como alimento no cardápio (ex.: no shake). Nunca indicamos doses de suplementos.
        </Text>
      </Col>
      <Col gap="sm">
        <Text variant="label">O que você não come de jeito nenhum?</Text>
        <Row gap="sm" wrap>
          {DISLIKE_GROUPS.map((g) => {
            const on = g.ids.every((id) => dislikes.includes(id));
            return (
              <Chip
                key={g.label}
                label={g.label}
                size="sm"
                selected={on}
                onPress={() => onChange({ dislikes: on ? dislikes.filter((d) => !g.ids.includes(d)) : Array.from(new Set([...dislikes, ...g.ids])) })}
              />
            );
          })}
        </Row>
        <Text variant="caption" faint>
          Dá para marcar qualquer outro alimento depois, direto no montador.
        </Text>
      </Col>
    </>
  );
}
