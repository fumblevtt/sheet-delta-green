import { type ChatRollProps, type Roll, useLocalize } from '@fumblevtt/sdk';
import { type Static, type TSchema, Type } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';

import { lethalityDamage, rollOutcome } from './rules';

/** `Roll.data` is opaque JSON; only rolls made by this sheet have it. */
const percent = Type.Integer({ minimum: 0, maximum: 100 });
const TestData = Type.Object({
  // Missing on rolls made before lethality rolls existed.
  kind: Type.Optional(Type.Literal('test')),
  target: percent,
  base: Type.Integer(),
  modifier: Type.Integer(),
});
const LethalityData = Type.Object({ kind: Type.Literal('lethality'), target: percent });
const ImprovementData = Type.Object({
  kind: Type.Literal('improvement'),
  skills: Type.Array(Type.String()),
});

function dataOf<T extends TSchema>(schema: T, roll: Roll): Static<T> | null {
  const data: unknown = roll.data;
  return Value.Check(schema, data) ? data : null;
}

const formatModifier = (modifier: number) => (modifier > 0 ? `+${modifier}%` : `−${-modifier}%`);
const d100 = (total: number) => String(total).padStart(2, '0');

function Stamp({ kind, children }: { kind: string; children: string }) {
  return <p className={`dg-stamp dg-stamp--${kind}`}>{children}</p>;
}

function PercentileResult({ roll, target, note }: { roll: Roll; target: number; note?: string }) {
  const t = useLocalize();
  return (
    <p className="dg-chat__result">
      <strong>{d100(roll.total)}</strong>
      <span>
        {' '}
        {t('chat.versus', { target })}
        {note && ` (${note})`}
      </span>
    </p>
  );
}

function RollBody({ roll }: { roll: Roll }) {
  const t = useLocalize();
  const lethality = dataOf(LethalityData, roll);
  if (lethality) {
    const lethal = roll.total <= lethality.target;
    return (
      <>
        <PercentileResult
          roll={roll}
          target={lethality.target}
        />
        {lethal ? (
          <Stamp kind="lethal">{t('chat.lethal')}</Stamp>
        ) : (
          <Stamp kind="failure">{t('chat.damage', { damage: lethalityDamage(roll.total) })}</Stamp>
        )}
      </>
    );
  }

  const improvement = dataOf(ImprovementData, roll);
  if (improvement) {
    return (
      <ul className="dg-chat__list">
        {improvement.skills.map((name, index) => (
          <li key={index}>
            {name}: <strong>{roll.dice[index] ?? '—'}</strong>
          </li>
        ))}
      </ul>
    );
  }

  const test = dataOf(TestData, roll);
  if (test) {
    const outcome = rollOutcome(roll.total, test.target);
    return (
      <>
        <PercentileResult
          roll={roll}
          target={test.target}
          note={test.modifier ? `${test.base}% ${formatModifier(test.modifier)}` : undefined}
        />
        <Stamp kind={outcome}>{t(`outcome.${outcome}`)}</Stamp>
      </>
    );
  }

  return (
    <p className="dg-chat__result">
      {roll.formula}
      {roll.dice.length > 1 && `: ${roll.dice.join(' + ')}`} = <strong>{roll.total}</strong>
    </p>
  );
}

export function DeltaGreenChatRoll({ roll }: ChatRollProps) {
  return (
    <div className="dg-chat">
      <p className="dg-chat__label">{roll.label}</p>
      <RollBody roll={roll} />
    </div>
  );
}
