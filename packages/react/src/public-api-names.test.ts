// @vitest-environment node
import type ts from 'typescript';
import { exportedComponents } from '../test/exported-components';

/**
 * The public props follow the library's naming conventions (docs/architecture.md §9, "API
 * naming round", 2026-10-17). Read with the TypeScript checker, so props a component inherits
 * from React Aria or React Stately count too, not only the ones its file names:
 *
 * - no React Aria state or option names (`is*`, `allows*`, `should*`, `disallow*`, the
 *   deprecated `validationState`, `excludeFromTabOrder`);
 * - none of the names this library replaced (`strings`, `minValue`, `dismissable`…);
 * - multi-word enum values are hyphenated (`'bottom-start'`), never spaced (`'bottom start'`);
 * - every component takes `className`, `style` and `ref`, and every one but an overlay that
 *   only exists while open takes `id`;
 * - every component with an element of its own takes that element's DOM attributes too
 *   (`data-*`, `aria-*`, global attributes, events; 2026-10-17), checked through three that
 *   stand for the groups: `aria-hidden`, `title` and `onPointerEnter`.
 */

/** React Aria's naming, which the library's props don't use. */
const ARIA_NAME = /^(?:is|allows|should|disallow)[A-Z]|^(?:validationState|excludeFromTabOrder)$/;

/** Names that match `ARIA_NAME` on purpose, with the reason. */
const ARIA_NAME_ALLOWED: Record<string, string> = {
  isDateUnavailable:
    'A predicate function, not a state flag, named as React Aria and Ark name it (architecture §9).',
};

/** Names the library replaced (2026-10-17), with what replaced them. None may come back. */
const REMOVED: Record<string, string> = {
  strings: 'labels',
  minValue: 'min',
  maxValue: 'max',
  dismissable: 'closedBy',
  keyboardDismissDisabled: 'closedBy',
  quick: 'instant',
  showValueLabel: 'valueLabel',
  showHeader: 'header',
  showModeToggle: 'modeToggle',
  showCharacterCount: 'counter',
  iconPosition: 'iconPlacement',
  fabPosition: 'fabPlacement',
  startIcon: 'leadingIcon',
  endIcon: 'trailingIcon',
  closeLabel: 'labels.close',
  menuLabel: 'labels.menu',
  elementType: 'as',
  selectedKey: 'value',
  defaultSelectedKey: 'defaultValue',
  initialExpanded: 'defaultExpanded',
  initialVisible: 'defaultVisible',
};

/** Names removed from some components only: component → name → replacement. */
const REMOVED_ON: Record<string, Record<string, string>> = {
  Checkbox: {
    selected: 'checked',
    defaultSelected: 'defaultChecked',
    onSelectedChange: 'onCheckedChange',
  },
  Switch: {
    selected: 'checked',
    defaultSelected: 'defaultChecked',
    onSelectedChange: 'onCheckedChange',
    selectedIcon: 'checkedIcon',
    unselectedIcon: 'uncheckedIcon',
  },
  // Escape always closes a menu, a select or an autocomplete's list. `List` takes
  // `escapeKeyBehavior` (2026-12-10): in a dialog, its default of clearing the selection took
  // the first Escape.
  Menu: { escapeKeyBehavior: 'nothing: Escape always closes' },
  Select: {
    onSelectionChange: 'onChange',
    escapeKeyBehavior: 'nothing: Escape always closes',
  },
  Autocomplete: {
    onSelectionChange: 'onChange',
    escapeKeyBehavior: 'nothing: Escape always closes',
  },
  Tabs: { onSelectionChange: 'onChange' },
};

/**
 * Names replaced in 0.2.9 for the library's consistent ones (docs/architecture.md §9,
 * "Consistent names"), kept as deprecated aliases until a later minor release: component →
 * old name → new name. Each stays beside its replacement, marked `@deprecated`.
 */
const DEPRECATED_ON: Record<string, Record<string, string>> = {
  Carousel: { heroAlignment: 'heroAlign' },
  ListItem: { verticalAlignment: 'verticalAlign' },
  NavigationRail: { itemAlignment: 'itemAlign' },
  NavigationBarItem: { selected: 'current', selectedIcon: 'currentIcon' },
  NavigationRailItem: { selected: 'current', selectedIcon: 'currentIcon' },
  Snackbar: { onDismiss: 'onClose' },
  TooltipTrigger: { delay: 'openDelay' },
  RichTooltipTrigger: { delay: 'openDelay' },
  SubmenuTrigger: { delay: 'openDelay' },
};

/** Components with no element of their own, so no `className`, `style`, `ref` or `id`. */
const NO_ROOT: Record<string, string> = {
  ContextMenuTrigger:
    'Wraps the area it gives a context menu; the area and the menu take the props.',
  DialogTrigger: 'Pairs a trigger with its dialog; both take their own props.',
  MenuTrigger: 'Pairs a trigger with its menu; both take their own props.',
  RichTooltipTrigger: 'Pairs a trigger with its tooltip; both take their own props.',
  SheetTrigger: 'Pairs a trigger with its sheet; both take their own props.',
  TooltipTrigger: 'Pairs a trigger with its tooltip; both take their own props.',
  DomDirectionLocale: 'A render prop that hands its child a ref; it renders no element.',
  NextRouterProvider: 'Context only: has next/link draw the links of the components below it.',
  LabelsProvider: 'Context only: sets the words of the components below it.',
  LinkProvider: 'Context only: sets what draws the links of the components below it.',
  LocaleProvider: 'Context only: sets the locale of the components below it.',
  TooltipProvider: 'Context only: sets the delays of the tooltips below it.',
  ThemeProvider: 'Context only: themes the page through the document element.',
  ThemeScript: 'An inline script that applies the saved theme before paint.',
  Overlay: 'A primitive portal; what it holds takes the props.',
  PopupContainer: 'Context only: sets where the popups of the components below it are drawn.',
  OptionPopover: 'A primitive popover React Aria places; the option list inside takes the props.',
  ...Object.fromEntries(
    [
      'AutocompleteItem',
      'AutocompleteSection',
      'ListItem',
      'ListSection',
      'MenuGroup',
      'MenuItem',
      'SelectItem',
      'SelectSection',
      'SubmenuTrigger',
      'Tab',
    ].map((name) => [
      name,
      'A collection item: its parent renders it, and React Aria gives it an id from its `key`.',
    ]),
  ),
};

