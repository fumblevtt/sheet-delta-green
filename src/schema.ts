import { Type, type Static, type TSchema } from '@sinclair/typebox';
import { Value } from '@sinclair/typebox/value';

import { isSkillRef, isTrainingRef, startingPoints } from './rules';
import { OTHER_SKILL_COUNT, SKILLS } from './skills';

const text = () => Type.String({ default: '' });
const rating = (fallback = 0) => Type.Integer({ minimum: 0, maximum: 99, default: fallback });
const points = () => Type.Integer({ minimum: 0, maximum: 999, default: 0 });
/** Fixed-length rows, as printed on the sheet. */
const rows = <T extends TSchema>(item: T, count: number) =>
  Type.Array(item, {
    minItems: count,
    maxItems: count,
    default: Array.from({ length: count }, () => Value.Create(item)),
  });

const StatSchema = Type.Object({ score: rating(10), features: text() });
const SkillSchema = Type.Object({
  value: rating(),
  failed: Type.Boolean({ default: false }),
  specialty: Type.Optional(Type.String()),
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
    /** Written next to the third box. */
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
  otherSkills: rows(OtherSkillSchema, OTHER_SKILL_COUNT),
  wounds: text(),
  firstAidAttempted: Type.Boolean({ default: false }),
  gear: text(),
  weapons: rows(
    Type.Object({
      name: text(),
      /** The skill it attacks with, see `skillChoices`. */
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
      /** The skill or stat it uses, see `skillChoices` and `statChoices`. */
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Every skill of the sheet, with its base value where the stored one is missing or invalid. */
function castSkills(raw: unknown): Record<string, SkillEntry> {
  const source = isRecord(raw) ? raw : {};
  return Object.fromEntries(
    SKILLS.map((skill) => {
      const stored = source[skill.id];
      const entry = Value.Cast(SkillSchema, isRecord(stored) ? stored : {});
      const value = Value.Check(SkillSchema.properties.value, isRecord(stored) && stored.value)
        ? entry.value
        : skill.base;
      const { specialty, ...rest } = { ...entry, value };
      return [skill.id, 'specialty' in skill ? { ...rest, specialty: specialty ?? '' } : rest];
    }),
  );
}

export function parse(raw: unknown): DeltaGreenSheetData {
  const source = isRecord(raw) ? raw : {};
  const data = Value.Cast(DeltaGreenSchema, source);
  return {
    ...data,
    skills: castSkills(source.skills),
    // Weapons used to hold a free-text skill %.
    weapons: data.weapons.map((weapon) =>
      isSkillRef(weapon.skill) ? weapon : { ...weapon, skill: '' },
    ),
    // Special training used to hold a free-text skill or stat.
    specialTraining: data.specialTraining.map((entry) =>
      isTrainingRef(entry.skillOrStat) ? entry : { ...entry, skillOrStat: '' },
    ),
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
