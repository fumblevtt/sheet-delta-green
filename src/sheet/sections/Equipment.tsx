import { useLocalize } from '@fumblevtt/sdk';
import type { ReactNode } from 'react';

import { isFormula, skillChoices } from '../../rules';
import {
  Field,
  RollButton,
  SideLabel,
  TestButton,
  TextArea,
  TextInput,
  type SectionProps,
  type WeaponRolls,
} from '../fields';
import { useSkillLabels } from '../useSkillLabels';

type Weapon = SectionProps['data']['weapons'][number];

const COLUMNS = [
  'name',
  'skill',
  'range',
  'damage',
  'armorPiercing',
  'lethality',
  'killRadius',
  'ammo',
] as const satisfies readonly (keyof Weapon)[];

const percent = (value: string) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.min(parsed, 100) : null;
};

export function Equipment({
  data,
  onChange,
  readOnly,
  rolls,
}: SectionProps & { rolls: WeaponRolls }) {
  const t = useLocalize();
  const choices = skillChoices(data, useSkillLabels().skill);
  const setWeapon = (index: number, key: keyof Weapon, value: string) =>
    onChange((sheet) => ({
      ...sheet,
      weapons: sheet.weapons.map((weapon, at) =>
        at === index ? { ...weapon, [key]: value } : weapon,
      ),
    }));

  return (
    <section className="dg-block">
      <SideLabel>{t('section.equipment')}</SideLabel>
      <div className="dg-stack">
        <Field
          className="dg-tall"
          caption={t('equipment.gear')}
        >
          <TextArea
            value={data.gear}
            onChange={(gear) => onChange((sheet) => ({ ...sheet, gear }))}
            disabled={readOnly}
          />
        </Field>
        <p className="dg-note">{t('equipment.armorNote')}</p>
        <table className="dg-table dg-weapons">
          <thead>
            <tr>
              {COLUMNS.map((key) => (
                <th
                  key={key}
                  scope="col"
                  title={t(`equipment.column.${key}`)}
                >
                  {t(`equipment.columnShort.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.weapons.map((weapon, index) => {
              const letter = String.fromCharCode(97 + index);
              const name = weapon.name.trim() || t('equipment.defaultName', { letter });
              const skill = choices.find((choice) => choice.id === weapon.skill);
              const lethality = percent(weapon.lethality);
              const roll: Partial<Record<keyof Weapon, ReactNode>> = {
                damage: isFormula(weapon.damage) && (
                  <RollButton
                    label={t('equipment.rollDamage', { name, formula: weapon.damage })}
                    disabled={readOnly}
                    onClick={() => rolls.damage(t('roll.damage', { name }), weapon.damage)}
                  />
                ),
                lethality: lethality !== null && (
                  <RollButton
                    label={t('equipment.rollLethality', { name, percent: lethality })}
                    disabled={readOnly}
                    onClick={() => rolls.lethality(t('roll.lethality', { name }), lethality)}
                  />
                ),
              };
              return (
                <tr key={index}>
                  {COLUMNS.map((key) => (
                    <td key={key}>
                      <span className="dg-weapon-cell">
                        {key === 'name' && <span className="dg-weapon-letter">({letter})</span>}
                        {key === 'skill' ? (
                          <>
                            <select
                              value={skill ? skill.id : ''}
                              title={skill?.label}
                              disabled={readOnly}
                              aria-label={t('equipment.skillLabel', { letter })}
                              onChange={(event) =>
                                setWeapon(index, 'skill', event.currentTarget.value)
                              }
                            >
                              <option value="">—</option>
                              {choices.map((choice) => (
                                <option
                                  key={choice.id}
                                  value={choice.id}
                                >
                                  {choice.label}
                                </option>
                              ))}
                            </select>
                            {skill && (
                              <TestButton
                                test={{
                                  label: `${name} (${skill.label})`,
                                  base: skill.value,
                                  ...(skill.onFail ? { onFail: skill.onFail } : {}),
                                }}
                                start={rolls.test}
                                disabled={readOnly}
                              >
                                {skill.value}%
                              </TestButton>
                            )}
                          </>
                        ) : (
                          <TextInput
                            value={weapon[key]}
                            onChange={(value) => setWeapon(index, key, value)}
                            disabled={readOnly}
                            label={t('equipment.fieldLabel', {
                              letter,
                              field: t(`equipment.field.${key}`),
                            })}
                          />
                        )}
                        {roll[key]}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
