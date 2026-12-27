/** TypeScript's own, written out: the test reads this file without TypeScript's library. */
type Pick<Fields, Key extends keyof Fields> = { [Name in Key]: Fields[Name] };

interface ClassNames {
  /** The icon. */
  icon?: string;
  /** The label. */
  label?: string;
  /** The ring round it, which this control doesn't have. */
  ring?: string;
}

interface Base {
  /** The style. @default "filled" */
  variant?: 'filled' | 'text';
  /** Classes for each part. */
  classNames?: Pick<ClassNames, 'icon' | 'label'>;
}

interface ActionForm extends Base {
  /** Ref to the root element: the `<button>`, or the `<a>` with `href`. */
  ref?: string;
  /** Not set: the control is a button. */
  href?: never;
}

interface LinkForm extends Base {
  /** Ref to the root `<a>` element. */
  ref?: string;
  /** Renders a link. */
  href: string;
}

/** Names the control: one of the two is required. */
type Naming =
  | {
      /** Names the control. */
      'aria-label': string;
      'aria-labelledby'?: never;
    }
  | {
      /** The id of the element that names the control. */
      'aria-labelledby': string;
      'aria-label'?: never;
    };

/** A control with an action and a link form. */
export function Control(props: (ActionForm | LinkForm) & Naming): string {
  return String(props.variant);
}
