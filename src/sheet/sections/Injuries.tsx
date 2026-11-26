import { useLocalize } from '@fumblevtt/sdk';

import { CheckBox, Field, SideLabel, TextArea, type SectionProps } from '../fields';

export function Injuries({ data, onChange, readOnly }: SectionProps) {
  const t = useLocalize();
  return (
    <section className="dg-block">
      <SideLabel>{t('section.injuries')}</SideLabel>
      <div className="dg-stack">
        <Field
          className="dg-tall"
          caption={t('injuries.wounds')}
        >
          <TextArea
            value={data.wounds}
            onChange={(wounds) => onChange((sheet) => ({ ...sheet, wounds }))}
            disabled={readOnly}
          />
        </Field>
        <label className="dg-note">
          {t('injuries.firstAidQuestion')}
          <CheckBox
            value={data.firstAidAttempted}
            onChange={(firstAidAttempted) => onChange((sheet) => ({ ...sheet, firstAidAttempted }))}
            disabled={readOnly}
          />
          {t('injuries.firstAidYes')}
        </label>
      </div>
    </section>
  );
}
