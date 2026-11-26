import { useLocalize } from '@fumblevtt/sdk';
import { useState } from 'react';

import { MODIFIERS, modifiedTarget } from '../rules';
import type { Test } from './fields';

const showModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

const signed = (modifier: number) => (modifier > 0 ? `+${modifier}` : `−${-modifier}`);

export function ModifierDialog({
  test,
  onPick,
  onCancel,
}: {
  test: Test;
  onPick: (modifier: number) => void;
  onCancel: () => void;
}) {
  const t = useLocalize();
  const [custom, setCustom] = useState('');
  const customModifier = Math.trunc(Number(custom));
  const customValid = custom.trim() !== '' && Number.isFinite(customModifier);

  return (
    <dialog
      ref={showModal}
      className="dg-dialog"
      aria-labelledby="dg-dialog-title"
      onClose={onCancel}
    >
      <h2 id="dg-dialog-title">
        {test.label} ({test.base}%)
      </h2>
      <div className="dg-dialog__modifiers">
        {MODIFIERS.map((modifier) => (
          <button
            key={modifier}
            type="button"
            onClick={() => onPick(modifier)}
          >
            {signed(modifier)}%<small>={modifiedTarget(test.base, modifier)}%</small>
          </button>
        ))}
      </div>
      <form
        className="dg-dialog__custom"
        onSubmit={(event) => {
          event.preventDefault();
          if (customValid) onPick(customModifier);
        }}
      >
        <label>
          {t('dialog.customModifier')}
          <input
            type="number"
            inputMode="numeric"
            step={1}
            placeholder={t('dialog.customPlaceholder')}
            value={custom}
            onChange={(event) => setCustom(event.currentTarget.value)}
          />
        </label>
        <button
          type="button"
          onClick={onCancel}
        >
          {t('dialog.cancel')}
        </button>
        <button
          type="submit"
          disabled={!customValid}
        >
          {t('dialog.roll')}
          {customValid && ` ${modifiedTarget(test.base, customModifier)}%`}
        </button>
      </form>
    </dialog>
  );
}
