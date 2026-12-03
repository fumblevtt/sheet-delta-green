import { Type, type Static, type TSchema } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';

import { isSkillRef, isTrainingRef, startingPoints } from './rules';
import {
  isSpecialtySkill,
  MAX_SPECIALTIES,
  MAX_OTHER_SKILLS,
  SKILLS,
  SPECIALTY_SKILL_IDS,
} from './skills';

const text = () => Type.String({ default: '' });
// Above 99 too: an NPC may be far better than any agent.
const rating = (fallback = 0) => Type.Integer({ minimum: 0, maximum: 999, default: fallback });
const points = () => Type.Integer({ minimum: 0, maximum: 999, default: 0 });
/** Fixed-length rows, as printed on the sheet. */
const rows = <T extends TSchema>(item: T, count: number) =>
  Type.Array(item, {
    minItems: count,
    maxItems: count,
    default: Array.from({ length: count }, () => Value.Create(item)),
  });

const StatSchema = Type.Object({ score: rating(10), features: text() });
const SpecialtySchema = Type.Object({
  specialty: text(),
  value: rating(),
  failed: Type.Boolean({ default: false }),
});
const SkillSchema = Type.Object({
  value: rating(),
  failed: Type.Boolean({ default: false }),
  /** Skills like Craft only, which have no rating of their own. */
  specialties: Type.Optional(Type.Array(SpecialtySchema, { maxItems: MAX_SPECIALTIES })),
});
const OtherSkillSchema = Type.Object({
  name: text(),
  value: rating(),
  failed: Type.Boolean({ default: false }),
});
const PointsSchema = Type.Object({ current: points() });

export const DeltaGreenSchema = Type.Object({
  personal: Type.Object({
    name: text(),
    profession: text(),
    employer: text(),
    nationality: text(),
    sex: Type.Union([Type.Literal(''), Type.Literal('F'), Type.Literal('M'), Type.Literal('X')], {
      default: '',
    }),
    sexOther: text(),
    ageAndDob: text(),
    education: text(),
  }),
  stats: Type.Object({
    STR: StatSchema,
    CON: StatSchema,
    DEX: StatSchema,
    INT: StatSchema,
    POW: StatSchema,
    CHA: StatSchema,
  }),
  hp: PointsSchema,
  wp: PointsSchema,
  san: PointsSchema,
  bp: Type.Object({ max: points(), current: points() }),
  physicalDescription: text(),
  bonds: rows(Type.Object({ name: text(), score: points() }), 6),
  motivations: text(),
  violence: rows(Type.Boolean({ default: false }), 3),
  helplessness: rows(Type.Boolean({ default: false }), 3),
  skills: Type.Record(Type.String(), SkillSchema),
  otherSkills: Type.Array(OtherSkillSchema, { maxItems: MAX_OTHER_SKILLS, default: [] }),
  wounds: text(),
  firstAidAttempted: Type.Boolean({ default: false }),
  gear: text(),
  weapons: rows(
    Type.Object({
      name: text(),
      skill: text(),
      range: text(),
      damage: text(),
      armorPiercing: text(),
      lethality: text(),
      killRadius: text(),
      ammo: text(),
    }),
    7,
  ),
  notes: text(),
  homeAndFamily: text(),
  specialTraining: rows(
    Type.Object({
      name: text(),
      skillOrStat: text(),
    }),
    6,
  ),
  authorizingOfficer: text(),
  signature: text(),
});

export type DeltaGreenSheetData = Static<typeof DeltaGreenSchema>;
export type StatKey = keyof DeltaGreenSheetData['stats'];
export type SkillEntry = Static<typeof SkillSchema>;
export type SpecialtyEntry = Static<typeof SpecialtySchema>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function castSkills(raw: unknown): Record<string, SkillEntry> {
  const source = isRecord(raw) ? raw : {};
  return Object.fromEntries(
    SKILLS.map((skill) => {
      const stored = source[skill.id];
      const entry = Value.Cast(SkillSchema, isRecord(stored) ? stored : {});
      const value = Value.Check(SkillSchema.properties.value, isRecord(stored) && stored.value)
        ? entry.value
        : skill.base;
      if (!isSpecialtySkill(skill)) {
        const { specialties: _specialties, ...rest } = { ...entry, value };
        return [skill.id, rest];
      }
      // Sheets from before specialties had a list hold one beside the skill.
      const listed =
        isRecord(stored) && Array.isArray(stored.specialties)
          ? (entry.specialties ?? [])
          : [
              {
                specialty:
                  isRecord(stored) && typeof stored.specialty === 'string' ? stored.specialty : '',
                value,
                failed: entry.failed,
              },
            ];
      // Always one at least, empty to start with, as printed.
      const specialties = listed.length
        ? listed
        : [{ specialty: '', value: skill.base, failed: false }];
      return [skill.id, { value: skill.base, failed: false, specialties }];
    }),
  );
}

export function parse(raw: unknown): DeltaGreenSheetData {
  const source = isRecord(raw) ? raw : {};
  const data = Value.Cast(DeltaGreenSchema, source);
  const skills = castSkills(source.skills);
  // A reference to a skill like Craft itself, from before it had a list, means the specialty
  // that was beside it: now the first.
  const toSpecialty = (ref: string) => (SPECIALTY_SKILL_IDS.includes(ref) ? `${ref}:0` : ref);
  // Sheets from before had six fixed rows for other skills (and no specialty lists): blank rows
  // go, and what used a row after them follows it. A blank row added since stays.
  const storedSkills = isRecord(source.skills) ? source.skills : {};
  const older = !SPECIALTY_SKILL_IDS.every((id) => {
    const stored = storedSkills[id];
    return isRecord(stored) && Array.isArray(stored.specialties);
  });
  const kept = data.otherSkills.flatMap((skill, index) =>
    !older || skill.name.trim() || skill.value > 0 || skill.failed ? [index] : [],
  );
  const toOther = (ref: string) => {
    const [kind, at] = ref.split(':');
    if (kind !== 'other' || at === undefined) return ref;
    const index = kept.indexOf(Number(at));
    return index < 0 ? '' : `other:${index}`;
  };
  const resolve = (ref: string) => toOther(toSpecialty(ref));
  return {
    ...data,
    skills,
    // Always one at least, empty to start with.
    otherSkills: kept.length
      ? kept.flatMap((index) => data.otherSkills[index] ?? [])
      : [{ name: '', value: 0, failed: false }],
    // Only a known skill; anything else, like free text, is cleared.
    weapons: data.weapons.map((weapon) => {
      const skill = resolve(weapon.skill);
      return { ...weapon, skill: isSkillRef(skill) ? skill : '' };
    }),
    // Only a known skill or stat; anything else, like free text, is cleared.
    specialTraining: data.specialTraining.map((entry) => {
      const skillOrStat = resolve(entry.skillOrStat);
      return { ...entry, skillOrStat: isTrainingRef(skillOrStat) ? skillOrStat : '' };
    }),
  };
}

export function createData(name: string): DeltaGreenSheetData {
  const data = parse({});
  const points = startingPoints(data.stats);
  return {
    ...data,
    personal: { ...data.personal, name },
    hp: { current: points.hp },
    wp: { current: points.wp },
    san: { current: points.san },
    bp: { max: points.bp, current: points.bp },
  };
}

export function getName(data: DeltaGreenSheetData): string {
  return data.personal.name;
}
