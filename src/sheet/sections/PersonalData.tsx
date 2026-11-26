import { useLocalize } from '@fumblevtt/sdk';

import type { DeltaGreenSheetData } from '../../schema';
import { CheckBox, Field, SideLabel, TextInput, type SectionProps } from '../fields';

type Personal = DeltaGreenSheetData['personal'];
type Sex = Personal['sex'];

const SEXES = ['F', 'M', 'X'] as const satisfies readonly Sex[];

export function PersonalData({ data, onChange, readOnly }: SectionProps) {
  const t = useLocalize();
  const set =
    <K extends keyof Personal>(key: K) =>
    (value: Personal[K]) =>
      onChange((current) => ({ ...current, personal: { ...current.personal, [key]: value } }));
  const text = (key: Exclude<keyof Personal, 'sex'>) => (
    <TextInput
      value={data.personal[key]}
      onChange={set(key)}
      disabled={readOnly}
    />
  );

  return (
    <section className="dg-block">
      <SideLabel>{t('section.personal')}</SideLabel>
      <div className="dg-personal">
        <Field
          className="dg-personal__name"
          caption={t('personal.name')}
        >
          {text('name')}
        </Field>
        <Field
          className="dg-personal__profession"
          caption={t('personal.profession')}
        >
          {text('profession')}
        </Field>
        <Field
          className="dg-personal__employer"
          caption={t('personal.employer')}
        >
          {text('employer')}
        </Field>
        <Field
          className="dg-personal__nationality"
          caption={t('personal.nationality')}
        >
          {text('nationality')}
        </Field>
        <fieldset className="dg-field dg-personal__sex">
          <legend
            className="dg-caption"
            title={t('personal.sex')}
          >
            {t('personal.sex')}
          </legend>
          <div className="dg-sex">
            {SEXES.map((value) => (
              <span key={value}>
                <CheckBox
                  value={data.personal.sex === value}
                  onChange={(checked) => set('sex')(checked ? value : '')}
                  disabled={readOnly}
                  label={t(`personal.sex${value}`)}
                />
                {value === 'X' ? (
                  <TextInput
                    value={data.personal.sexOther}
                    onChange={set('sexOther')}
                    disabled={readOnly}
                    label={t('personal.sexOther')}
                  />
                ) : (
                  <span aria-hidden="true">{t(`personal.sex${value}`)}</span>
                )}
              </span>
            ))}
          </div>
        </fieldset>
        <Field
          className="dg-personal__age"
          caption={t('personal.age')}
        >
          {text('ageAndDob')}
        </Field>
        <Field
          className="dg-personal__education"
          caption={t('personal.education')}
        >
          {text('education')}
        </Field>
      </div>
    </section>
  );
}
