import { STATS } from '../rules';
import { type DeltaGreenSheetData, parse, type StatKey } from '../schema';
import { isSpecialtySkill, MAX_OTHER_SKILLS, SKILLS } from '../skills';

// The format of the "Roll20 Character Exporter/Importer" browser extension.

type Attribute = { current: unknown; max: unknown };
type Row = (field: string) => Attribute | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Only Delta Green sheets have these, so other systems' exports are refused.
const MARKERS = ['sanity_points', 'breaking_point', 'unnatural'];

const STAT_NAMES: Record<StatKey, string> = {
  STR: 'strength',
  CON: 'constitution',
  DEX: 'dexterity',
  INT: 'intelligence',
  POW: 'power',
  CHA: 'charisma',
};

const snakeCase = (id: string) => id.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

const text = (attribute: Attribute | undefined, field: keyof Attribute = 'current') => {
  const value = attribute?.[field];
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';
};

const rating = (attribute: Attribute | undefined, field: keyof Attribute = 'current') => {
  const value = attribute?.[field];
  const parsed = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(parsed) && text(attribute, field) !== ''
    ? Math.min(999, Math.max(0, Math.round(parsed)))
    : undefined;
};

// Unticked boxes can hold a stale number.
const ticked = (attribute: Attribute | undefined) => attribute?.current === 'on';

function reference(value: string): string {
  const name = /^@\{(\w+)\}$/.exec(value)?.[1];
  if (!name) return '';
  for (const skill of SKILLS) {
    const key = snakeCase(skill.id);
    if (!isSpecialtySkill(skill) && name === key) return skill.id;
    // art_1 and art_2: the first and second specialty.
    if (isSpecialtySkill(skill) && (name === `${key}_1` || name === `${key}_2`)) {
      return `${skill.id}:${Number(name.slice(-1)) - 1}`;
    }
  }
  const stat = STATS.find((key) => STAT_NAMES[key] === name);
  return stat ? `stat:${stat}` : '';
}

function readAttributes(content: unknown): Map<string, Attribute> | null {
  if (!isRecord(content) || !Array.isArray(content.attribs)) return null;
  const attributes = new Map<string, Attribute>();
  for (const attribute of content.attribs) {
    if (isRecord(attribute) && typeof attribute.name === 'string') {
      attributes.set(attribute.name, { current: attribute.current, max: attribute.max });
    }
  }
  return attributes;
}

function repeating(attributes: Map<string, Attribute>, section: string): Row[] {
  const prefix = `repeating_${section}_`;
  const rows = new Map<string, Map<string, Attribute>>();
  for (const [name, attribute] of attributes) {
    if (!name.startsWith(prefix)) continue;
    const match = /^(-[\w-]{19})_(.+)$/.exec(name.slice(prefix.length));
    if (!match?.[1] || !match[2]) continue;
    const id = match[1].toLowerCase();
    const row = rows.get(id) ?? new Map<string, Attribute>();
    row.set(match[2], attribute);
    rows.set(id, row);
  }
  const order = text(attributes.get(`_reporder_${prefix.slice(0, -1)}`))
    .split(',')
    .map((id) => id.trim().toLowerCase())
    .filter((id) => rows.has(id));
  const ids = [...new Set([...order, ...rows.keys()])];
  return ids.map((id) => (field: string) => rows.get(id)?.get(field));
}

function sex(value: string): Pick<DeltaGreenSheetData['personal'], 'sex' | 'sexOther'> {
  if (!value) return { sex: '', sexOther: '' };
  if (/^(m|male|man|männlich|mann)$/i.test(value)) return { sex: 'M', sexOther: '' };
  if (/^(f|female|woman|w|weiblich|frau)$/i.test(value)) return { sex: 'F', sexOther: '' };
  return { sex: 'X', sexOther: value };
}

const marks = (count: number | undefined, adapted: number | undefined) =>
  [0, 1, 2].map((index) => (adapted ?? 0) > 0 || index < (count ?? 0));

