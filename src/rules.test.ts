import { describe, expect, test } from 'bun:test';

import {
  applyImprovement,
  checkedSkillNames,
  checkSkill,
  followStats,
  getDerivedMaximums,
  isFormula,
  isSkillRef,
  isTrainingRef,
  removeOtherSkill,
  removeSpecialty,
  lethalityDamage,
  modifiedTarget,
  rollOutcome,
  type SkillLabels,
  skillChoices,
  statChoices,
  statTarget,
} from './rules';
import { createData } from './schema';

const labels: SkillLabels = { skill: (id) => id, other: (index) => `other ${index + 1}` };

describe('Delta Green rules', () => {
  test('stat ×5 and derived maximums', () => {
    const data = createData('Agent');
    const sheet = {
      ...data,
      stats: {
        ...data.stats,
        STR: { ...data.stats.STR, score: 13 },
        CON: { ...data.stats.CON, score: 12 },
        POW: { ...data.stats.POW, score: 14 },
      },
      skills: { ...data.skills, unnatural: { value: 17, failed: false } },
    };
    expect(statTarget(13)).toBe(65);
    expect(getDerivedMaximums(sheet)).toEqual({ hp: 13, wp: 14, san: 82 });
  });

  test('01 is critical, 100 always fumbles, doubles crit on success and fumble on failure', () => {
    expect(rollOutcome(1, 0)).toBe('critical');
    expect(rollOutcome(100, 99)).toBe('fumble');
    expect(rollOutcome(55, 55)).toBe('critical');
    expect(rollOutcome(55, 54)).toBe('fumble');
    expect(rollOutcome(42, 42)).toBe('success');
    expect(rollOutcome(43, 42)).toBe('failure');
  });

  test('modifiers clamp the target to 0–99', () => {
    expect(modifiedTarget(50, 20)).toBe(70);
    expect(modifiedTarget(90, 40)).toBe(99);
    expect(modifiedTarget(10, -40)).toBe(0);
  });

  test('improvement adds one die per checked skill in order, caps at 99 and clears checks', () => {
    const data = checkSkill(checkSkill(createData('Agent'), 'accounting'), 'alertness');
    const sheet = {
      ...data,
      skills: {
        ...data.skills,
        accounting: { value: 98, failed: true },
        unnatural: { value: 5, failed: true },
      },
      otherSkills: [
        { name: 'French', value: 20, failed: false },
        { name: 'Russian', value: 10, failed: true },
      ],
    };

    expect(checkedSkillNames(sheet, labels)).toEqual(['accounting', 'alertness', 'Russian']);
    const improved = applyImprovement(sheet, [4, 2, 3]);
    expect(improved.skills.accounting?.value).toBe(99);
    expect(improved.skills.alertness?.value).toBe(22);
    expect(improved.skills.unnatural?.value).toBe(5);
    expect(improved.otherSkills[1]?.value).toBe(13);
    expect(Object.values(improved.skills).some((skill) => skill.failed)).toBe(false);
    expect(improved.otherSkills.some((skill) => skill.failed)).toBe(false);
    expect(sheet.skills.accounting.failed).toBe(true);
  });
});

describe('weapon and sanity rolls', () => {
  test('a failed lethality roll adds its two d10, 0 counting as 10', () => {
    expect(lethalityDamage(37)).toBe(10);
    expect(lethalityDamage(5)).toBe(15);
    expect(lethalityDamage(40)).toBe(14);
    expect(lethalityDamage(100)).toBe(20);
  });

  test('recognises dice formulas', () => {
    expect(isFormula('1d6')).toBe(true);
    expect(isFormula('2d4 + 1')).toBe(true);
    expect(isFormula('1d10-1d4')).toBe(true);
    expect(isFormula('lots')).toBe(false);
    expect(isFormula('')).toBe(false);
  });
});

describe('derived points', () => {
  const withStats = (data: ReturnType<typeof createData>, pow: number, con = 10) => ({
    ...data,
    stats: {
      ...data.stats,
      POW: { ...data.stats.POW, score: pow },
      CON: { ...data.stats.CON, score: con },
    },
  });

  test('points still at their starting value follow the statistics', () => {
    const agent = createData('Agent');
    const after = followStats(agent, withStats(agent, 12, 14));
    expect(after.hp.current).toBe(12);
    expect(after.wp.current).toBe(12);
    expect(after.san.current).toBe(60);
    expect(after.bp).toEqual({ max: 48, current: 48 });
  });

  test('points changed in play stay', () => {
    const agent = { ...createData('Agent'), san: { current: 41 }, hp: { current: 3 } };
    const after = followStats(agent, withStats(agent, 12));
    expect(after.san.current).toBe(41);
    expect(after.hp.current).toBe(3);
    expect(after.wp.current).toBe(12);
  });
});

