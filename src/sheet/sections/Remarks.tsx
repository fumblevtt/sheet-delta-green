import { useLocalize } from '@fumblevtt/sdk';

import { type SkillChoice, skillChoices, statChoices } from '../../rules';
import {
  Field,
  SideLabel,
  TestButton,
  TextArea,
  TextInput,
  type SectionProps,
  type StartTest,
} from '../fields';
import { useSkillLabels } from '../useSkillLabels';

type Training = SectionProps['data']['specialTraining'][number];

function ChoiceOptions({ label, choices }: { label: string; choices: SkillChoice[] }) {
  return (
    <optgroup label={label}>
      {choices.map((choice) => (
        <option
          key={choice.id}
          value={choice.id}
        >
          {choice.label}
        </option>
      ))}
    </optgroup>
  );
}

export function Remarks({
  data,
  onChange,
  readOnly,
  startTest,
}: SectionProps & { startTest: StartTest }) {
  const t = useLocalize();
  const stats = statChoices(data, (key) => t(`stats.name${key}`));
  const skills = skillChoices(data, useSkillLabels().skill);
  const setTraining = (index: number, patch: Partial<Training>) =>
    onChange((sheet) => ({
      ...sheet,
      specialTraining: sheet.specialTraining.map((entry, at) =>
        at === index ? { ...entry, ...patch } : entry,
      ),
    }));

  return (
    <>
      <section className="dg-block">
        <SideLabel>{t('section.remarks')}</SideLabel>
        <div className="dg-stack">
          <div className="dg-remarks">
            <Field
              className="dg-grow"
              caption={t('remarks.notes')}
            >
              <TextArea
                value={data.notes}
                onChange={(notes) => onChange((sheet) => ({ ...sheet, notes }))}
                disabled={readOnly}
              />
            </Field>
            <div className="dg-stack">
              <Field
                className="dg-grow"
                caption={t('remarks.homeAndFamily')}
              >
                <TextArea
                  value={data.homeAndFamily}
                  onChange={(homeAndFamily) => onChange((sheet) => ({ ...sheet, homeAndFamily }))}
                  disabled={readOnly}
                />
              </Field>
              <table className="dg-table dg-training">
                <thead>
                  <tr>
                    <th
                      scope="col"
                      title={t('remarks.specialTraining')}
                    >
                      <span className="dg-number">19.</span> {t('remarks.specialTraining')}
                    </th>
                    <th
                      scope="col"
                      title={t('remarks.skillOrStat')}
                    >
                      {t('remarks.skillOrStat')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.specialTraining.map((entry, index) => {
                    const n = index + 1;
                    const name = entry.name.trim() || t('remarks.trainingLabel', { n });
                    const choice = [...stats, ...skills].find(
                      (option) => option.id === entry.skillOrStat,
                    );
                    return (
                      <tr key={index}>
                        <td>
                          <TextInput
                            value={entry.name}
                            onChange={(value) => setTraining(index, { name: value })}
                            disabled={readOnly}
                            label={t('remarks.trainingLabel', { n })}
                          />
                        </td>
                        <td>
                          <span className="dg-weapon-cell">
                            <select
                              value={choice ? choice.id : ''}
                              title={choice?.label}
                              disabled={readOnly}
                              aria-label={t('remarks.trainingSkillLabel', { n })}
                              onChange={(event) =>
                                setTraining(index, { skillOrStat: event.currentTarget.value })
                              }
                            >
                              <option value="">—</option>
                              <ChoiceOptions
                                label={t('remarks.stats')}
                                choices={stats}
                              />
                              <ChoiceOptions
                                label={t('remarks.skills')}
                                choices={skills}
                              />
                            </select>
                            {choice && (
                              <TestButton
                                test={{
                                  label: `${name} (${choice.label})`,
                                  base: choice.value,
                                  ...(choice.onFail ? { onFail: choice.onFail } : {}),
                                }}
                                start={startTest}
                                disabled={readOnly}
                              >
                                {choice.value}%
                              </TestButton>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="dg-note">{t('remarks.recruitment')}</p>
        </div>
      </section>
      <div className="dg-signatures">
        <Field caption={t('remarks.authorizingOfficer')}>
          <TextInput
            value={data.authorizingOfficer}
            onChange={(authorizingOfficer) =>
              onChange((sheet) => ({ ...sheet, authorizingOfficer }))
            }
            disabled={readOnly}
          />
        </Field>
        <Field caption={t('remarks.signature')}>
          <TextInput
            value={data.signature}
            onChange={(signature) => onChange((sheet) => ({ ...sheet, signature }))}
            disabled={readOnly}
          />
        </Field>
      </div>
    </>
  );
}
