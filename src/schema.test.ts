import { describe, expect, test } from 'bun:test';
import { Value } from '@sinclair/typebox/value';

import { createData, DeltaGreenSchema, getName, parse } from './schema';
import { SKILL_COLUMNS, cellRows, skillColumns, SKILLS } from './skills';
import de from '../lang/de.json';
import en from '../lang/en.json';

describe('Delta Green schema', () => {
  test('a new agent has the name, base skills and starting derived attributes', () => {
    const data = createData('Smith, John A.');

    expect(Value.Check(DeltaGreenSchema, data)).toBe(true);
    expect(getName(data)).toBe('Smith, John A.');
    for (const skill of SKILLS) expect(data.skills[skill.id]?.value).toBe(skill.base);
    expect(data.skills.medicine?.value).toBe(0);
    expect(data.skills.ride?.value).toBe(10);
    expect(data.skills.art?.specialty).toBe('');
    expect(data.skills.accounting).not.toHaveProperty('specialty');
    expect({ hp: data.hp, wp: data.wp, san: data.san, bp: data.bp }).toEqual({
      hp: { current: 10 },
      wp: { current: 10 },
      san: { current: 50 },
      bp: { max: 40, current: 40 },
    });
  });

  test('parse turns partial, invalid and garbage data into valid sheets', () => {
    const partial = parse({
      personal: { name: 'Agent' },
      skills: { accounting: { failed: true }, firearms: { value: 'lots' } },
      violence: [true],
    });
    expect(Value.Check(DeltaGreenSchema, partial)).toBe(true);
    expect(partial.personal.name).toBe('Agent');
    expect(partial.skills.accounting).toEqual({ value: 10, failed: true });
    expect(partial.skills.firearms?.value).toBe(20);
    expect(partial.violence).toHaveLength(3);

    for (const garbage of [{}, null, 'agent', [1, 2], 42]) {
      expect(Value.Check(DeltaGreenSchema, parse(garbage))).toBe(true);
    }
  });

  test.each([
    ['en', en],
    ['de', de],
  ])('the %s skills are sorted by name and fill the printed rows', (_, lang) => {
    const name = (id: string) => (lang as Record<string, string>)[`skills.${id}`] ?? id;
    const columns = skillColumns(name);
    expect(columns).not.toBe(SKILL_COLUMNS);
    const names = columns
      .flat()
      .flatMap((cell) => (cell.kind === 'skill' ? [name(cell.skill.id)] : []));
    expect(names).toEqual(
      names.toSorted((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })),
    );
    expect(names).toHaveLength(SKILLS.length);
  });

  test('the skill columns fill the 18 rows of the printed sheet', () => {
    for (const column of SKILL_COLUMNS) {
      expect(column.reduce((rows, cell) => rows + cellRows(cell), 0)).toBe(18);
    }
  });
});

test('weapons that held a free-text skill % lose it', () => {
  const agent = createData('Agent');
  const old = {
    ...agent,
    weapons: agent.weapons.map((weapon, index) => ({
      ...weapon,
      skill: index === 0 ? '40%' : index === 1 ? 'firearms' : '',
    })),
  };
  const weapons = parse(old).weapons;
  expect(weapons[0]?.skill).toBe('');
  expect(weapons[1]?.skill).toBe('firearms');
});

test('special training that held a free-text skill or stat loses it', () => {
  const agent = createData('Agent');
  const old = {
    ...agent,
    specialTraining: agent.specialTraining.map((entry, index) => ({
      ...entry,
      skillOrStat: ['DEX', 'stat:DEX', 'firearms'][index] ?? '',
    })),
  };
  const training = parse(old).specialTraining;
  expect(training[0]?.skillOrStat).toBe('');
  expect(training[1]?.skillOrStat).toBe('stat:DEX');
  expect(training[2]?.skillOrStat).toBe('firearms');
});
