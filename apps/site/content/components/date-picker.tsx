import { datePickerTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const DateFieldExample = lazyExample('date-picker/date-field', 'DateFieldExample');
const DatePickerBasic = lazyExample('date-picker/date-picker-basic', 'DatePickerBasic');
const DateRangeExample = lazyExample('date-picker/date-range', 'DateRangeExample');
const DateInput = lazyExample('date-picker/date-input', 'DateInput');
const DateRangeModal = lazyExample('date-picker/date-range-modal', 'DateRangeModal');
const DatePickerModal = lazyExample('date-picker/date-picker-modal', 'DatePickerModal');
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
            slash, dot, comma, dash or space typed between the parts still works, the caret stays
            where it is when a part in the middle is corrected, and the year takes four digits. The
            date is written in full on Enter or when the field loses focus.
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
            replaced by the format, in your own words too.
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
              picker a phone opens, anywhere below the header; a vertical drag still scrolls and a
              tap still picks a day. The range picker scrolls a vertical list of months, each under
              a <InlineCode>title-small</InlineCode> subhead;{' '}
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
          </ul>
        </section>
      </>
    ),
  };
}