export function importRoll20(content: unknown): DeltaGreenSheetData | null {
  const attributes = readAttributes(content);
  if (!attributes || !MARKERS.every((name) => attributes.has(name))) return null;
  const get = (name: string) => attributes.get(name);
  const first = (...names: string[]) => names.map((name) => text(get(name))).find(Boolean) ?? '';
  const name = isRecord(content) && typeof content.name === 'string' ? content.name.trim() : '';

  type Specialty = { specialty: string; value: number; failed: boolean };
  const skills: Record<string, { value?: number; failed: boolean; specialties?: Specialty[] }> = {};
  for (const skill of SKILLS) {
    if (!isSpecialtySkill(skill)) {
      const key = snakeCase(skill.id);
      const value = rating(get(key));
      skills[skill.id] = {
        ...(value !== undefined && { value }),
        failed: ticked(get(`${key}_fail`)),
      };
      continue;
    }
    // Roll20 has two of each, art_1 and art_2: the first always, as the sheet shows one, the
    // second when filled in.
    const specialties = [1, 2].flatMap((slot): Specialty[] => {
      const key = `${snakeCase(skill.id)}_${slot}`;
      const specialty = text(get(`${key}_name`));
      const value = rating(get(key)) ?? skill.base;
      if (slot > 1 && !specialty && value <= skill.base) return [];
      return [{ specialty, value, failed: ticked(get(`${key}_fail`)) }];
    });
    skills[skill.id] = { failed: false, specialties };
  }
  const otherSkills = repeating(attributes, 'skills')
    .map((row) => ({
      name: text(row('name')),
      value: rating(row('rank')) ?? 0,
      failed: ticked(row('fail')),
    }))
    .slice(0, MAX_OTHER_SKILLS);

  return parse({
    personal: {
      name,
      profession: first('profession'),
      employer: first('employer'),
      nationality: first('nationality and residence', 'nationality'),
      ...sex(first('sex', 'gender')),
      ageAndDob: first('age'),
      education: first('education'),
    },
    stats: Object.fromEntries(
      STATS.map((key) => {
        const stat = STAT_NAMES[key];
        return [
          key,
          {
            score: rating(get(`${stat}_score`)),
            features: first(`${stat}_features`, `${stat}_feature`, `${stat.slice(0, 3)}_features`),
          },
        ];
      }),
    ),
    hp: { current: rating(get('hit_points')) },
    wp: { current: rating(get('willpower_points')) },
    san: { current: rating(get('sanity_points')) },
    bp: { max: rating(get('breaking_point'), 'max'), current: rating(get('breaking_point')) },
    physicalDescription: first('physical_description', 'description'),
    bonds: repeating(attributes, 'bonds').map((row) => ({
      name: text(row('name')),
      score: rating(row('score')) ?? 0,
    })),
    motivations: first('motivations'),
    violence: marks(rating(get('violence')), rating(get('violence_adapted'))),
    helplessness: marks(rating(get('helplessness')), rating(get('helplessness_adapted'))),
    skills,
    otherSkills,
    wounds: first('wounds', 'wounds_and_ailments'),
    gear: first('armor_and_gear', 'armor'),
    weapons: repeating(attributes, 'weapons').map((row) => {
      const positive = (field: string, suffix = '') => {
        const value = rating(row(field));
        return value ? `${value}${suffix}` : '';
      };
      return {
        name: text(row('name')),
        skill: reference(text(row('skill_percent'))),
        range: positive('base_range'),
        damage: text(row('damage')),
        armorPiercing: positive('armor_piercing'),
        lethality: positive('lethality_percent', '%'),
        killRadius: positive('kill_radius'),
        ammo: text(row('hasammo')) === 'active' ? positive('ammo_total') : '',
      };
    }),
    notes: first('personal_details_and_notes', 'personal_details'),
    homeAndFamily: first('developments', 'home_and_family'),
    specialTraining: repeating(attributes, 'special').map((row) => ({
      name: text(row('name')),
      skillOrStat: reference(text(row('skill_or_stat_used'))),
    })),
    signature: first('agent_signature'),
  });
}
