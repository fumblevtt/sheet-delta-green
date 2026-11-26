import { useLocalize } from '@fumblevtt/sdk';

import {
  CheckBox,
  Field,
  NumberInput,
  SideLabel,
  TextArea,
  TextInput,
  type SectionProps,
} from '../fields';

type Bond = SectionProps['data']['bonds'][number];
type Incident = 'violence' | 'helplessness';

export function PsychologicalData({ data, onChange, readOnly }: SectionProps) {
  const t = useLocalize();
  const setBond = (index: number, patch: Partial<Bond>) =>
    onChange((sheet) => ({
      ...sheet,
      bonds: sheet.bonds.map((bond, at) => (at === index ? { ...bond, ...patch } : bond)),
    }));
  const setIncident = (kind: Incident, index: number, checked: boolean) =>
    onChange((sheet) => ({
      ...sheet,
      [kind]: sheet[kind].map((box, at) => (at === index ? checked : box)),
    }));
  const incidents = (kind: Incident) => (
    <span className="dg-incidents__group">
      {t(`psychological.${kind}`)}
      {data[kind].map((checked, index) => (
        <CheckBox
          key={index}
          value={checked}
          onChange={(value) => setIncident(kind, index, value)}
          disabled={readOnly}
          label={t('psychological.incident', { kind: t(`psychological.${kind}`), n: index + 1 })}
        />
      ))}
      <em className={data[kind].every(Boolean) ? 'dg-adapted' : undefined}>
        {t('psychological.adapted')}
      </em>
    </span>
  );

  return (
    <section className="dg-block dg-half">
      <SideLabel>{t('section.psychological')}</SideLabel>
      <div className="dg-stack">
        <table className="dg-table dg-bonds">
          <thead>
            <tr>
              <th
                scope="col"
                title={t('psychological.bonds')}
              >
                <span className="dg-number">11.</span> {t('psychological.bonds')}
              </th>
              <th
                scope="col"
                title={t('psychological.score')}
              >
                {t('psychological.score')}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.bonds.map((bond, index) => (
              <tr key={index}>
                <td>
                  <TextInput
                    value={bond.name}
                    onChange={(name) => setBond(index, { name })}
                    disabled={readOnly}
                    label={t('psychological.bond', { n: index + 1 })}
                  />
                </td>
                <td>
                  <NumberInput
                    value={bond.score}
                    onChange={(score) => setBond(index, { score })}
                    disabled={readOnly}
                    max={999}
                    label={t('psychological.bondScore', { n: index + 1 })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <Field
          className="dg-grow"
          title={t('psychological.motivations')}
          caption={
            <>
              <span className="dg-number">12.</span> {t('psychological.motivations')}
            </>
          }
        >
          <TextArea
            value={data.motivations}
            onChange={(motivations) => onChange((sheet) => ({ ...sheet, motivations }))}
            disabled={readOnly}
          />
        </Field>

        <fieldset className="dg-field dg-incidents">
          <legend
            className="dg-caption"
            title={t('psychological.incidents')}
          >
            {t('psychological.incidents')}
          </legend>
          <div className="dg-incidents__row">
            {incidents('violence')}
            {incidents('helplessness')}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
