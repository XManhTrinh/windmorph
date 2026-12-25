import { checkboxTokenSet } from '@windmorph/react';
import type { ComponentDoc } from './doc';
import { ExampleViewer } from '../../components/example-viewer';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { SavedDefault } from '../../components/saved-default';
import { lazyExample } from '../../lib/lazy-example';

const CheckboxBasic = lazyExample('checkbox/checkbox-basic', 'CheckboxBasic');
const CheckboxIndeterminate = lazyExample(
  'checkbox/checkbox-indeterminate',
  'CheckboxIndeterminate',
);
const CheckboxStates = lazyExample('checkbox/checkbox-states', 'CheckboxStates');
const CheckboxDensityExample = lazyExample('checkbox/checkbox-density', 'CheckboxDensity');
const CheckboxIndicatorRows = lazyExample('checkbox/checkbox-indicator', 'CheckboxIndicatorRows');

/** Checkbox page body. */
export async function CheckboxBody(): Promise<ComponentDoc> {
  const [basic, indeterminate, states] = await Promise.all([
    readExampleSource('checkbox/checkbox-basic.tsx'),
    readExampleSource('checkbox/checkbox-indeterminate.tsx'),
    readExampleSource('checkbox/checkbox-states.tsx'),
  ]);
  const [basicHtml, indeterminateHtml, statesHtml] = await Promise.all([
    highlightSource(basic),
    highlightSource(indeterminate),
    highlightSource(states),
  ]);

  const densitySource = await readExampleSource('checkbox/checkbox-density.tsx');
  const densityHtml = await highlightSource(densitySource);
  const indicatorSource = await readExampleSource('checkbox/checkbox-indicator.tsx');
  const indicatorHtml = await highlightSource(indicatorSource);
  return {
    tokens: [checkboxTokenSet],
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer title="Basic" code={basic} html={basicHtml} fileName="checkbox-basic.tsx">
            <CheckboxBasic />
          </ExampleViewer>
          <ExampleViewer
            title="Indeterminate (select all)"
            code={indeterminate}
            html={indeterminateHtml}
            fileName="checkbox-indeterminate.tsx"
          >
            <CheckboxIndeterminate />
          </ExampleViewer>
          <ExampleViewer
            title="Disabled and error"
            code={states}
            html={statesHtml}
            fileName="checkbox-states.tsx"
          >
            <CheckboxStates />
          </ExampleViewer>
          <ExampleViewer
            title="Density"
            code={densitySource}
            html={densityHtml}
            fileName="checkbox-density.tsx"
          >
            <CheckboxDensityExample />
          </ExampleViewer>
          <ExampleViewer
            title="Indicator only (rows that are checkboxes)"
            code={indicatorSource}
            html={indicatorHtml}
            fileName="checkbox-indicator.tsx"
          >
            <CheckboxIndicatorRows />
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
            Checkboxes let people select any number of options from a set, or turn a single option
            on or off. Use a <InlineCode>Switch</InlineCode> for an immediate on/off setting, and a{' '}
            <InlineCode>RadioGroup</InlineCode> when only one choice in a set is allowed.
          </p>
          <p className="text-body-large text-on-surface-variant">
            A checkbox needs an accessible name — give it label <InlineCode>children</InlineCode>,
            or an <InlineCode>aria-label</InlineCode> / <InlineCode>aria-labelledby</InlineCode>{' '}
            when there is no visible text (the types enforce one).
          </p>
          <p className="text-body-large text-on-surface-variant">
            <SavedDefault name="checkbox" value="state" prop="defaultChecked" />
          </p>
        </section>
        <section className="flex flex-col gap-3">
          <h2 id="indicator-only" className="text-headline-small text-on-surface">
            Indicator only
          </h2>
          <p className="text-body-large text-on-surface-variant">
            Where a larger element is itself the checkbox, such as a row of a list in selection mode
            or a card, draw the box with <InlineCode>CheckboxIndicator</InlineCode>: the same 18px
            box, check, dash, colours, tokens and motion, with no input, no state layer and nothing
            for assistive tech. The element around it carries the role (
            <InlineCode>role=&quot;checkbox&quot;</InlineCode> with{' '}
            <InlineCode>aria-checked</InlineCode>, or{' '}
            <InlineCode>role=&quot;option&quot;</InlineCode> with{' '}
            <InlineCode>aria-selected</InlineCode> in a list box), its name, its keys, its focus
            ring and its state layer, as Compose&apos;s passive{' '}
            <InlineCode>Checkbox(onCheckedChange = null)</InlineCode> inside a toggleable row.
            Wherever people check the box itself, use <InlineCode>Checkbox</InlineCode>.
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
              Uses Compose&apos;s <strong>M3 styling</strong> (
              <InlineCode>isCheckboxStylingFixEnabled = true</InlineCode>), which Compose itself
              defaults to off (keeping M2 styling): an 18px box with 2px corners and a 2px outline.
              The outline is <InlineCode>on-surface-variant</InlineCode>, darkening to{' '}
              <InlineCode>on-surface</InlineCode> on hover, focus and press; a checked or
              indeterminate box has no outline, so an invalid one is a plain{' '}
              <InlineCode>error</InlineCode> fill.
            </li>
            <li>
              Motion: the check draws on the default spatial spring and snaps away 100ms after
              unchecking; the box fills on default effects and empties on fast effects.
            </li>
            <li>
              <strong>Deviation:</strong> Compose morphs the check into the indeterminate dash, but
              CSS can&apos;t animate a path shape in Safari, so the dash draws on its own.
            </li>
            <li>
              Error uses the <InlineCode>error</InlineCode> / <InlineCode>on-error</InlineCode>{' '}
              roles; disabled-checked is <InlineCode>on-surface</InlineCode> at 38% with a{' '}
              <InlineCode>surface</InlineCode> check.
            </li>
            <li>
              <InlineCode>controlPlacement=&quot;end&quot;</InlineCode> puts the box after its
              label, the label filling the row, as a settings row&apos;s; the whole row stays the
              label, so a press anywhere on it toggles the box.
            </li>
            <li>
              <InlineCode>CheckboxIndicator</InlineCode> takes <InlineCode>checked</InlineCode>,{' '}
              <InlineCode>indeterminate</InlineCode> (which wins), <InlineCode>disabled</InlineCode>{' '}
              and <InlineCode>invalid</InlineCode>, with <InlineCode>classNames.box</InlineCode> and{' '}
              <InlineCode>classNames.icon</InlineCode> as a checkbox&apos;s. React Aria&apos;s{' '}
              <InlineCode>excludeFromTabOrder</InlineCode> isn&apos;t passed through: a checkbox
              that isn&apos;t a tab stop of its own belongs inside a control that is the checkbox,
              which draws the indicator instead.
            </li>
            <li>
              <strong>No CheckboxGroup</strong> yet (Compose has none); a fieldset of checkboxes
              with a shared <InlineCode>name</InlineCode> covers forms.
            </li>
          </ul>
        </section>
      </>
    ),
  };
}
