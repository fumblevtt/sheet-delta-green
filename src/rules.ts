import type { DeltaGreenSheetData, StatKey } from './schema';
import { SKILLS, type SkillId } from './skills';

type RollOutcome = 'critical' | 'success' | 'failure' | 'fumble';

/** What rolls carry in `Roll.data`, so the chat can show their outcome. */
export type TestRollData = { kind: 'test'; target: number; base: number; modifier: number };
export type LethalityRollData = { kind: 'lethality'; target: number };
/** The improved skills' names, one per die in the same order. */
export type ImprovementRollData = { kind: 'improvement'; skills: string[] };

export const MODIFIERS = [-40, -20, 20, 40] as const;

export const STATS = [
  'STR',
  'CON',
  'DEX',
  'INT',
  'POW',
  'CHA',
] as const satisfies readonly StatKey[];

export const statTarget = (score: number) => score * 5;

/** Percentile targets never go above 99, so 100 always fails. */
export const modifiedTarget = (base: number, modifier: number) =>
  Math.min(99, Math.max(0, base + modifier));

export function startingPoints(stats: DeltaGreenSheetData['stats']) {
  const pow = stats.POW.score;
  const san = pow * 5;
  return {
    hp: Math.ceil((stats.STR.score + stats.CON.score) / 2),
    wp: pow,
    san,
    bp: san - pow,
  };
}

/**
 * After a statistic changed: points still at their starting value follow the new one; points the
 * game has changed (damage, SAN loss) stay.
 */
export function followStats(
  before: DeltaGreenSheetData,
  after: DeltaGreenSheetData,
): DeltaGreenSheetData {
  const from = startingPoints(before.stats);
  const to = startingPoints(after.stats);
  const follow = (value: number, key: keyof typeof from) => (value === from[key] ? to[key] : value);
  return {
    ...after,
    hp: { current: follow(after.hp.current, 'hp') },
    wp: { current: follow(after.wp.current, 'wp') },
    san: { current: follow(after.san.current, 'san') },
    bp: { max: follow(after.bp.max, 'bp'), current: follow(after.bp.current, 'bp') },
  };
}

export function getDerivedMaximums(data: DeltaGreenSheetData) {
  const { hp, wp } = startingPoints(data.stats);
  return { hp, wp, san: 99 - (data.skills.unnatural?.value ?? 0) };
}

/** 01 and doubles are criticals when they succeed and fumbles when they fail; 100 always fumbles. */
export function rollOutcome(d100: number, target: number): RollOutcome {
  if (d100 === 1) return 'critical';
  if (d100 === 100) return 'fumble';
  const doubles = d100 % 11 === 0;
  if (d100 <= target) return doubles ? 'critical' : 'success';
  return doubles ? 'fumble' : 'failure';
}

export const isFailure = (outcome: RollOutcome) => outcome === 'failure' || outcome === 'fumble';

export function checkSkill(data: DeltaGreenSheetData, id: SkillId): DeltaGreenSheetData {
  const skill = data.skills[id];
  return skill ? { ...data, skills: { ...data.skills, [id]: { ...skill, failed: true } } } : data;
}

export function checkOtherSkill(data: DeltaGreenSheetData, index: number): DeltaGreenSheetData {
  return {
    ...data,
    otherSkills: data.otherSkills.map((skill, at) =>
      at === index ? { ...skill, failed: true } : skill,
    ),
  };
}

/** Display names the sheet's language gives skills; rules stay free of translations. */
export type SkillLabels = {
  skill: (id: string) => string;
  /** The name of an unnamed other-skill row (0-based). */
  other: (index: number) => string;
};

/** Names of the checked skills, in the order `applyImprovement` uses their dice. */
export function checkedSkillNames(data: DeltaGreenSheetData, labels: SkillLabels): string[] {
  return [
    ...SKILLS.filter((skill) => skill.checkable && data.skills[skill.id]?.failed).map((skill) =>
      labels.skill(skill.id),
    ),
    ...data.otherSkills.flatMap((skill, index) =>
      skill.failed ? [skill.name || labels.other(index)] : [],
    ),
  ];
}

/** Adds one die to each checked skill, in `checkedSkillNames` order, and erases all checks. */
export function applyImprovement(
  data: DeltaGreenSheetData,
  dice: readonly number[],
): DeltaGreenSheetData {
  let next = 0;
  const improve = (value: number, failed: boolean) =>
    Math.min(99, value + (failed ? (dice[next++] ?? 0) : 0));

  const skills = { ...data.skills };
  for (const skill of SKILLS) {
    const entry = skills[skill.id];
    if (!entry) continue;
    skills[skill.id] = {
      ...entry,
      value: skill.checkable ? improve(entry.value, entry.failed) : entry.value,
      failed: false,
    };
  }
  const otherSkills = data.otherSkills.map((skill) => ({
    ...skill,
    value: improve(skill.value, skill.failed),
    failed: false,
  }));
  return { ...data, skills, otherSkills };
}

/** A failed Lethality roll still hurts: the two d10 added, a 0 counting as 10 (37 → 10, 00 → 20). */
export function lethalityDamage(d100: number): number {
  return (Math.floor(d100 / 10) % 10 || 10) + (d100 % 10 || 10);
}

const FORMULA = /^[+-]?(?:\d+d\d+|\d+)(?:[+-](?:\d+d\d+|\d+))*$/i;

/** A dice formula like '1d6', '2d4 + 1' or '3'. */
export const isFormula = (formula: string) => FORMULA.test(formula.replace(/\s+/g, ''));

/** A skill a weapon or special training uses: a sheet skill's id, or 'other:<row>'. */
export type SkillChoice = {
  id: string;
  label: string;
  value: number;
  onFail?: (data: DeltaGreenSheetData) => DeltaGreenSheetData;
};

export const isSkillRef = (ref: string) =>
  SKILLS.some((skill) => skill.id === ref) || /^other:[0-9]$/.test(ref);

export function skillChoices(
  data: DeltaGreenSheetData,
  skillName: SkillLabels['skill'],
): SkillChoice[] {
  const skills = SKILLS.map((skill): SkillChoice => {
    const entry = data.skills[skill.id];
    const name = skillName(skill.id);
    return {
      id: skill.id,
      label: entry?.specialty ? `${name} (${entry.specialty})` : name,
      value: entry?.value ?? skill.base,
      ...(skill.checkable ? { onFail: (sheet) => checkSkill(sheet, skill.id) } : {}),
    };
  });
  const others = data.otherSkills.flatMap((skill, index): SkillChoice[] =>
    skill.name.trim()
      ? [
          {
            id: `other:${index}`,
            label: skill.name.trim(),
            value: skill.value,
            onFail: (sheet) => checkOtherSkill(sheet, index),
          },
        ]
      : [],
  );
  return [...skills, ...others];
}

/** A stat a special training can use instead of a skill: 'stat:<key>', tested at ×5. */
export function statChoices(
  data: DeltaGreenSheetData,
  statName: (key: StatKey) => string,
): SkillChoice[] {
  return STATS.map((key) => ({
    id: `stat:${key}`,
    label: statName(key),
    value: statTarget(data.stats[key].score),
  }));
}

export const isTrainingRef = (ref: string) =>
  isSkillRef(ref) || STATS.some((key) => ref === `stat:${key}`);
