import { datePickerTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { SavedDefault } from '../../components/saved-default';
import { lazyExample } from '../../lib/lazy-example';

const DateFieldExample = lazyExample('date-picker/date-field', 'DateFieldExample');
const DatePickerBasic = lazyExample('date-picker/date-picker-basic', 'DatePickerBasic');
const DateRangeExample = lazyExample('date-picker/date-range', 'DateRangeExample');
const DateInput = lazyExample('date-picker/date-input', 'DateInput');
const DateRangeModal = lazyExample('date-picker/date-range-modal', 'DateRangeModal');
const DatePickerModal = lazyExample('date-picker/date-picker-modal', 'DatePickerModal');
const DatePickerSave = lazyExample('date-picker/date-picker-save', 'DatePickerSave');
const DatePickerDensityExample = lazyExample(
  'date-picker/date-picker-density',
  'DatePickerDensity',
);

const c = 'text-on-surface';

/** Date picker page body. */
export async function DatePickerBody(): Promise<ComponentDoc> {
  const [basic, range, docked, datePickerModal, dateRangeModal, dateInput] = await Promise.all([
    readExampleSource('date-picker/date-picker-basic.tsx'),
    readExampleSource('date-picker/date-range.tsx'),
    readExampleSource('date-picker/date-field.tsx'),
    readExampleSource('date-picker/date-picker-modal.tsx'),
    readExampleSource('date-picker/date-range-modal.tsx'),
    readExampleSource('date-picker/date-input.tsx'),
  ]);
  const [basicHtml, rangeHtml, dockedHtml, datePickerModalHtml, dateRangeModalHtml, dateInputHtml] =
    await Promise.all([
      highlightSource(basic),
      highlightSource(range),
      highlightSource(docked),
      highlightSource(datePickerModal),
      highlightSource(dateRangeModal),
      highlightSource(dateInput),
    ]);

  const saveSource = await readExampleSource('date-picker/date-picker-save.tsx');
  const saveHtml = await highlightSource(saveSource);
  const densitySource = await readExampleSource('date-picker/date-picker-density.tsx');
  const densityHtml = await highlightSource(densitySource);
  return {
    tokens: [datePickerTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="Docked date picker"
            code={docked}
            html={dockedHtml}
            fileName="date-field.tsx"
            tabbed
          >
            <DateFieldExample />
          </ExampleViewer>
          <ExampleViewer
            title="Modal date picker"
            code={datePickerModal}
            html={datePickerModalHtml}
            fileName="date-picker-modal.tsx"
          >
            <DatePickerModal />
          </ExampleViewer>
          <ExampleViewer
            title="Date picker"
            code={basic}
            html={basicHtml}
            fileName="date-picker-basic.tsx"
            tabbed
          >
            <DatePickerBasic />
          </ExampleViewer>
          <ExampleViewer
            title="Date range picker"
            code={range}
            html={rangeHtml}
            fileName="date-range.tsx"
            tabbed
          >
            <DateRangeExample />
          </ExampleViewer>
          <ExampleViewer
            title="Modal date range picker"
            code={dateRangeModal}
            html={dateRangeModalHtml}
            fileName="date-range-modal.tsx"
          >
            <DateRangeModal />
          </ExampleViewer>
          <ExampleViewer
            title="Modal date input"
            code={dateInput}
            html={dateInputHtml}
            fileName="date-input.tsx"
          >
            <DateInput />
          </ExampleViewer>
          <ExampleViewer
            title="Typed, beside your own Save"
            code={saveSource}
            html={saveHtml}
            fileName="date-picker-save.tsx"
          >
            <DatePickerSave />
          </ExampleViewer>
          <ExampleViewer
            title="Density: the typed field"
            code={densitySource}
            html={densityHtml}
            fileName="date-picker-density.tsx"
          >
            <DatePickerDensityExample />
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
            Date pickers let someone choose a date, or a range of dates. M3 has three variants: the{' '}
            <strong className={c}>docked date picker</strong> (<InlineCode>DateField</InlineCode>),
            a date field with a calendar just below it on medium and larger windows (on compact ones
            it opens the modal picker full screen); the{' '}
            <strong className={c}>modal date picker</strong> (<InlineCode>DatePicker</InlineCode> or{' '}
            <InlineCode>DateRangePicker</InlineCode> in a <InlineCode>PickerDialog</InlineCode>),
            full screen on compact windows; and the <strong className={c}>modal date input</strong>,
            the modal picker&apos;s typed mode behind its edit button.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Values are <InlineCode>@internationalized/date</InlineCode>{' '}
            <InlineCode>CalendarDate</InlineCode>s (a <InlineCode>{'{ start, end }'}</InlineCode>{' '}
            pair for a range). Each is controlled (<InlineCode>value</InlineCode> /{' '}
            <InlineCode>onChange</InlineCode>) or uncontrolled (
            <InlineCode>defaultValue</InlineCode>
            ), and words are localised through the <InlineCode>labels</InlineCode> prop. For a date
            far in the past or future, such as a date of birth, prefer the docked picker or the
            typed input to paging the calendar. For the person&apos;s own date of birth, give a{' '}
            <InlineCode>DateField</InlineCode>{' '}
            <InlineCode>autoComplete=&quot;bday&quot;</InlineCode>: the browser can fill it in, and
            the field states its purpose (WCAG 1.3.5). A date the browser fills in is read at once,
            through the same checks as a typed one, and <InlineCode>onChange</InlineCode> is called
            with it; it&apos;s <InlineCode>&quot;off&quot;</InlineCode> by default, since any other
            date shouldn&apos;t be offered the person&apos;s earlier entries. The typed input is
            titled &quot;Enter date&quot; (&quot;Enter dates&quot; for a range), as the M3 modal
            date input is; <InlineCode>labels.inputTitle</InlineCode> words it for the task.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A typed date adds the locale&apos;s separators as it&apos;s typed, after the day and the
            month in the locale&apos;s order, or <InlineCode>dateOrder</InlineCode>&apos;s, as
            Material&apos;s own date input does: a phone&apos;s number keypad may have no
            &quot;/&quot;, and digits alone make the date (&quot;27111991&quot; is 27/11/1991). The
            rest of the format stays after the digits in the placeholder&apos;s colour (type 27 and
            see &quot;27/&quot; followed by &quot;MM/YYYY&quot;), hidden from screen readers, which
            read the format in the field&apos;s description. Backspace goes back over a separator, a
            slash, dot, comma, dash or space typed between the parts still works, and a part
            corrected in the middle changes alone, with the caret where it is. The date is written
            in full on Enter or when the field loses focus.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A year-first date (2030-12-31), typed or pasted, is read as that in every locale, and so
            are eight digits alone (20301231) when the field&apos;s own order would give them a year
            outside <InlineCode>yearRange</InlineCode>. Words around a date with a four-digit year
            are left out (&quot;Tue, 03/05/2030&quot;), and so is a time after the date
            (&quot;3/5/2026, 10:30 AM&quot;); &quot;2030年3月5日&quot; is read too. A date that
            can&apos;t be read as it&apos;s written, such as &quot;Mar 5, 2026&quot; or a day-first
            one in a year-first field, stays as it is with the format error, and is never stored as
            another date. A year is typed with four digits, from 1000 on, or its last two
            (&quot;3/5/30&quot;). Digits of any script are read.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A <InlineCode>DateField</InlineCode> holds no date its text refuses: a typed date before{' '}
            <InlineCode>min</InlineCode>, after <InlineCode>max</InlineCode>, turned away by{' '}
            <InlineCode>isDateUnavailable</InlineCode>, or not a date at all shows its error and
            calls <InlineCode>onChange(null)</InlineCode>, as a cleared field does, so a form never
            sends the earlier date. The typed text stays for the person to correct. That{' '}
            <InlineCode>null</InlineCode> also means &quot;cleared&quot; and is not sent when the
            field held no date, so <InlineCode>onInvalidChange(invalid, reason)</InlineCode> tells
            the app whether the text is refused (<InlineCode>format</InlineCode>,{' '}
            <InlineCode>outOfRange</InlineCode> or <InlineCode>unavailable</InlineCode>) or valid
            again, for an optional date too. A <InlineCode>{'{hint}'}</InlineCode> in{' '}
            <InlineCode>labels.invalidDate</InlineCode> (or{' '}
            <InlineCode>labels.invalidTime</InlineCode> of a <InlineCode>TimeField</InlineCode>) is
            replaced by the format, in your own words too. A typed date the limits refused is read
            again as they change, in the pickers too: once they let it, it&apos;s taken, through{' '}
            <InlineCode>onChange</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Resetting the form a <InlineCode>DateField</InlineCode> is in takes it back to its{' '}
            <InlineCode>defaultValue</InlineCode>, or empties one without, through{' '}
            <InlineCode>onChange</InlineCode>, and clears the error. <SavedDefault value="date" /> A
            controlled one keeps its value, as a controlled input does, also when React resets a
            form after its action: to empty it, set the value yourself.
          </p>
          <p className="text-body-large text-on-surface-variant">
            To clear a refused text from the app, give the field a new <InlineCode>key</InlineCode>:
            its value is already <InlineCode>null</InlineCode>, so setting{' '}
            <InlineCode>null</InlineCode> changes nothing. A date you give it outside{' '}
            <InlineCode>min</InlineCode> and <InlineCode>max</InlineCode> stays until the person
            edits it.
          </p>
          <p className="text-body-large text-on-surface-variant">
            In a <InlineCode>PickerDialog</InlineCode>, Enter in a typed date, the full-screen Save
            and a <InlineCode>PickerDialogConfirmButton</InlineCode> don&apos;t confirm while the
            field shows a text it refuses, or was cleared while the picker still has a date: the
            dialog stays open, with the error shown and the field focused. The{' '}
            <InlineCode>onChange</InlineCode> of <InlineCode>DatePicker</InlineCode> and{' '}
            <InlineCode>DateRangePicker</InlineCode> only gives dates, so a confirm button of your
            own still saves the last one: use <InlineCode>PickerDialogConfirmButton</InlineCode> in
            a dialog, and <InlineCode>onInvalidChange</InlineCode> for a Save on the page.{' '}
            <InlineCode>DateField</InlineCode>&apos;s own full-screen picker saves a cleared date as{' '}
            <InlineCode>null</InlineCode>. A range typed past an unavailable day is refused, as the
            calendar stops at it.
          </p>
          <p className="text-body-large text-on-surface-variant">
            <InlineCode>DatePicker</InlineCode> and <InlineCode>DateRangePicker</InlineCode> take
            the same <InlineCode>onInvalidChange(invalid, reason)</InlineCode> as{' '}
            <InlineCode>DateField</InlineCode>, for a typed date beside a Save of your own. They
            keep their date when a field is emptied, so an emptied field shows the format error and
            is refused too, as <InlineCode>format</InlineCode>. A range is refused while either of
            its fields is, with the start&apos;s reason, or else the end&apos;s; typing the other
            end leaves the refused text as it is. Switching to the calendar drops the refused text,
            and the picker is valid again. A refused field or picker that leaves the page, with its
            dialog or for a new <InlineCode>key</InlineCode>, is valid for the app too, so a Save
            never waits for one that isn&apos;t there. A <InlineCode>DateField</InlineCode> made{' '}
            <InlineCode>disabled</InlineCode> or <InlineCode>readOnly</InlineCode> calls{' '}
            <InlineCode>false</InlineCode>, and <InlineCode>true</InlineCode> again once it can be
            edited, if it&apos;s still refused. A typed date is read as the focus leaves its field,
            which a screen reader&apos;s click doesn&apos;t make it do, so a Save of your own takes
            the focus before it reads the date, as in the example above.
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
              360px wide with Compose&apos;s header, 56px month row, weekday row and six 48px week
              rows (the height is kept at six). Days are 40px circles: selected{' '}
              <InlineCode>primary</InlineCode> / <InlineCode>on-primary</InlineCode>, today a 1px{' '}
              <InlineCode>primary</InlineCode> outline, disabled at 38%.
            </li>
            <li>
              The modal picker pages months with the arrows, a horizontal swipe or the keyboard, and
              each month slides in from its side (a fade with reduced motion). A swipe counts
              anywhere over the month row, the weekday row and the six weeks, and in the full-screen
              picker a phone opens, anywhere below the header; a vertical drag still scrolls, a tap
              still picks a day, and two fingers zoom the page. The range picker scrolls a vertical
              list of months, each under a <InlineCode>title-small</InlineCode> subhead;{' '}
              <InlineCode>monthLayout=&quot;paged&quot;</InlineCode> pages it instead.
            </li>
            <li>
              In a range, the ends are filled and the days between sit on a 40px{' '}
              <InlineCode>secondary-container</InlineCode> band drawn as cell background gradients,
              so nothing is positioned (it mirrors in RTL).
            </li>
            <li>
              The docked calendar is a <InlineCode>surface-container-high</InlineCode> panel with
              16px corners at level 3, with a month menu and a year menu, each between its own
              previous / next buttons, the days of the months around in{' '}
              <InlineCode>on-surface-variant</InlineCode>, and Cancel / OK. On compact windows
              (below 600px) the calendar button opens the modal picker full screen instead, as M3
              recommends: the 360px panel doesn&apos;t fit a phone.
            </li>
            <li>
              Dates are written the locale&apos;s way (the order of the parts, the month and day
              names, the first day of the week): the nearest <InlineCode>LocaleProvider</InlineCode>
              &apos;s, or the browser&apos;s language without one, which may not be the page&apos;s.
              The typed date&apos;s order can be set apart from the language with{' '}
              <InlineCode>dateOrder</InlineCode> (
              <InlineCode>&quot;day-month-year&quot;</InlineCode>,{' '}
              <InlineCode>&quot;month-day-year&quot;</InlineCode> or{' '}
              <InlineCode>&quot;year-month-day&quot;</InlineCode>), on a field or for the whole app
              on the <InlineCode>LocaleProvider</InlineCode>: the hint, the placeholder, the typed
              text and what a form submits follow it, with the locale&apos;s separators, and the
              calendar keeps the locale&apos;s words.
            </li>
            <li>
              Every picker uses the Gregorian calendar, in locales with another one too (Thai,
              Persian, Afghan Pashto, or a locale asking for one with{' '}
              <InlineCode>-u-ca-</InlineCode>), as the typed date and its{' '}
              <InlineCode>CalendarDate</InlineCode> do; the month and day names, the digits and the
              first day of the week stay the locale&apos;s. A <InlineCode>value</InlineCode>,{' '}
              <InlineCode>min</InlineCode> or <InlineCode>max</InlineCode> in another calendar is
              converted, and <InlineCode>onChange</InlineCode> always gives Gregorian dates.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
