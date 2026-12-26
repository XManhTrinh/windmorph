import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const PickerDialogDate = lazyExample('picker-dialog/picker-dialog-date', 'PickerDialogDate');
const PickerDialogTime = lazyExample('picker-dialog/picker-dialog-time', 'PickerDialogTime');
const PickerDialogFullScreen = lazyExample(
  'picker-dialog/picker-dialog-full-screen',
  'PickerDialogFullScreen',
);

/** Picker dialog page body. */
export async function PickerDialogBody(): Promise<ComponentDoc> {
  const [date, time, fullScreen] = await Promise.all([
    readExampleSource('picker-dialog/picker-dialog-date.tsx'),
    readExampleSource('picker-dialog/picker-dialog-time.tsx'),
    readExampleSource('picker-dialog/picker-dialog-full-screen.tsx'),
  ]);
  const [dateHtml, timeHtml, fullScreenHtml] = await Promise.all([
    highlightSource(date),
    highlightSource(time),
    highlightSource(fullScreen),
  ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Date dialog"
            code={date}
            html={dateHtml}
            fileName="picker-dialog-date.tsx"
          >
            <PickerDialogDate />
          </ExampleViewer>
          <ExampleViewer
            title="Time dialog with mode toggle"
            code={time}
            html={timeHtml}
            fileName="picker-dialog-time.tsx"
          >
            <PickerDialogTime />
          </ExampleViewer>
          <ExampleViewer
            title="Full screen"
            code={fullScreen}
            html={fullScreenHtml}
            fileName="picker-dialog-full-screen.tsx"
          >
            <PickerDialogFullScreen />
          </ExampleViewer>
        </section>
      </>
    ),
    guidelines: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="purpose" className="text-headline-small text-on-surface">
            Purpose
          </h2>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>PickerDialog</InlineCode> is the modal form of a date or time picker: it
            puts a <InlineCode>DatePicker</InlineCode>, <InlineCode>DateRangePicker</InlineCode> or{' '}
            <InlineCode>TimePicker</InlineCode> on a dialog surface with confirm and dismiss
            actions. Use it when a picker should interrupt the task; render the picker inline when
            it should sit in the layout.
          </p>
          <p className="text-body-large text-on-surface-variant">
            It is controlled with <InlineCode>open</InlineCode> /{' '}
            <InlineCode>onOpenChange</InlineCode> (or uncontrolled with{' '}
            <InlineCode>defaultOpen</InlineCode>). The common pattern is to edit a draft value and
            apply it in <InlineCode>onConfirm</InlineCode>, so cancelling leaves the committed value
            untouched. Put a <InlineCode>PickerDialogConfirmButton</InlineCode> in{' '}
            <InlineCode>confirmButton</InlineCode>: it calls <InlineCode>onConfirm</InlineCode> and
            closes the dialog, so it needs no <InlineCode>onPress</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            On compact windows M3 recommends a full-screen date picker:{' '}
            <InlineCode>fullScreen=&quot;compact&quot;</InlineCode> (below 600px) or{' '}
            <InlineCode>&quot;always&quot;</InlineCode> fills the window and puts a close (x) button
            and a Save button, which calls <InlineCode>onConfirm</InlineCode>, at the top instead of
            the actions. Without <InlineCode>onConfirm</InlineCode>, the{' '}
            <InlineCode>confirmButton</InlineCode> takes Save&apos;s place. Save is never disabled,
            even if your <InlineCode>confirmButton</InlineCode> is, so{' '}
            <InlineCode>onConfirm</InlineCode> can be called with nothing picked yet: check the
            draft before you save it.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>PickerDialogConfirmButton</InlineCode>, Save and Enter read what is typed
            first, and wait for a date or time the picker refuses, or an hour such as 25: the dialog
            stays open, with the error shown and the field focused. A field that is disabled or
            read-only holds nothing back. A range with only its start picked ends on the focused
            day, as it does when the person presses outside the calendar. A plain{' '}
            <InlineCode>Button</InlineCode> that saves by itself doesn&apos;t. A screen reader can
            press it while the focus is still in the field, before the date is read, and it would
            save the date from before.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>onConfirm</InlineCode> runs once for each opening, also on a double press.
            If you keep the dialog open (<InlineCode>open</InlineCode> stays{' '}
            <InlineCode>true</InlineCode>), it can run again half a second later, and an async one
            once it&apos;s done.
          </p>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="differences-from-compose" className="text-headline-small text-on-surface">
            Differences from Compose
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              One component covers Compose&apos;s <InlineCode>DatePickerDialog</InlineCode> and{' '}
              <InlineCode>TimePickerDialog</InlineCode> through <InlineCode>variant</InlineCode>:{' '}
              <InlineCode>date</InlineCode> holds the picker edge to edge with the actions below;{' '}
              <InlineCode>time</InlineCode> pads the content 24px and shows a{' '}
              <InlineCode>label-medium</InlineCode> title.
            </li>
            <li>
              The panel is <InlineCode>surface-container-high</InlineCode> with 28px corners at
              elevation 3, on the dialog&apos;s scrim and motion. Date actions sit 8px apart with
              8px below and 6px from the end; the time variant puts the mode toggle at the start of
              the actions row.
            </li>
            <li>
              Full screen follows the M3 full-screen dialog, as <InlineCode>Dialog</InlineCode>{' '}
              does: the panel fills the window on <InlineCode>surface-container-high</InlineCode>{' '}
              (the date picker&apos;s container colour) with no corners or elevation, under a 56px
              row holding the close button and Save; the range picker&apos;s month list fills the
              height.
            </li>
            <li>
              In a window too short for the whole dialog, or with large text, the picker scrolls
              between the title and the actions, which stay in view.
            </li>
            <li>
              <InlineCode>children</InlineCode> may be a function of{' '}
              <InlineCode>{'{ close }'}</InlineCode>, so a confirm action can apply its value and
              close in one place.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
