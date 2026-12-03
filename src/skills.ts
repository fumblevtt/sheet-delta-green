type SkillDefinition = {
  id: string;
  base: number;
  specialty?: true;
  checkable: boolean;
};

export const SKILLS = [
  { id: 'accounting', base: 10, checkable: true },
  { id: 'alertness', base: 20, checkable: true },
  { id: 'anthropology', base: 0, checkable: true },
  { id: 'archeology', base: 0, checkable: true },
  { id: 'art', base: 0, specialty: true, checkable: true },
  { id: 'artillery', base: 0, checkable: true },
  { id: 'athletics', base: 30, checkable: true },
  { id: 'bureaucracy', base: 10, checkable: true },
  { id: 'computerScience', base: 0, checkable: true },
  { id: 'craft', base: 0, specialty: true, checkable: true },
  { id: 'criminology', base: 10, checkable: true },
  { id: 'demolitions', base: 0, checkable: true },
  { id: 'disguise', base: 10, checkable: true },
  { id: 'dodge', base: 30, checkable: true },
  { id: 'drive', base: 20, checkable: true },
  { id: 'firearms', base: 20, checkable: true },
  { id: 'firstAid', base: 10, checkable: true },
  { id: 'forensics', base: 0, checkable: true },
  { id: 'heavyMachinery', base: 10, checkable: true },
  { id: 'heavyWeapons', base: 0, checkable: true },
  { id: 'history', base: 10, checkable: true },
  { id: 'humint', base: 10, checkable: true },
  { id: 'law', base: 0, checkable: true },
  { id: 'medicine', base: 0, checkable: true },
  { id: 'meleeWeapons', base: 30, checkable: true },
  { id: 'militaryScience', base: 0, specialty: true, checkable: true },
  { id: 'navigate', base: 10, checkable: true },
  { id: 'occult', base: 10, checkable: true },
  { id: 'persuade', base: 20, checkable: true },
  { id: 'pharmacy', base: 0, checkable: true },
  { id: 'pilot', base: 0, specialty: true, checkable: true },
  { id: 'psychotherapy', base: 10, checkable: true },
  { id: 'ride', base: 10, checkable: true },
  { id: 'science', base: 0, specialty: true, checkable: true },
  { id: 'search', base: 20, checkable: true },
  { id: 'sigint', base: 0, checkable: true },
  { id: 'stealth', base: 10, checkable: true },
  { id: 'surgery', base: 0, checkable: true },
  { id: 'survival', base: 10, checkable: true },
  { id: 'swim', base: 20, checkable: true },
  { id: 'unarmedCombat', base: 40, checkable: true },
  { id: 'unnatural', base: 0, checkable: false },
] as const satisfies readonly SkillDefinition[];

export type Skill = (typeof SKILLS)[number];
export type SkillId = Skill['id'];

/** Single digits, as skill references write them: other:0 to other:9. */
export const MAX_OTHER_SKILLS = 10;
/** Single digits, as skill references write them: craft:0 to craft:9. */
export const MAX_SPECIALTIES = 10;

/** A skill like Craft: a heading over its specialties, each with its own rating. */
export type SpecialtySkill = Extract<Skill, { specialty: true }>;
export const isSpecialtySkill = (skill: Skill): skill is SpecialtySkill => 'specialty' in skill;
export const SPECIALTY_SKILL_IDS: readonly string[] = SKILLS.filter(isSpecialtySkill).map(
  (skill) => skill.id,
);

export type SkillCell =
  | { kind: 'skill'; skill: Skill }
  | { kind: 'specialty'; skill: SpecialtySkill; index: number }
  | { kind: 'header' }
  | { kind: 'other'; index: number }
  | { kind: 'blank' };

/** The last skill of each column but the last on the printed sheet, in its order. */
const COLUMN_ENDS: readonly SkillId[] = ['firearms', 'psychotherapy'];
/** Skills per column as printed (16, 16, 10): kept in any language, whatever is added. */
const endOf = (id: SkillId | undefined) => SKILLS.findIndex((skill) => skill.id === id) + 1;
const COLUMN_SIZES = COLUMN_ENDS.map((id, index) => endOf(id) - endOf(COLUMN_ENDS[index - 1]));

/**
 * The skills sorted by their shown names, each with its specialties right below it, in three
 * columns of as many skills as printed; the other skills close the last one. Specialties and other
 * skills lengthen their own column only, so a skill never moves to another one.
 */
export function skillColumns(
  name: (id: SkillId) => string,
  specialties: (id: SkillId) => number = () => 0,
  otherSkills = 0,
): { columns: SkillCell[][]; rows: number } {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base' });
  const sorted = [...SKILLS].sort((a, b) => collator.compare(name(a.id), name(b.id)));
  const withSpecialties = (skill: Skill): SkillCell[] => [
    { kind: 'skill', skill },
    ...(isSpecialtySkill(skill)
      ? Array.from({ length: specialties(skill.id) }, (_, index): SkillCell => ({
          kind: 'specialty',
          skill,
          index,
        }))
      : []),
  ];
  let start = 0;
  const columns = [...COLUMN_SIZES, sorted.length].map((size) => {
    const skills = sorted.slice(start, start + size);
    start += size;
    return skills.flatMap(withSpecialties);
  });
  columns
    .at(-1)
    ?.push(
      { kind: 'header' },
      ...Array.from({ length: otherSkills }, (_, index): SkillCell => ({ kind: 'other', index })),
    );
  const rows = Math.max(...columns.map((column) => column.length));
  for (const column of columns) {
    while (column.length < rows) column.push({ kind: 'blank' });
  }
  return { columns, rows };
}
