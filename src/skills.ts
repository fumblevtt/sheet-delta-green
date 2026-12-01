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

export const OTHER_SKILL_COUNT = 6;

export type SkillCell =
  { kind: 'skill'; skill: Skill } | { kind: 'header' } | { kind: 'other'; index: number };

const skillCells = (from: SkillId, to: SkillId): SkillCell[] => {
  const start = SKILLS.findIndex((skill) => skill.id === from);
  const end = SKILLS.findIndex((skill) => skill.id === to);
  return SKILLS.slice(start, end + 1).map((skill) => ({ kind: 'skill', skill }));
};

export const SKILL_COLUMNS: readonly SkillCell[][] = [
  skillCells('accounting', 'firearms'),
  skillCells('firstAid', 'psychotherapy'),
  [
    ...skillCells('ride', 'unnatural'),
    { kind: 'header' },
    ...Array.from({ length: OTHER_SKILL_COUNT }, (_, index): SkillCell => ({
      kind: 'other',
      index,
    })),
  ],
];

export const cellRows = (cell: SkillCell) =>
  cell.kind === 'skill' && 'specialty' in cell.skill ? 2 : 1;

const COLUMN_ROWS = 18;
const rowsOf = (column: readonly SkillCell[]) =>
  column.reduce((rows, cell) => rows + cellRows(cell), 0);

/**
 * The skills sorted by their name in the sheet's language, filling the columns top to bottom.
 * Falls back to the printed sheet's order if a two-row skill would not fit a column's end.
 */
export function skillColumns(name: (id: SkillId) => string): readonly SkillCell[][] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base' });
  const sorted = [...SKILLS].sort((a, b) => collator.compare(name(a.id), name(b.id)));
  const columns: SkillCell[][] = [[], [], []];
  let column = 0;
  for (const skill of sorted) {
    const cell: SkillCell = { kind: 'skill', skill };
    if (rowsOf(columns[column] ?? []) + cellRows(cell) > COLUMN_ROWS) column++;
    columns[column]?.push(cell);
  }
  const last = SKILL_COLUMNS.at(-1) ?? [];
  columns[2]?.push(...last.filter((cell) => cell.kind !== 'skill'));
  const fits =
    columns.flat().length === SKILL_COLUMNS.flat().length &&
    columns.every((cells) => rowsOf(cells) === COLUMN_ROWS);
  return fits ? columns : SKILL_COLUMNS;
}
