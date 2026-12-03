import { useLocalize } from '@fumblevtt/sdk';

import {
  checkedSkillNames,
  checkOtherSkill,
  checkSkill,
  checkSpecialty,
  removeOtherSkill,
  removeSpecialty,
  specialtyLabel,
} from '../../rules';
import type { SkillEntry, SpecialtyEntry } from '../../schema';
import {
  isSpecialtySkill,
  MAX_OTHER_SKILLS,
  MAX_SPECIALTIES,
  skillColumns,
  type Skill,
  type SkillCell,
  type SpecialtySkill,
} from '../../skills';
import {
  CheckBox,
  NumberInput,
  RollButton,
  SideLabel,
  TestButton,
  TextInput,
  type SectionProps,
  type StartTest,
} from '../fields';
import { useSkillLabels } from '../useSkillLabels';

type OtherSkill = SectionProps['data']['otherSkills'][number];

type Props = SectionProps & {
  startTest: StartTest;
  onImprove: () => void;
};

/** In the rating column, where the skills beside it have their %. */
function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <span className="dg-skill__value">
      <button
        type="button"
        className="dg-specialty-add"
        title={label}
        aria-label={label}
        onClick={onClick}
      >
        <svg
          viewBox="0 0 12 12"
          width="12"
          height="12"
          aria-hidden
        >
          <path
            d="M6 1v10M1 6h10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </span>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="dg-specialty-action"
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      ×
    </button>
  );
}

