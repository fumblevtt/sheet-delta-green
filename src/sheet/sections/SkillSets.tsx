import { useLocalize } from '@fumblevtt/sdk';

import { checkedSkillNames, checkOtherSkill, checkSkill } from '../../rules';
import type { SkillEntry } from '../../schema';
import { cellRows, skillColumns, type Skill, type SkillCell } from '../../skills';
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

export function SkillSets({ data, onChange, readOnly, startTest, onImprove }: Props) {
  const t = useLocalize();
  const skillLabels = useSkillLabels();
  const setSkill = (skill: Skill, patch: Partial<SkillEntry>) =>
    onChange((sheet) => {
      const entry = sheet.skills[skill.id] ?? { value: skill.base, failed: false };
      return { ...sheet, skills: { ...sheet.skills, [skill.id]: { ...entry, ...patch } } };
    });
  const setOther = (index: number, patch: Partial<OtherSkill>) =>
    onChange((sheet) => ({
      ...sheet,
      otherSkills: sheet.otherSkills.map((skill, at) =>
        at === index ? { ...skill, ...patch } : skill,
      ),
    }));

  const skillCell = (skill: Skill) => {
    const entry = data.skills[skill.id] ?? { value: skill.base, failed: false };
    const hasSpecialty = 'specialty' in skill;
    const name = skillLabels.skill(skill.id);
    const label = hasSpecialty && entry.specialty ? `${name} (${entry.specialty})` : name;
    return (
      <>
        <span className="dg-skill__check">
          {skill.checkable && (
            <CheckBox
              value={entry.failed}
              onChange={(failed) => setSkill(skill, { failed })}
              disabled={readOnly}
              label={t('skillSets.failed', { label })}
            />
          )}
        </span>
        <span className="dg-skill__name">
          <TestButton
            test={{
              label,
              base: entry.value,
              ...(skill.checkable ? { onFail: (sheet) => checkSkill(sheet, skill.id) } : {}),
            }}
            start={startTest}
            disabled={readOnly}
          >
            {name} ({skill.base}%){hasSpecialty && ':'}
          </TestButton>
          {hasSpecialty && (
            <TextInput
              value={entry.specialty ?? ''}
              onChange={(specialty) => setSkill(skill, { specialty })}
              disabled={readOnly}
              label={t('skillSets.specialty', { name })}
            />
          )}
        </span>
        <span className="dg-skill__value">
          <NumberInput
            value={entry.value}
            onChange={(value) => setSkill(skill, { value })}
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
        <span
          className="dg-skill__header"
          title={t('skillSets.header')}
        >
          {t('skillSets.header')}
        </span>
      );
    }
    return item.kind === 'skill' ? skillCell(item.skill) : otherCell(item.index);
  };

  const anyChecked = checkedSkillNames(data, skillLabels).length > 0;

  return (
    <section className="dg-block dg-skills-block">
      <SideLabel>{t('section.skillSets')}</SideLabel>
      <div>
        <div className="dg-skills">
          {skillColumns(skillLabels.skill).map((column, columnIndex) => (
            <div
              key={columnIndex}
              className="dg-skills__column"
            >
              {column.map((item, index) => (
                <div
                  key={index}
                  className="dg-skill"
                  style={{ gridRow: `span ${cellRows(item)}` }}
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