/** Components that take no `id`, with the reason. */
const NO_ID: Record<string, string> = {
  Tooltip: "React Aria gives the tooltip the id its trigger's `aria-describedby` points at.",
  RichTooltip: "React Aria gives the tooltip the id its trigger's `aria-describedby` points at.",
  SelectionControl: "A primitive: its `inputProps` carry the input's id.",
};

/** Attributes that stand for the root's DOM props: an ARIA one, a global one and an event. */
const DOM_PROBES = ['aria-hidden', 'title', 'onPointerEnter'];

/** Components that take a DOM probe under their own meaning, or none, with the reason. */
const DOM_PROBE_EXEMPT: Record<string, Partial<Record<string, string>>> = {
  DialogHeader: { title: 'Its `title` is the headline, as Dialog names it.' },
  PickerDialog: { title: 'Its `title` is the headline above the picker.' },
  RichTooltip: { title: 'Its `title` is the subhead, which names a persistent tooltip.' },
  SelectionControl: Object.fromEntries(
    DOM_PROBES.map((probe) => [probe, "A primitive: its `rootProps` carry the root's attributes."]),
  ),
};

/** The string literals a prop's type accepts. */
function stringLiterals(type: ts.Type): string[] {
  const members = type.isUnion() ? type.types : [type];
  return members.filter((member) => member.isStringLiteral()).map((member) => member.value);
}

const all = exportedComponents();

describe('public API names', () => {
  it('finds the components', () => {
    expect(all.length).toBeGreaterThan(90);
    expect(all.map((component) => component.name)).toEqual(
      expect.arrayContaining(['Button', 'Select', 'Dialog', 'Tabs', 'ButtonBase']),
    );
  });

  it('takes no React Aria state or option names (is*, allows*, should*, disallow*…)', () => {
    const found = all.flatMap(({ name, props }) =>
      [...props.keys()]
        .filter((prop) => ARIA_NAME.test(prop) && !(prop in ARIA_NAME_ALLOWED))
        .map((prop) => `${name}.${prop}`),
    );
    expect(found).toEqual([]);
  });

  it('takes none of the names the library replaced', () => {
    const found = all.flatMap(({ name, props }) =>
      [...props.keys()]
        .filter((prop) => prop in REMOVED || prop in (REMOVED_ON[name] ?? {}))
        .map((prop) => `${name}.${prop} (now ${REMOVED[prop] ?? REMOVED_ON[name]?.[prop] ?? '?'})`),
    );
    expect(found).toEqual([]);
  });

  it('keeps each replaced name as a deprecated alias beside its replacement', () => {
    const byName = new Map(all.map((component) => [component.name, component]));
    const wrong = Object.entries(DEPRECATED_ON).flatMap(([name, renames]) =>
      Object.entries(renames).flatMap(([old, replacement]) => {
        const component = byName.get(name);
        if (!component) return [`${name}: not found`];
        return [
          ...(component.props.has(replacement) ? [] : [`${name}.${replacement} missing`]),
          ...(component.deprecated.has(old) ? [] : [`${name}.${old} not marked @deprecated`]),
        ];
      }),
    );
    expect(wrong).toEqual([]);
  });

  it('deprecates no prop that the list of replaced names leaves out', () => {
    const unlisted = all.flatMap(({ name, deprecated }) =>
      [...deprecated]
        .filter((prop) => DEPRECATED_ON[name]?.[prop] === undefined)
        .map((prop) => `${name}.${prop}`),
    );
    expect(unlisted).toEqual([]);
  });

  it('hyphenates multi-word enum values', () => {
    const found = all.flatMap(({ name, props }) =>
      [...props.entries()].flatMap(([prop, type]) =>
        // ARIA attributes are HTML's own tokens (`aria-relevant="additions text"`).
        (prop.startsWith('aria-') ? [] : stringLiterals(type))
          .filter((value) => /^[a-z]+(?: [a-z]+)+$/.test(value))
          .map((value) => `${name}.${prop}: '${value}'`),
      ),
    );
    expect(found).toEqual([]);
  });

  it('takes className, style, ref and id on every component with an element of its own', () => {
    const missing = all.flatMap(({ name, props }) =>
      (name in NO_ROOT ? [] : ['className', 'style', 'ref', ...(name in NO_ID ? [] : ['id'])])
        .filter((prop) => !props.has(prop))
        .map((prop) => `${name}.${prop}`),
    );
    expect(missing).toEqual([]);
  });

  it("passes its root element's DOM attributes on every component with one", () => {
    const missing = all.flatMap(({ name, props }) =>
      (name in NO_ROOT ? [] : DOM_PROBES)
        .filter((prop) => !props.has(prop) && DOM_PROBE_EXEMPT[name]?.[prop] === undefined)
        .map((prop) => `${name}.${prop}`),
    );
    expect(missing).toEqual([]);
  });
});
