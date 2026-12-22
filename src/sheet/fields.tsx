import type { ComponentProps, ReactNode } from 'react';
import {
  CheckBox as PlainCheckBox,
  type FieldProps,
  RollButton as DiceButton,
  type SectionProps as SheetSectionProps,
  useLocalize,
} from '@fumblevtt/sdk';
import type { DeltaGreenSheetData } from '../schema';

export type SectionProps = SheetSectionProps<DeltaGreenSheetData>;

export type Test = {
  label: string;
  base: number;
  onFail?: (data: DeltaGreenSheetData) => DeltaGreenSheetData;
};

export type StartTest = (test: Test, withModifier: boolean) => void;

export function SideLabel({ children }: { children: string }) {
  return (
    <div className="dg-side">
      <span title={children}>{children}</span>
    </div>
  );
}

export function Field({
  caption,
  title,
  className,
  children,
}: {
  caption: ReactNode;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`dg-field ${className ?? ''}`}>
      <span
        className="dg-caption"
        title={title ?? (typeof caption === 'string' ? caption : undefined)}
      >
        {caption}
      </span>
      {children}
    </label>
  );
}

export const CheckBox = (props: Omit<FieldProps<boolean>, 'className'>) => (
  <PlainCheckBox
    {...props}
    className="dg-box"
  />
);

export function TestButton({
  test,
  start,
  disabled,
  children,
}: {
  test: Test;
  start: StartTest;
  disabled: boolean;
  children: ReactNode;
}) {
  const t = useLocalize();
  return (
    <button
      type="button"
      className="dg-test"
      disabled={disabled}
      title={t('test.title', { label: test.label, base: test.base })}
      onClick={(event) => start(test, event.shiftKey)}
    >
      {children}
    </button>
  );
}

export type WeaponRolls = {
  test: StartTest;
  damage: (label: string, formula: string) => void;
  lethality: (label: string, target: number) => void;
};

export const RollButton = (props: Omit<ComponentProps<typeof DiceButton>, 'className'>) => (
  <DiceButton
    {...props}
    className="dg-roll"
  />
);
