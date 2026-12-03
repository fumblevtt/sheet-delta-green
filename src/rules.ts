import type { DeltaGreenSheetData, StatKey } from './schema';
import { SKILLS, SPECIALTY_SKILL_IDS, type SkillId } from './skills';

type RollOutcome = 'critical' | 'success' | 'failure' | 'fumble';

export type TestRollData = { kind: 'test'; target: number; base: number; modifier: number };
export type LethalityRollData = { kind: 'lethality'; target: number };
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
  return { hp, wp, san: Math.max(0, 99 - (data.skills.unnatural?.value ?? 0)) };
}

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

export function checkSpecialty(
  data: DeltaGreenSheetData,
  id: SkillId,
  index: number,
): DeltaGreenSheetData {
  const skill = data.skills[id];
  if (!skill?.specialties?.[index]) return data;
  const specialties = skill.specialties.map((entry, at) =>
    at === index ? { ...entry, failed: true } : entry,
  );
  return { ...data, skills: { ...data.skills, [id]: { ...skill, specialties } } };
}

/** Weapons and special training that used a removed row lose it; those after it move up. */
function shiftRefs(data: DeltaGreenSheetData, prefix: string, index: number) {
  const shift = (ref: string) => {
    const [id, at] = ref.split(':');
    if (id !== prefix || at === undefined) return ref;
    const position = Number(at);
    if (position === index) return '';
    return position > index ? `${prefix}:${position - 1}` : ref;
  };
  return {
    weapons: data.weapons.map((weapon) => ({ ...weapon, skill: shift(weapon.skill) })),
    specialTraining: data.specialTraining.map((entry) => ({
      ...entry,
      skillOrStat: shift(entry.skillOrStat),
    })),
  };
}

export function removeSpecialty(
  data: DeltaGreenSheetData,
  id: SkillId,
  index: number,
): DeltaGreenSheetData {
  const skill = data.skills[id];
  // The last one stays: a skill like Craft always shows one.
  if (!skill?.specialties || skill.specialties.length <= 1) return data;
  return {
    ...data,
    skills: {
      ...data.skills,
      [id]: { ...skill, specialties: skill.specialties.filter((_, at) => at !== index) },
    },
    ...shiftRefs(data, id, index),
  };
}

export function removeOtherSkill(data: DeltaGreenSheetData, index: number): DeltaGreenSheetData {
  // The last one stays: the sheet always shows one.
  if (data.otherSkills.length <= 1) return data;
  return {
    ...data,
    otherSkills: data.otherSkills.filter((_, at) => at !== index),
    ...shiftRefs(data, 'other', index),
  };
}

export function checkOtherSkill(data: DeltaGreenSheetData, index: number): DeltaGreenSheetData {
  return {
    ...data,
    otherSkills: data.otherSkills.map((skill, at) =>
      at === index ? { ...skill, failed: true } : skill,
    ),
  };
}

export type SkillLabels = {
  skill: (id: string) => string;
  other: (index: number) => string;
};

export const specialtyLabel = (name: string, specialty: string) =>
  specialty.trim() ? `${name} (${specialty.trim()})` : name;

/** In the order applyImprovement rolls them. */
export function checkedSkillNames(data: DeltaGreenSheetData, labels: SkillLabels): string[] {
  return [
    ...SKILLS.flatMap((skill) => {
      const entry = data.skills[skill.id];
      if (!skill.checkable || !entry) return [];
      const name = labels.skill(skill.id);
      if (!entry.specialties) return entry.failed ? [name] : [];
      return entry.specialties.flatMap((specialty) =>
        specialty.failed ? [specialtyLabel(name, specialty.specialty)] : [],
      );
    }),
    ...data.otherSkills.flatMap((skill, index) =>
      skill.failed ? [skill.name || labels.other(index)] : [],
    ),
  ];
}

export function applyImprovement(
  data: DeltaGreenSheetData,
  dice: readonly number[],
): DeltaGreenSheetData {
  let next = 0;
  // Improvement stops at 99, but never lowers a rating set higher by hand.
  const improve = (value: number, failed: boolean) =>
    failed ? Math.max(value, Math.min(99, value + (dice[next++] ?? 0))) : value;

  const skills = { ...data.skills };
  for (const skill of SKILLS) {
    const entry = skills[skill.id];
    if (!entry) continue;
    if (entry.specialties) {
      const specialties = entry.specialties.map((specialty) => ({
        ...specialty,
        value: improve(specialty.value, specialty.failed),
        failed: false,
      }));
      skills[skill.id] = { ...entry, specialties };
      continue;
    }
    const value = skill.checkable ? improve(entry.value, entry.failed) : entry.value;
    skills[skill.id] = { ...entry, value, failed: false };
  }
  const otherSkills = data.otherSkills.map((skill) => ({
    ...skill,
    value: improve(skill.value, skill.failed),
    failed: false,
  }));
  return { ...data, skills, otherSkills };
}

export function lethalityDamage(d100: number): number {
  return (Math.floor(d100 / 10) % 10 || 10) + (d100 % 10 || 10);
}

const FORMULA = /^[+-]?(?:\d+d\d+|\d+)(?:[+-](?:\d+d\d+|\d+))*$/i;

export const isFormula = (formula: string) => FORMULA.test(formula.replace(/\s+/g, ''));

export type SkillChoice = {
  id: string;
  label: string;
  value: number;
  onFail?: (data: DeltaGreenSheetData) => DeltaGreenSheetData;
};

export const isSkillRef = (ref: string) => {
  const [id, index] = ref.split(':');
  if (index === undefined) {
    return SKILLS.some((skill) => skill.id === ref && !SPECIALTY_SKILL_IDS.includes(ref));
  }
  return /^[0-9]$/.test(index) && (id === 'other' || SPECIALTY_SKILL_IDS.includes(id ?? ''));
};

export function skillChoices(
  data: DeltaGreenSheetData,
  skillName: SkillLabels['skill'],
): SkillChoice[] {
  const skills = SKILLS.flatMap((skill): SkillChoice[] => {
    const entry = data.skills[skill.id];
    const name = skillName(skill.id);
    if (entry?.specialties) {
      return entry.specialties.map((specialty, index) => ({
        id: `${skill.id}:${index}`,
        label: specialtyLabel(name, specialty.specialty),
        value: specialty.value,
        onFail: (sheet) => checkSpecialty(sheet, skill.id, index),
      }));
    }
    return [
      {
        id: skill.id,
        label: name,
        value: entry?.value ?? skill.base,
        ...(skill.checkable ? { onFail: (sheet) => checkSkill(sheet, skill.id) } : {}),
      },
    ];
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
