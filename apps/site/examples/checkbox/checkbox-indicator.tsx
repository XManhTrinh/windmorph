'use client';

import { CheckboxIndicator } from '@windmorph/react';
import { useState, type KeyboardEvent } from 'react';

const REPORTS = ['Weekly report', 'Monthly summary', 'Release notes'];

/**
 * Rows that are themselves checkboxes: each row carries `role="checkbox"`, `aria-checked`,
 * the focus ring and Space, and draws M3's box with `CheckboxIndicator`, which has no input
 * and is hidden from assistive tech, so each row is announced once and is one Tab stop. In a
 * list that should be a single Tab stop, make the list a list box (`role="option"` with
 * `aria-selected`, arrow keys between rows) and draw the same indicator in each option.
 */
export function CheckboxIndicatorRows() {
  const [checked, setChecked] = useState<string[]>(['Monthly summary']);
  const toggle = (report: string) =>
    setChecked((list) =>
      list.includes(report) ? list.filter((r) => r !== report) : [...list, report],
    );
  return (
    <div role="group" aria-label="Reports" className="flex w-full max-w-xs flex-col">
      {REPORTS.map((report) => {
        const on = checked.includes(report);
        return (
          <div
            key={report}
            role="checkbox"
            aria-checked={on}
            tabIndex={0}
            onClick={() => toggle(report)}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key !== ' ') return;
              event.preventDefault();
              toggle(report);
            }}
            className="flex min-h-[56px] cursor-pointer items-center gap-4 rounded-corner-medium px-4 text-body-large text-on-surface outline-hidden select-none hover:bg-on-surface/8 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-secondary focus-visible:outline-solid"
          >
            <CheckboxIndicator checked={on} />
            {report}
          </div>
        );
      })}
    </div>
  );
}
