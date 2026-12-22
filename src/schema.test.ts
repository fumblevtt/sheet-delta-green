import { describe, expect, test } from 'bun:test';
import * as Value from '@sinclair/typebox/value';

import { createData, DeltaGreenSchema, getName, parse } from './schema';
import { isSpecialtySkill, skillColumns, SKILLS } from './skills';
import de from '../lang/de.json';
import en from '../lang/en.json';

describe('Delta Green schema', () => {
  test('a new agent has the name, base skills and starting derived attributes', () => {
    const data = createData('Smith, John A.');

    expect(Value.Check(DeltaGreenSchema, data)).toBe(true);
    expect(getName(data)).toBe('Smith, John A.');
    for (const skill of SKILLS) {
      if (!isSpecialtySkill(skill)) expect(data.skills[skill.id]?.value).toBe(skill.base);
    }
    expect(data.skills.medicine?.value).toBe(0);
    expect(data.skills.ride?.value).toBe(10);
    // One empty specialty under each skill like Art, as printed.
    expect(data.skills.art?.specialties).toEqual([{ specialty: '', value: 0, failed: false }]);
    expect(data.skills.accounting).not.toHaveProperty('specialties');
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
  ])('the %s skills are sorted by name, in columns of equal height', (code, lang) => {
    const name = (id: string) => (lang as Record<string, string>)[`skills.${id}`] ?? id;
    // As printed: one specialty line under each skill like Art, and six other skills.
    const { columns, rows } = skillColumns(name, () => 1, 6);
    const names = columns
      .flat()
      .flatMap((cell) => (cell.kind === 'skill' ? [name(cell.skill.id)] : []));
    expect(names).toEqual(
      names.toSorted((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })),
    );
    expect(names).toHaveLength(SKILLS.length);
    // English matches the printed sheet; other orders can put more specialties in one column.
    if (code === 'en') expect(rows).toBe(18);
    for (const column of columns) {
      expect(column).toHaveLength(rows);
    }
  });

  test('specialties sit below their skill and add rows when needed', () => {
    const name = (id: string) => (en as Record<string, string>)[`skills.${id}`] ?? id;
    const { columns, rows } = skillColumns(name, (id) => (id === 'craft' ? 4 : 1), 6);
    const cells = columns.flat();
    const craft = cells.findIndex((cell) => cell.kind === 'skill' && cell.skill.id === 'craft');
    expect(cells.slice(craft + 1, craft + 5).map((cell) => cell.kind)).toEqual([
      'specialty',
      'specialty',
      'specialty',
      'specialty',
    ]);
    expect(rows).toBeGreaterThan(18);
    for (const column of columns) {
      expect(column).toHaveLength(rows);
    }
  });

  test.each([
    ['en', en],
    ['de', de],
  ])('the %s columns hold 16, 16 and 10 skills as printed, whatever is added', (code, lang) => {
    const name = (id: string) => (lang as Record<string, string>)[`skills.${id}`] ?? id;
    for (const [specialties, others] of [
      [0, 0],
      [3, 10],
    ] as const) {
      const { columns } = skillColumns(name, (id) => (id === 'art' ? specialties : 0), others);
      const skills = columns.map((column) =>
        column.flatMap((cell) => (cell.kind === 'skill' ? [cell.skill.id] : [])),
      );
      expect(skills.map((column) => column.length)).toEqual([16, 16, 10]);
      if (code === 'en') {
        expect(skills.map((column) => column.at(-1))).toEqual([
          'firearms',
          'psychotherapy',
          'unnatural',
        ]);
      }
    }
  });

  test('a new sheet has one empty other skill, and keeps up to ten', () => {
    expect(createData('Agent').otherSkills).toEqual([{ name: '', value: 0, failed: false }]);
    const many = parse({
      otherSkills: Array.from({ length: 12 }, (_, index) => ({ name: `Skill ${index}`, value: 5 })),
    });
    expect(Value.Check(DeltaGreenSchema, many)).toBe(true);
    expect(many.otherSkills).toHaveLength(10);
    // Never none: an empty one stands in.
    expect(parse({ otherSkills: [] }).otherSkills).toEqual([{ name: '', value: 0, failed: false }]);
  });

  test('a blank other skill just added stays', () => {
    const agent = createData('Agent');
    const added = { ...agent, otherSkills: [{ name: '', value: 0, failed: false }] };
    expect(parse(added).otherSkills).toHaveLength(1);
  });

  test('an older sheet drops its blank other-skill rows, and what used a later row follows it', () => {
    const blank = { name: '', value: 0, failed: false };
    const agent = createData('Agent');
    const data = parse({
      ...agent,
      skills: { craft: { value: 0, failed: false, specialty: '' } },
      otherSkills: [
        blank,
        { name: 'Russian', value: 40, failed: false },
        blank,
        blank,
        blank,
        blank,
      ],
      weapons: agent.weapons.map((weapon, index) =>
        index === 0
          ? { ...weapon, skill: 'other:1' }
          : index === 1
            ? { ...weapon, skill: 'other:0' }
            : weapon,
      ),
    });
    expect(data.otherSkills).toEqual([{ name: 'Russian', value: 40, failed: false }]);
    expect(data.weapons.slice(0, 2).map((weapon) => weapon.skill)).toEqual(['other:0', '']);
  });

  test('specialties survive parsing; other skills drop them', () => {
    const data = parse({
      skills: {
        craft: { specialties: [{ specialty: 'Mechanic', value: 20 }] },
        science: { specialties: [] },
        accounting: { specialties: [{ specialty: 'Tax', value: 50 }] },
      },
    });
    expect(Value.Check(DeltaGreenSchema, data)).toBe(true);
    expect(data.skills.craft?.specialties).toEqual([
      { specialty: 'Mechanic', value: 20, failed: false },
    ]);
    // Never none: an empty one stands in.
    expect(data.skills.science?.specialties).toEqual([{ specialty: '', value: 0, failed: false }]);
    expect(data.skills.accounting).not.toHaveProperty('specialties');
  });

  test('an older sheet keeps its specialty, and what used the skill uses it', () => {
    const agent = createData('Agent');
    const old = {
      ...agent,
      skills: { craft: { value: 30, failed: true, specialty: 'Electrician' } },
      weapons: agent.weapons.map((weapon, index) =>
        index ? weapon : { ...weapon, skill: 'craft' },
      ),
      specialTraining: agent.specialTraining.map((entry, index) =>
        index ? entry : { name: 'Wiring', skillOrStat: 'craft' },
      ),
    };
    const data = parse(old);
    expect(data.skills.craft).toEqual({
      value: 0,
      failed: false,
      specialties: [{ specialty: 'Electrician', value: 30, failed: true }],
    });
    expect(data.weapons[0]?.skill).toBe('craft:0');
    expect(data.specialTraining[0]?.skillOrStat).toBe('craft:0');
  });

  test('an older sheet keeps an empty specialty, and what used the skill uses it', () => {
    const agent = createData('Agent');
    const data = parse({
      ...agent,
      skills: { art: { value: 0, failed: false, specialty: '' } },
      weapons: agent.weapons.map((weapon, index) => (index ? weapon : { ...weapon, skill: 'art' })),
    });
    expect(data.skills.art?.specialties).toEqual([{ specialty: '', value: 0, failed: false }]);
    expect(data.weapons[0]?.skill).toBe('art:0');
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
