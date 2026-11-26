import { useLocalize } from '@fumblevtt/sdk';

import type { SkillLabels } from '../rules';

export function useSkillLabels(): SkillLabels {
  const t = useLocalize();
  return {
    skill: (id) => t(`skills.${id}`),
    other: (index) => t('skillSets.otherDefault', { n: index + 1 }),
  };
}
