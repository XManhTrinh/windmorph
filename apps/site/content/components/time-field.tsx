import type { ComponentDoc } from './doc';
import { InlineCode } from '../../components/inline-code';
import { SavedDefault } from '../../components/saved-default';
import { exampleSection } from './example-list';

const TEXT = 'text-body-large text-on-surface-variant';
const LIST = `flex flex-col gap-2 ps-5 ${TEXT} [&>li]:list-disc`;
const HEADING = 'text-headline-small text-on-surface';
const SECTION = 'flex flex-col gap-3';

/** TimeField page body: examples, when to use it and how it reads what's typed. */
export async function TimeFieldBody(): Promise<ComponentDoc> {
  const overview = await exampleSection([
    {
      title: 'Typing, and a 24-hour clock',
      file: 'time-field/time-field-formats',
      name: 'TimeFieldFormats',
    },
    {
      title: 'Controlled, with limits',
      file: 'time-field/time-field-schedule',
      name: 'TimeFieldSchedule',
    },
    {
      title: 'Optional, beside a Save',
      file: 'time-field/time-field-optional',
      name: 'TimeFieldOptional',
    },
    {
      title: 'Docked: a list of times under the field',
      file: 'time-field/time-field-docked',
      name: 'TimeFieldDocked',
    },
  ]);
  return {
    overview,
    guidelines: (
      <>
        <section className={SECTION}>
          <h2 id="purpose" className={HEADING}>
            Purpose
          </h2>
          <p className={TEXT}>
            The time sibling of DateField, for forms that hold many times, such as a weekly
            schedule: one compact field per time that takes what people type, with the TimePicker a
            press away. For a single, deliberate choice, a TimePicker in a PickerDialog alone suits.
          </p>
        </section>
        <section className={SECTION}>
          <h2 id="behaviour" className={HEADING}>
            Behaviour
          </h2>
          <ul className={LIST}>
            <li>
              It reads 9, 930, 0930, 9:30, 9.30, 9h30, 21:30, 9pm and 9:30 pm, and times as the
              locale writes them (15 h 30 in Canadian French), with digits of any script and the
              locale&apos;s day periods, and normalizes them on blur and Enter.
            </li>
            <li>
              The 12- or 24-hour clock is the locale&apos;s: the nearest{' '}
              <InlineCode>LocaleProvider</InlineCode>&apos;s, or the browser&apos;s language without
              one, which may not be the page&apos;s. <InlineCode>hourCycle</InlineCode> sets it for
              one field.
            </li>
            <li>
              It holds no time its text refuses: text it can&apos;t read, or a time before{' '}
              <InlineCode>min</InlineCode> or after <InlineCode>max</InlineCode>, stays as typed for
              the person to correct, with an inline error, and a field that held a time calls{' '}
              <InlineCode>onChange(null)</InlineCode>, as a cleared one does, so a form never sends
              the earlier time. <InlineCode>9:3</InlineCode> is refused: it could mean 9:03 or 9:30.
              To clear a refused text from the app, give the field a new{' '}
              <InlineCode>key</InlineCode>.
            </li>
            <li>
              <InlineCode>onChange(null)</InlineCode> also means &quot;cleared&quot;, and isn&apos;t
              called when the field held no time.{' '}
              <InlineCode>onInvalidChange(invalid, reason)</InlineCode> tells the app that the text
              is refused (<InlineCode>format</InlineCode> or <InlineCode>outOfRange</InlineCode>) or
              valid again, so an optional time can hold a form back too. In a{' '}
              <InlineCode>PickerDialog</InlineCode>, its Save and{' '}
              <InlineCode>PickerDialogConfirmButton</InlineCode> wait by themselves; a Save of your
              own takes the focus before it reads the time, since the text is read as the focus
              leaves the field, which a screen reader&apos;s click doesn&apos;t make it do. A
              refused field that leaves the page is valid for the app as well. One made{' '}
              <InlineCode>disabled</InlineCode> or <InlineCode>readOnly</InlineCode> calls{' '}
              <InlineCode>false</InlineCode>, and <InlineCode>true</InlineCode> again once it can be
              edited, if it&apos;s still refused. A time out of range is read again when{' '}
              <InlineCode>min</InlineCode> or <InlineCode>max</InlineCode> changes:
              &quot;closes&quot; typed before &quot;opens&quot; is put right is then taken, through{' '}
              <InlineCode>onChange</InlineCode>.
            </li>
            <li>
              Resetting the form it&apos;s in takes it back to its{' '}
              <InlineCode>defaultValue</InlineCode>, or empties one without, and clears the error.{' '}
              <SavedDefault value="time" /> A controlled one keeps its value, as a controlled input
              does, also when React resets a form after its action.
            </li>
            <li>
              <InlineCode>value</InlineCode> is a <InlineCode>Time</InlineCode> or{' '}
              <InlineCode>null</InlineCode>. <InlineCode>Time</InlineCode> and{' '}
              <InlineCode>parseTime</InlineCode> are exported, so an app needs no date library.
            </li>
            <li>
              The picker opens from the clock, is full screen below 600px, and loads on demand, so a
              form of many fields carries none of it.
            </li>
            <li>
              With <InlineCode>presentation=&quot;docked&quot;</InlineCode> the clock opens a list
              of times under the field instead, on windows 600px wide or more: every half hour, or
              every <InlineCode>step</InlineCode> minutes, within <InlineCode>min</InlineCode> and{' '}
              <InlineCode>max</InlineCode>. It opens on the field&apos;s time, a press picks a time
              and closes it, and any other time can still be typed. Narrower windows keep the
              dialog. M3 has no docked time picker; this is the library&apos;s own.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <section className={SECTION}>
        <h2 id="theming-and-tokens" className={HEADING}>
          Theming &amp; tokens
        </h2>
        <p className={TEXT}>
          It has no tokens of its own: M3 has no time field, so the field and button take the text
          field&apos;s and icon button&apos;s tokens, and the docked list the menu&apos;s.
        </p>
      </section>
    ),
  };
}