export function SkillSets({ data, onChange, readOnly, startTest, onImprove }: Props) {
  const t = useLocalize();
  const skillLabels = useSkillLabels();
  const setSkill = (skill: Skill, patch: Partial<SkillEntry>) =>
    onChange((sheet) => {
      const entry = sheet.skills[skill.id] ?? { value: skill.base, failed: false };
      return { ...sheet, skills: { ...sheet.skills, [skill.id]: { ...entry, ...patch } } };
    });
  const setSpecialty = (skill: SpecialtySkill, index: number, patch: Partial<SpecialtyEntry>) =>
    onChange((sheet) => {
      const entry = sheet.skills[skill.id] ?? { value: skill.base, failed: false };
      const specialties = (entry.specialties ?? []).map((specialty, at) =>
        at === index ? { ...specialty, ...patch } : specialty,
      );
      return { ...sheet, skills: { ...sheet.skills, [skill.id]: { ...entry, specialties } } };
    });
  const addSpecialty = (skill: SpecialtySkill) =>
    onChange((sheet) => {
      const entry = sheet.skills[skill.id] ?? { value: skill.base, failed: false };
      const specialties = [
        ...(entry.specialties ?? []),
        { specialty: '', value: skill.base, failed: false },
      ];
      return { ...sheet, skills: { ...sheet.skills, [skill.id]: { ...entry, specialties } } };
    });
  const setOther = (index: number, patch: Partial<OtherSkill>) =>
    onChange((sheet) => ({
      ...sheet,
      otherSkills: sheet.otherSkills.map((skill, at) =>
        at === index ? { ...skill, ...patch } : skill,
      ),
    }));

  /** A skill like Craft: no rating of its own, only its specialties below it. */
  const categoryCell = (skill: SpecialtySkill) => {
    const name = skillLabels.skill(skill.id);
    const count = data.skills[skill.id]?.specialties?.length ?? 0;
    return (
      <>
        <span className="dg-skill__category">
          <span className="dg-skill__category-name">
            {name} ({skill.base}%):
          </span>
        </span>
        {!readOnly && count < MAX_SPECIALTIES && (
          <AddButton
            label={t('skillSets.addSpecialty', { name })}
            onClick={() => addSpecialty(skill)}
          />
        )}
      </>
    );
  };

  const skillCell = (skill: Skill) => {
    if (isSpecialtySkill(skill)) return categoryCell(skill);
    const entry = data.skills[skill.id] ?? { value: skill.base, failed: false };
    const name = skillLabels.skill(skill.id);
    return (
      <>
        <span className="dg-skill__check">
          {skill.checkable && (
            <CheckBox
              value={entry.failed}
              onChange={(failed) => setSkill(skill, { failed })}
              disabled={readOnly}
              label={t('skillSets.failed', { label: name })}
            />
          )}
        </span>
        <span className="dg-skill__name">
          <TestButton
            test={{
              label: name,
              base: entry.value,
              ...(skill.checkable ? { onFail: (sheet) => checkSkill(sheet, skill.id) } : {}),
            }}
            start={startTest}
            disabled={readOnly}
          >
            {name} ({skill.base}%)
          </TestButton>
        </span>
        <span className="dg-skill__value">
          <NumberInput
            value={entry.value}
            onChange={(value) => setSkill(skill, { value })}
            disabled={readOnly}
            label={t('skillSets.rating', { label: name })}
          />
        </span>
      </>
    );
  };

  const specialtyCell = (skill: SpecialtySkill, index: number) => {
    const specialties = data.skills[skill.id]?.specialties ?? [];
    const extra = specialties[index];
    if (!extra) return null;
    const name = skillLabels.skill(skill.id);
    const label = specialtyLabel(name, extra.specialty);
    return (
      <>
        <span className="dg-skill__check">
          <CheckBox
            value={extra.failed}
            onChange={(failed) => setSpecialty(skill, index, { failed })}
            disabled={readOnly}
            label={t('skillSets.failed', { label })}
          />
        </span>
        <span className="dg-skill__name dg-skill__name--other">
          <RollButton
            label={t('test.title', { label, base: extra.value })}
            disabled={readOnly}
            onClick={(event) =>
              startTest(
                {
                  label,
                  base: extra.value,
                  onFail: (sheet) => checkSpecialty(sheet, skill.id, index),
                },
                event.shiftKey,
              )
            }
          />
          <TextInput
            value={extra.specialty}
            onChange={(specialty) => setSpecialty(skill, index, { specialty })}
            disabled={readOnly}
            label={t('skillSets.specialty', { name })}
          />
          {!readOnly && specialties.length > 1 && (
            <RemoveButton
              label={t('skillSets.removeSpecialty', { label })}
              onClick={() => onChange((sheet) => removeSpecialty(sheet, skill.id, index))}
            />
          )}
        </span>
        <span className="dg-skill__value">
          <NumberInput
            value={extra.value}
            onChange={(value) => setSpecialty(skill, index, { value })}
            disabled={readOnly}
            label={t('skillSets.rating', { label })}
          />
        </span>
      </>
    );
  };

  const otherCell = (index: number) => {
    const skill = data.otherSkills[index];
    if (!skill) return null;
    const label = skill.name || skillLabels.other(index);
    return (
      <>
        <span className="dg-skill__check">
          <CheckBox
            value={skill.failed}
            onChange={(failed) => setOther(index, { failed })}
            disabled={readOnly}
            label={t('skillSets.failed', { label })}
          />
        </span>
        <span className="dg-skill__name dg-skill__name--other">
          <RollButton
            label={t('test.title', { label, base: skill.value })}
            disabled={readOnly}
            onClick={(event) =>
              startTest(
                { label, base: skill.value, onFail: (sheet) => checkOtherSkill(sheet, index) },
                event.shiftKey,
              )
            }
          />
          <TextInput
            value={skill.name}
            onChange={(name) => setOther(index, { name })}
            disabled={readOnly}
            label={t('skillSets.otherName', { n: index + 1 })}
          />
          {!readOnly && data.otherSkills.length > 1 && (
            <RemoveButton
              label={t('skillSets.removeSpecialty', { label })}
              onClick={() => onChange((sheet) => removeOtherSkill(sheet, index))}
            />
          )}
        </span>
        <span className="dg-skill__value">
          <NumberInput
            value={skill.value}
            onChange={(value) => setOther(index, { value })}
            disabled={readOnly}
            label={t('skillSets.rating', { label })}
          />
        </span>
      </>
    );
  };

  const cell = (item: SkillCell) => {
    if (item.kind === 'header') {
      return (
        <>
          <span className="dg-skill__category">
            <span
              className="dg-skill__category-name"
              title={t('skillSets.header')}
            >
              {t('skillSets.header')}
            </span>
          </span>
          {!readOnly && data.otherSkills.length < MAX_OTHER_SKILLS && (
            <AddButton
              label={t('skillSets.addOther')}
              onClick={() =>
                onChange((sheet) => ({
                  ...sheet,
                  otherSkills: [...sheet.otherSkills, { name: '', value: 0, failed: false }],
                }))
              }
            />
          )}
        </>
      );
    }
    if (item.kind === 'skill') return skillCell(item.skill);
    if (item.kind === 'specialty') return specialtyCell(item.skill, item.index);
    if (item.kind === 'other') return otherCell(item.index);
    return null;
  };

  const { columns, rows } = skillColumns(
    skillLabels.skill,
    (id) => data.skills[id]?.specialties?.length ?? 0,
    data.otherSkills.length,
  );

  const anyChecked = checkedSkillNames(data, skillLabels).length > 0;

  return (
    <section className="dg-block dg-skills-block">
      <SideLabel>{t('section.skillSets')}</SideLabel>
      <div>
        <div
          className="dg-skills"
          style={{ gridTemplateRows: `repeat(${rows}, minmax(28px, 1fr))` }}
        >
          {columns.map((column, columnIndex) => (
            <div
              key={columnIndex}
              className="dg-skills__column"
            >
              {column.map((item, index) => (
                <div
                  key={index}
                  className="dg-skill"
                >
                  {cell(item)}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="dg-note dg-note--action">
          <span>{t('skillSets.note')}</span>
          <button
            type="button"
            className="dg-improve"
            disabled={readOnly || !anyChecked}
            onClick={onImprove}
          >
            {t('skillSets.improve')}
          </button>
        </p>
      </div>
    </section>
  );
}
