import { NumberInput, TextArea, TextInput, useLocalize } from '@fumblevtt/sdk';

import { followStats, getDerivedMaximums, STATS, statTarget } from '../../rules';
import type { StatKey } from '../../schema';
import { Field, SideLabel, TestButton, type SectionProps, type StartTest } from '../fields';

const POINTS = ['hp', 'wp', 'san'] as const;

export function StatisticalData({
  data,
  onChange,
  readOnly,
  startTest,
}: SectionProps & { startTest: StartTest }) {
  const t = useLocalize();
  const maximums = getDerivedMaximums(data);
  const setStat = (key: StatKey, patch: Partial<{ score: number; features: string }>) =>
    onChange((current) =>
      followStats(current, {
        ...current,
        stats: { ...current.stats, [key]: { ...current.stats[key], ...patch } },
      }),
    );

  return (
    <section className="dg-block dg-half">
      <SideLabel>{t('section.statistical')}</SideLabel>
      <div className="dg-stack">
        <table className="dg-table dg-stats">
          <thead>
            <tr>
              <th
                scope="col"
                title={t('stats.title')}
              >
                {t('stats.title')}
              </th>
              <th
                scope="col"
                title={t('stats.score')}
              >
                {t('stats.score')}
              </th>
              <th
                scope="col"
                title={t('stats.multiplier')}
              >
                {t('stats.multiplier')}
              </th>
              <th
                scope="col"
                title={t('stats.features')}
              >
                {t('stats.features')}
              </th>
            </tr>
          </thead>
          <tbody>
            {STATS.map((key) => {
              const name = t(`stats.name${key}`);
              const stat = data.stats[key];
              const target = statTarget(stat.score);
              return (
                <tr key={key}>
                  <th
                    scope="row"
                    className="dg-label"
                  >
                    <TestButton
                      test={{ label: name, base: target }}
                      start={startTest}
                      disabled={readOnly}
                    >
                      {name} ({t(`stats.abbr${key}`)})
                    </TestButton>
                  </th>
                  <td>
                    <NumberInput
                      max={999}
                      value={stat.score}
                      onChange={(score) => setStat(key, { score })}
                      disabled={readOnly}
                      label={t('stats.scoreLabel', { name })}
                    />
                  </td>
                  <td className="dg-center">{target}</td>
                  <td>
                    <TextInput
                      value={stat.features}
                      onChange={(features) => setStat(key, { features })}
                      disabled={readOnly}
                      label={t('stats.featuresLabel', { name })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <table className="dg-table dg-derived">
          <thead>
            <tr>
              <th
                scope="col"
                title={t('derived.title')}
              >
                {t('derived.title')}
              </th>
              <th
                scope="col"
                title={t('derived.maximum')}
              >
                {t('derived.maximum')}
              </th>
              <th
                scope="col"
                title={t('derived.current')}
              >
                {t('derived.current')}
              </th>
            </tr>
          </thead>
          <tbody>
            {POINTS.map((key) => (
              <tr key={key}>
                <th
                  scope="row"
                  className="dg-label"
                  title={key === 'san' ? undefined : t(`derived.${key}`)}
                >
                  {key === 'san' ? (
                    <TestButton
                      test={{ label: t('roll.sanityCheck'), base: data.san.current }}
                      start={startTest}
                      disabled={readOnly}
                    >
                      {t(`derived.${key}`)}
                    </TestButton>
                  ) : (
                    t(`derived.${key}`)
                  )}
                </th>
                <td className="dg-center">{maximums[key]}</td>
                <td>
                  <NumberInput
                    value={data[key].current}
                    onChange={(current) => onChange((sheet) => ({ ...sheet, [key]: { current } }))}
                    disabled={readOnly}
                    max={999}
                    label={t('derived.currentLabel', { name: t(`derived.${key}`) })}
                  />
                </td>
              </tr>
            ))}
            <tr>
              <th
                scope="row"
                className="dg-label"
                title={t('derived.bp')}
              >
                {t('derived.bp')}
              </th>
              {(['max', 'current'] as const).map((field) => (
                <td key={field}>
                  <NumberInput
                    value={data.bp[field]}
                    onChange={(value) =>
                      onChange((sheet) => ({ ...sheet, bp: { ...sheet.bp, [field]: value } }))
                    }
                    disabled={readOnly}
                    max={999}
                    label={t(field === 'max' ? 'derived.bpMaximum' : 'derived.bpCurrent')}
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <Field
          className="dg-grow"
          caption={t('stats.physicalDescription')}
        >
          <TextArea
            value={data.physicalDescription}
            onChange={(physicalDescription) =>
              onChange((sheet) => ({ ...sheet, physicalDescription }))
            }
            disabled={readOnly}
          />
        </Field>
      </div>
    </section>
  );
}
