import { useState } from 'react';
import { type SheetProps, useLocalize } from '@fumblevtt/sdk';

import {
  applyImprovement,
  checkedSkillNames,
  type ImprovementRollData,
  isFailure,
  type LethalityRollData,
  modifiedTarget,
  rollOutcome,
  type TestRollData,
} from '../rules';
import type { DeltaGreenSheetData } from '../schema';
import type { Test, WeaponRolls } from './fields';
import { ModifierDialog } from './ModifierDialog';
import { Equipment } from './sections/Equipment';
import { Injuries } from './sections/Injuries';
import { PersonalData } from './sections/PersonalData';
import { PsychologicalData } from './sections/PsychologicalData';
import { Remarks } from './sections/Remarks';
import { SkillSets } from './sections/SkillSets';
import { StatisticalData } from './sections/StatisticalData';
import { useSkillLabels } from './useSkillLabels';

export function DeltaGreenSheet({
  data,
  onChange,
  roll,
  readOnly,
}: SheetProps<DeltaGreenSheetData>) {
  const t = useLocalize();
  const skillLabels = useSkillLabels();
  const [pendingTest, setPendingTest] = useState<Test | null>(null);

  function rollTest(test: Test, modifier: number) {
    const rollData: TestRollData = {
      kind: 'test',
      target: modifiedTarget(test.base, modifier),
      base: test.base,
      modifier,
    };
    void roll({ formula: '1d100', label: test.label, data: rollData }).then((result) => {
      const { onFail } = test;
      if (onFail && isFailure(rollOutcome(result.total, rollData.target))) onChange(onFail);
    });
  }

  const weaponRolls: WeaponRolls = {
    test: startTest,
    damage: (label, formula) => void roll({ formula, label }),
    lethality: (label, target) => {
      const rollData: LethalityRollData = { kind: 'lethality', target };
      void roll({ formula: '1d100', label, data: rollData });
    },
  };

  function startTest(test: Test, withModifier: boolean) {
    if (withModifier) setPendingTest(test);
    else rollTest(test, 0);
  }

  function improveSkills() {
    const names = checkedSkillNames(data, skillLabels);
    if (names.length === 0) return;
    const rollData: ImprovementRollData = { kind: 'improvement', skills: names };
    const label = t('roll.skillImprovement');
    void roll({ formula: `${names.length}d4`, label, data: rollData }).then((result) =>
      onChange((current) => applyImprovement(current, result.dice)),
    );
  }

  const section = { data, onChange, readOnly };

  return (
    <div className="dg-sheet">
      <article
        className="dg-page dg-page--restricted"
        aria-label={t('sheet.page', { page: 1 })}
      >
        <header className="dg-title">
          <h1>Delta Green</h1>
        </header>
        <PersonalData {...section} />
        <div className="dg-row">
          <StatisticalData
            {...section}
            startTest={startTest}
          />
          <PsychologicalData {...section} />
        </div>
        <SkillSets
          {...section}
          startTest={startTest}
          onImprove={improveSkills}
        />
      </article>

      <article
        className="dg-page"
        aria-label={t('sheet.page', { page: 2 })}
      >
        <Injuries {...section} />
        <Equipment
          {...section}
          rolls={weaponRolls}
        />
        <Remarks
          {...section}
          startTest={startTest}
        />
        <footer className="dg-footer">
          <span className="dg-footer__form">
            <b>DD</b>
            <small>
              {t('footer.country')}
              <br />
              {t('footer.form')}
            </small>
            <b>315</b>
          </span>
          <small className="dg-footer__classification">
            {t('footer.classification')}
            <br />
            {t('footer.title')}
          </small>
          <b>112382</b>
        </footer>
      </article>

      {pendingTest && (
        <ModifierDialog
          test={pendingTest}
          onPick={(modifier) => {
            setPendingTest(null);
            rollTest(pendingTest, modifier);
          }}
          onCancel={() => setPendingTest(null)}
        />
      )}
    </div>
  );
}
