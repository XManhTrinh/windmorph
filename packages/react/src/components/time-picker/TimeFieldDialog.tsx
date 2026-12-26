'use client';

import { Time } from '@internationalized/date';
import { useState } from 'react';
import { useDraft } from '../../utils/use-draft';
import { Button } from '../button/Button';
import { PickerDialog } from '../date-picker/PickerDialog';
import { PickerDialogConfirmButton } from '../date-picker/PickerDialogConfirmButton';
import type { TimeFieldLabels } from './TimeField';
import { TimePicker, TimePickerModeToggle, type TimePickerMode } from './TimePicker';

/** Props of a {@link TimeFieldDialog}. */
export interface TimeFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Time | null;
  onCommit: (time: Time) => void;
  /** How often the app has given the field another value (`useAppChanges`). */
  appChanges: number;
  /** The field's `closeOnBack`, for the dialog. */
  closeOnBack: boolean;
  hourCycle: 12 | 24;
  labels: TimeFieldLabels;
  className: string | undefined;
}

/** Where a field with no time starts. */
const NOON = new Time(12);

/**
 * A {@link TimeField}'s picker: the time picker in its typed form first, in a dialog, editing a
 * draft that OK keeps and Cancel drops. `TimeField` loads this module with `import()` as it is
 * first needed, so a form of many fields carries none of it.
 */
export function TimeFieldDialog({
  open,
  onOpenChange,
  value,
  appChanges,
  onCommit,
  closeOnBack,
  hourCycle,
  labels,
  className,
}: TimeFieldDialogProps) {
  const [fieldDraft, setDraft] = useDraft(value, appChanges, open);
  const draft = fieldDraft ?? NOON;
  const [mode, setMode] = useState<TimePickerMode>('input');
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setMode('input');
  }
  return (
    <PickerDialog
      aria-label={labels.title}
      variant="time"
      title={labels.title}
      open={open}
      onOpenChange={onOpenChange}
      onConfirm={() => onCommit(draft)}
      closeOnBack={closeOnBack}
      fullScreen="compact"
      labels={{ close: labels.close, save: labels.save }}
      classNames={className === undefined ? {} : { panel: className }}
      modeToggleButton={<TimePickerModeToggle mode={mode} onModeChange={setMode} labels={labels} />}
      dismissButton={
        <Button variant="text" onPress={() => onOpenChange(false)}>
          {labels.cancel}
        </Button>
      }
      confirmButton={<PickerDialogConfirmButton>{labels.ok}</PickerDialogConfirmButton>}
    >
      <TimePicker
        value={draft}
        onChange={setDraft}
        mode={mode}
        onModeChange={setMode}
        hourCycle={hourCycle}
        labels={labels}
      />
    </PickerDialog>
  );
}
