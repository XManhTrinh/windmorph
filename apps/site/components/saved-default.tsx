import { InlineCode } from './inline-code';

export interface SavedDefaultProps {
  /** What the page calls the component. @default "field" */
  name?: string;
  /** What it holds. @default "value" */
  value?: string;
  /** The prop that gives it one from the start. @default "defaultValue" */
  prop?: string;
}

/**
 * What a field does with the default a save brings. Every field of the library follows its form in
 * the same way, so their pages say it in the same words.
 */
export function SavedDefault({
  name = 'field',
  value = 'value',
  prop = 'defaultValue',
}: SavedDefaultProps) {
  return (
    <>
      In a <InlineCode>&lt;form action&gt;</InlineCode>, give the {name} the saved {value} as its{' '}
      <InlineCode>{prop}</InlineCode>, as you would an input: once the action is done, it shows and
      sends that {value}, and a Reset button goes back to it. The same holds when you save and reset
      the form yourself: set the new <InlineCode>{prop}</InlineCode> and call{' '}
      <InlineCode>form.reset()</InlineCode>, in either order.
    </>
  );
}
