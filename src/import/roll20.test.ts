import { describe, expect, test } from 'bun:test';

import { importRoll20 } from './roll20';

let id = 0;
const attribute = (name: string, current: unknown, max: unknown = '') => ({
  name,
  current,
  max,
  id: `-attr${id++}`,
});
const row = (letter: string) => `-ONPoWjkZDQ0UvA7Nzw${letter}`;

const exported = {
  schema_version: 1,
  name: 'Isaac Whalen',
  attribs: [
    attribute('sanity_points', 63, 94),
    attribute('breaking_point', 44, 45),
    attribute('unnatural', 5),
    attribute('profession', 'US Marshal'),
    attribute('nationality and residence', 'USA'),
    attribute('sex', 'Male'),
    attribute('strength_score', 10),
    attribute('power_score', 15),
    attribute('hit_points', 8, '11'),
    attribute('willpower_points', 15, 15),
    attribute('firearms', 79),
    attribute('firearms_fail', 'on'),
    attribute('drive', 50),
    attribute('drive_fail', 20),
    attribute('persuade_fail', 'off'),
    attribute('art_1', '40'),
    attribute('art_1_name', 'Painting'),
    attribute('art_2', '25'),
    attribute('art_2_name', 'Singing'),
    attribute(`repeating_skills_${row('a')}_name`, 'Russian'),
    attribute(`repeating_skills_${row('a')}_rank`, 51),
    attribute(`repeating_bonds_${row('b')}_name`, 'Ray Salazar'),
    attribute(`repeating_bonds_${row('b')}_score`, 10),
    attribute(`repeating_bonds_${row('c')}_name`, 'Dr. Helen Briggs'),
    attribute(`repeating_bonds_${row('c')}_score`, 12),
    attribute('_reporder_repeating_bonds', `${row('c')},${row('b')}`),
    attribute(`repeating_weapons_${row('d')}_name`, 'AR15'),
    attribute(`repeating_weapons_${row('d')}_skill_percent`, '@{firearms}'),
    attribute(`repeating_weapons_${row('d')}_base_range`, '100'),
    attribute(`repeating_weapons_${row('d')}_damage`, '1D12'),
    attribute(`repeating_weapons_${row('d')}_armor_piercing`, 3),
    attribute(`repeating_weapons_${row('d')}_lethality_percent`, 10),
    attribute(`repeating_weapons_${row('d')}_kill_radius`, '0'),
    attribute(`repeating_weapons_${row('d')}_ammo_total`, 30),
    attribute(`repeating_weapons_${row('d')}_hasammo`, 'active'),
    attribute(`repeating_special_${row('e')}_name`, 'Schlösser knacken'),
    attribute(`repeating_special_${row('e')}_skill_or_stat_used`, '@{dexterity}'),
    attribute('violence', '1'),
    attribute('violence_adapted', 0),
    attribute('helplessness', '0'),
    attribute('helplessness_adapted', 1),
    attribute('armor_and_gear', 'Raising Illicit Cash: 8x'),
    attribute('personal_details_and_notes', 'Notes'),
    attribute('agent_signature', 'Sable-9'),
  ],
};

describe('importRoll20', () => {
  test('ignores files that are not a Roll20 Delta Green export', () => {
    expect(importRoll20({ module: 'delta-green', data: {} })).toBeNull();
    expect(importRoll20({ attribs: [attribute('hp', 3)] })).toBeNull();
    expect(importRoll20(null)).toBeNull();
  });

  test('reads the agent', () => {
    const data = importRoll20(exported);
    if (!data) throw new Error('not imported');
    expect(data.personal).toMatchObject({
      name: 'Isaac Whalen',
      profession: 'US Marshal',
      nationality: 'USA',
      sex: 'M',
    });
    expect(data.stats.STR.score).toBe(10);
    expect(data.stats.POW.score).toBe(15);
    expect(data.stats.CON.score).toBe(10);
    expect(data.hp.current).toBe(8);
    expect(data.wp.current).toBe(15);
    expect(data.san.current).toBe(63);
    expect(data.bp).toEqual({ max: 45, current: 44 });

    expect(data.skills.firearms).toEqual({ value: 79, failed: true });
    expect(data.skills.drive).toEqual({ value: 50, failed: false });
    // Missing on the export: the skill's base.
    expect(data.skills.dodge?.value).toBe(30);
    expect(data.skills.unnatural?.value).toBe(5);
    expect(data.skills.art).toEqual({
      value: 0,
      failed: false,
      specialties: [
        { specialty: 'Painting', value: 40, failed: false },
        { specialty: 'Singing', value: 25, failed: false },
      ],
    });
    expect(data.otherSkills).toEqual([{ name: 'Russian', value: 51, failed: false }]);

    expect(data.bonds.slice(0, 3)).toEqual([
      { name: 'Dr. Helen Briggs', score: 12 },
      { name: 'Ray Salazar', score: 10 },
      { name: '', score: 0 },
    ]);
    expect(data.weapons[0]).toEqual({
      name: 'AR15',
      skill: 'firearms',
      range: '100',
      damage: '1D12',
      armorPiercing: '3',
      lethality: '10%',
      killRadius: '',
      ammo: '30',
    });
    expect(data.specialTraining[0]).toEqual({ name: 'Schlösser knacken', skillOrStat: 'stat:DEX' });
    expect(data.violence).toEqual([true, false, false]);
    expect(data.helplessness).toEqual([true, true, true]);
    expect(data.gear).toBe('Raising Illicit Cash: 8x');
    expect(data.notes).toBe('Notes');
    expect(data.signature).toBe('Sable-9');
  });
});
