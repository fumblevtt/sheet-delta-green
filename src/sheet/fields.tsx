import type { MouseEvent, ReactNode } from 'react';
import { type SheetProps, useLocalize } from '@fumblevtt/sdk';
import type { DeltaGreenSheetData } from '../schema';
import { DiceIcon } from './DiceIcon';

export type SectionProps = {
  data: DeltaGreenSheetData;
  onChange: SheetProps<DeltaGreenSheetData>['onChange'];
  readOnly: boolean;
};

/** A percentile test the player started; `onFail` marks the failure on the sheet. */
export type Test = {
  label: string;
  base: number;
  onFail?: (data: DeltaGreenSheetData) => DeltaGreenSheetData;
};

/** Shift+click asks for a modifier first. */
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
  /** Defaults to a string caption. */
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

type InputProps<T> = {
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
  label?: string;
};

export function TextInput({ value, onChange, disabled, label }: InputProps<string>) {
  return (
    <input
      type="text"
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}

export function TextArea({ value, onChange, disabled, label }: InputProps<string>) {
  return (
    <textarea
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}

export function NumberInput({
  value,
  onChange,
  disabled,
  label,
  max = 99,
}: InputProps<number> & { max?: number }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => {
        const parsed = Math.trunc(Number(event.currentTarget.value));
        onChange(Number.isFinite(parsed) ? Math.min(max, Math.max(0, parsed)) : 0);
      }}
    />
  );
}

export function CheckBox({ value, onChange, disabled, label }: InputProps<boolean>) {
  return (
    <input
      type="checkbox"
      className="dg-box"
      checked={value}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => onChange(event.currentTarget.checked)}
    />
  );
}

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

export function RollButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className="dg-roll"
      disabled={disabled}
      title={label}
      onClick={onClick}
    >
      <span className="dg-sr-only">{label}</span>
      <DiceIcon />
    </button>
  );
}