describe('weapon skills', () => {
  test('offers every skill and the named other skills', () => {
    const agent = createData('Agent');
    agent.otherSkills[2] = { name: 'Russian', value: 40, failed: false };
    const choices = skillChoices(agent, labels.skill);
    expect(choices.find((choice) => choice.id === 'firearms')).toMatchObject({
      label: 'firearms',
      value: 20,
    });
    expect(choices.find((choice) => choice.id === 'other:2')).toMatchObject({
      label: 'Russian',
      value: 40,
    });
    expect(choices.some((choice) => choice.id === 'other:0')).toBe(false);
  });

  test('a failed attack ticks the referenced skill', () => {
    const agent = createData('Agent');
    const firearms = skillChoices(agent, labels.skill).find((choice) => choice.id === 'firearms');
    expect(firearms?.onFail?.(agent).skills.firearms?.failed).toBe(true);
    expect(
      skillChoices(agent, labels.skill).find((choice) => choice.id === 'unnatural')?.onFail,
    ).toBeUndefined();
  });

  test('isSkillRef accepts skill ids and other-skill rows only', () => {
    expect(isSkillRef('firearms')).toBe(true);
    expect(isSkillRef('other:3')).toBe(true);
    expect(isSkillRef('40%')).toBe(false);
    expect(isSkillRef('craft:2')).toBe(true);
    expect(isSkillRef('craft')).toBe(false);
    expect(isSkillRef('firearms:2')).toBe(false);
  });
});

describe('specialties', () => {
  const withCrafts = () => {
    const agent = createData('Agent');
    agent.skills.craft = {
      value: 0,
      failed: false,
      specialties: [
        { specialty: 'Mechanic', value: 20, failed: false },
        { specialty: 'Locksmith', value: 40, failed: false },
      ],
    };
    return agent;
  };

  test('are offered and ticked like any skill', () => {
    const agent = withCrafts();
    const locksmith = skillChoices(agent, labels.skill).find((choice) => choice.id === 'craft:1');
    expect(locksmith).toMatchObject({ label: 'craft (Locksmith)', value: 40 });
    const failed = locksmith?.onFail?.(agent);
    expect(failed?.skills.craft?.specialties?.map((entry) => entry.failed)).toEqual([false, true]);
    expect(checkedSkillNames(failed ?? agent, labels)).toEqual(['craft (Locksmith)']);
  });

  test('improve with the other checked skills, in the order they are listed', () => {
    const agent = withCrafts();
    agent.skills.accounting = { value: 10, failed: true };
    agent.skills.craft = {
      value: 0,
      failed: false,
      specialties: [
        { specialty: 'Mechanic', value: 20, failed: false },
        { specialty: 'Locksmith', value: 40, failed: true },
      ],
    };
    expect(checkedSkillNames(agent, labels)).toEqual(['accounting', 'craft (Locksmith)']);
    const improved = applyImprovement(agent, [1, 4]);
    expect(improved.skills.accounting?.value).toBe(11);
    expect(improved.skills.craft?.specialties?.map((entry) => [entry.value, entry.failed])).toEqual(
      [
        [20, false],
        [44, false],
      ],
    );
  });

  test('removing one moves weapons and training that used a later one', () => {
    const agent = withCrafts();
    agent.weapons[0] = { ...agent.weapons[0], skill: 'craft:0' };
    agent.weapons[1] = { ...agent.weapons[1], skill: 'craft:1' };
    agent.specialTraining[0] = { name: 'Lockpicking', skillOrStat: 'craft:1' };
    const removed = removeSpecialty(agent, 'craft', 0);
    expect(removed.skills.craft?.specialties?.map((entry) => entry.specialty)).toEqual([
      'Locksmith',
    ]);
    expect(removed.weapons.slice(0, 2).map((weapon) => weapon.skill)).toEqual(['', 'craft:0']);
    expect(removed.specialTraining[0]?.skillOrStat).toBe('craft:0');
  });

  test('the last one stays', () => {
    const agent = createData('Agent');
    expect(removeSpecialty(agent, 'art', 0).skills.art?.specialties).toHaveLength(1);
  });
});

describe('special training', () => {
  test('offers every stat at ×5 without ticking anything on failure', () => {
    const agent = createData('Agent');
    agent.stats.DEX.score = 13;
    const dex = statChoices(agent, (key) => key).find((choice) => choice.id === 'stat:DEX');
    expect(dex).toEqual({ id: 'stat:DEX', label: 'DEX', value: 65 });
  });

  test('isTrainingRef accepts skills and stats only', () => {
    expect(isTrainingRef('firearms')).toBe(true);
    expect(isTrainingRef('other:0')).toBe(true);
    expect(isTrainingRef('stat:POW')).toBe(true);
    expect(isTrainingRef('stat:LUCK')).toBe(false);
    expect(isTrainingRef('Firearms')).toBe(false);
  });
});

describe('other skills', () => {
  test('removing one moves weapons and training that used a later one', () => {
    const agent = createData('Agent');
    agent.otherSkills = [
      { name: 'Russian', value: 40, failed: false },
      { name: 'Lockpicking', value: 30, failed: false },
    ];
    agent.weapons[0] = { ...agent.weapons[0], skill: 'other:0' };
    agent.specialTraining[0] = { name: 'Burglary', skillOrStat: 'other:1' };
    const removed = removeOtherSkill(agent, 0);
    expect(removed.otherSkills.map((skill) => skill.name)).toEqual(['Lockpicking']);
    expect(removed.weapons[0]?.skill).toBe('');
    expect(removed.specialTraining[0]?.skillOrStat).toBe('other:0');
  });

  test('the last one stays', () => {
    const agent = createData('Agent');
    expect(removeOtherSkill(agent, 0).otherSkills).toHaveLength(1);
  });
});
