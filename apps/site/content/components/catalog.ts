/**
 * The pure component catalog: metadata only, with NO page-body imports, so it is safe to
 * import from client components (the nav shell, flyout and drawer) without dragging the
 * fs-reading `Body` modules into the client bundle. `registry.tsx` attaches the bodies.
 */

/** The groups the component gallery is organised into, in display order. */
export type ComponentGroup =
  | 'Actions'
  | 'Inputs & selection'
  | 'Containment & overlays'
  | 'Navigation'
  | 'Feedback & pickers'
  | 'Charts'
  | 'Primitives';

/**
 * The rail-group dimension that drives the left navigation rail and the gallery index.
 * One word per id so the rail label fits a single line; `Feedback & pickers` (the canonical
 * `group`) splits into `feedback` and `pickers` here.
 */
export type RailGroupId =
  | 'actions'
  | 'inputs'
  | 'containment'
  | 'navigation'
  | 'feedback'
  | 'pickers'
  | 'charts'
  | 'primitives';

export interface RailGroup {
  id: RailGroupId;
  /** ONE WORD — the rail label (fits a single rail line). */
  railLabel: string;
  /** Full name for the flyout header and the gallery section heading. */
  fullName: string;
}

/** Rail order, top to bottom. The gallery uses the same order. */
export const RAIL_GROUPS: RailGroup[] = [
  { id: 'actions', railLabel: 'Actions', fullName: 'Actions' },
  { id: 'inputs', railLabel: 'Inputs', fullName: 'Inputs & selection' },
  { id: 'containment', railLabel: 'Containment', fullName: 'Containment & overlays' },
  { id: 'navigation', railLabel: 'Navigation', fullName: 'Navigation' },
  // feedback members: snackbar, progress, loading-indicator, skeleton
  { id: 'feedback', railLabel: 'Feedback', fullName: 'Feedback' },
  // pickers members: date-picker, time-picker, picker-dialog
  { id: 'pickers', railLabel: 'Pickers', fullName: 'Pickers' },
  { id: 'charts', railLabel: 'Charts', fullName: 'Charts' },
  { id: 'primitives', railLabel: 'Primitives', fullName: 'Primitives' },
];

/** The rail groups keyed by id, for the shell and gallery to resolve a label. */
export const RAIL_GROUP_MAP: Record<RailGroupId, RailGroup> = Object.fromEntries(
  RAIL_GROUPS.map((group) => [group.id, group]),
) as Record<RailGroupId, RailGroup>;

/**
 * An M3 Expressive specs summary for a component, derived read-only from `packages/react/src`.
 * All fields optional: only values confirmable from source are supplied, and the card
 * renders only the fields present.
 */
export interface ComponentSpecs {
  /** Supported size tokens, e.g. ['xs', 'sm', 'md', 'lg', 'xl']. */
  sizes?: string[];
  /** Resting corner/shape token, e.g. 'rounded-corner-full'. */
  shape?: string;
  /** Supported variant union, e.g. ['filled', 'outlined', 'text']. */
  variants?: string[];
  /** Resting elevation level, e.g. 'level3'. */
  elevation?: string;
}

/** Component page metadata, without the page body (see `ComponentPageMeta` in registry). */
export interface ComponentMeta {
  /** URL slug under `/components/`. */
  slug: string;
  title: string;
  group: ComponentGroup;
  /** The rail/gallery grouping dimension (one-word rail labels; feedback/pickers split). */
  railGroup: RailGroupId;
  /** One-line summary shown in the gallery and the page header. */
  summary: string;
  /** Generated-props `displayName`s whose JSON the template renders as a props list. */
  propsComponents: string[];
  /** Whether the page shows an interactive Playground (`full`) or a hand-written showcase. */
  playground?: 'full' | 'showcase';
  /** M3 Expressive specs summary, rendered in the Specs card when present. */
  specs?: ComponentSpecs;
  /** Related component slugs, shown as a short "Related" line. */
  related?: string[];
  /** A short "when not to use" note. */
  whenNotToUse?: string;
  /** Other words people search for, e.g. "OTP" for the PIN input. Matched by the site search. */
  keywords?: string[];
  /**
   * The hooks this page documents (`useFileTrigger`). Searchable by name, like the components
   * in `propsComponents`.
   */
  hooks?: string[];
  /**
   * Other exports this page documents with no props table or hook table of their own (the
   * primitives' helpers, types and shape constants). Searchable by name, like `hooks`.
   */
  exports?: string[];
  /**
   * Data types the page's props take, listed field by field after its props (the items a
   * collection prop takes: `MediaViewerItem`).
   */
  types?: string[];
  /** Marks a component whose source/story flags it as preview. */
  stability?: 'preview';
  /**
   * Marks one of the M3 Expressive (May 2025) components — new or substantially updated with
   * expressive shape, motion and emphasis. Drives the "Expressive" chip in the gallery.
   */
  expressive?: boolean;
  /**
   * Marks a Windmorph Pro component: an addition that is NOT part of Material Design 3, shipped
   * from `@windmorph/react-pro`. Drives the "Pro" chip in the gallery.
   */
  pro?: boolean;
}

/** Every component's metadata, in display order. */
export const COMPONENT_META: ComponentMeta[] = [
  {
    slug: 'button',
    title: 'Button',
    group: 'Actions',
    railGroup: 'actions',
    summary: 'Five variants and five sizes for text actions, with a toggle form and a press morph.',
    propsComponents: ['Button'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
      shape: 'rounded-corner-full',
      variants: ['elevated', 'filled', 'tonal', 'outlined', 'text'],
    },
    related: ['icon-button', 'button-group', 'fab'],
    keywords: [
      'toggle button',
      'selected icon',
      'filled icon when selected',
      'component tokens',
      'soft-disabled',
      'pending',
      'loading',
      'spinner',
      'busy',
      'submitting',
    ],
    whenNotToUse:
      'For an icon-only action use an IconButton; for the single most important action on a screen use a FAB.',
  },
  {
    slug: 'icon-button',
    title: 'Icon button',
    group: 'Actions',
    railGroup: 'actions',
    summary: 'A compact icon-only action; requires an accessible name.',
    propsComponents: ['IconButton'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
      shape: 'rounded-corner-full',
      variants: ['standard', 'filled', 'tonal', 'outlined'],
    },
    related: ['button', 'fab', 'toolbars'],
    keywords: [
      'rotating icon',
      'icon transition',
      'soft-disabled',
      'pending',
      'loading',
      'spinner',
      'busy',
      'icon morph',
      'selected icon',
      'toggle icon',
      'component tokens',
    ],
    whenNotToUse: 'When the action has a short text label, use a Button so the label is visible.',
  },
  {
    slug: 'button-group',
    title: 'Button group',
    group: 'Actions',
    railGroup: 'actions',
    summary: 'Groups buttons as a unit; the connected variant replaces segmented buttons.',
    propsComponents: ['ButtonGroup'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
      variants: ['standard', 'connected'],
    },
    related: ['button', 'split-button'],
    keywords: ['overflow menu', 'more button', 'segmented button', 'toolbar', 'component tokens'],
    whenNotToUse:
      'For a single action use a Button; for a primary action with a related menu use a Split button.',
  },
  {
    slug: 'split-button',
    title: 'Split button',
    group: 'Actions',
    railGroup: 'actions',
    summary: 'A primary action beside a trailing button that opens a menu of related actions.',
    propsComponents: ['SplitButton'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
      variants: ['filled', 'elevated', 'tonal', 'outlined'],
    },
    related: ['button', 'button-group', 'menu'],
    whenNotToUse: 'When the trailing menu adds no related choices, a single Button is clearer.',
  },
  {
    slug: 'fab',
    title: 'FAB',
    group: 'Actions',
    railGroup: 'actions',
    summary: "A screen's single most important action, as an icon or an extended label.",
    propsComponents: ['Fab', 'ExtendedFab'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['default', 'md', 'lg'],
      shape: 'rounded-corner-large',
      elevation: 'level3',
    },
    related: ['fab-menu', 'icon-button', 'button'],
    keywords: [
      'floating action button',
      'extended FAB',
      'tooltip',
      'show',
      'hide',
      'flat',
      'component tokens',
    ],
    whenNotToUse: 'For secondary actions use a Button or IconButton; a screen has one FAB at most.',
  },
  {
    slug: 'fab-menu',
    title: 'FAB menu',
    group: 'Actions',
    railGroup: 'actions',
    summary: 'A FAB that opens two to six related actions above it, or a menu on the web.',
    propsComponents: ['FabMenu', 'FabMenuItem'],
    playground: 'full',
    expressive: true,
    specs: {
      shape: 'rounded-corner-large',
      elevation: 'level3',
    },
    related: ['fab', 'menu', 'toolbars'],
    keywords: ['speed dial', 'menu', 'actions', 'tooltip', 'rotating icon', 'component tokens'],
    whenNotToUse: 'For a single action use a plain FAB; for a long list of choices use a Menu.',
  },
  {
    slug: 'reaction-picker',
    title: 'Reaction picker',
    group: 'Actions',
    railGroup: 'actions',
    summary:
      'A reaction button that likes on tap, with a floating row of reactions on long press, hover or the keyboard; slide a finger along it to pick. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ReactionPicker'],
    playground: 'full',
    pro: true,
    specs: { sizes: ['sm', 'md'], shape: 'rounded-corner-full' },
    related: ['icon-button', 'button', 'toolbars'],
    whenNotToUse:
      'For a single on/off action, such as Save or Follow, use a toggle Button or IconButton.',
    keywords: [
      'reaction',
      'reactions',
      'like',
      'like button',
      'emoji',
      'emoji picker',
      'love',
      'react',
      'long press',
      'feed',
      'social',
    ],
  },
  {
    slug: 'reaction-summary',
    title: 'Reaction summary',
    group: 'Actions',
    railGroup: 'actions',
    summary:
      'The reactions so far: the top kinds’ icons and how many, stacked under a post or as a chip in a comment; pressable to see who reacted. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ReactionSummary'],
    playground: 'full',
    pro: true,
    related: ['reaction-picker', 'comment-row', 'badge'],
    whenNotToUse: 'To react, use the Reaction picker; for an unread count, a Badge.',
    keywords: ['reactions', 'likes', 'count', 'tally', 'emoji', 'who reacted'],
  },

  {
    slug: 'text-field',
    title: 'Text field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'Filled or outlined text input with a floating label, icons, affixes, counter, error icon and a text area.',
    propsComponents: ['TextField'],
    playground: 'full',
    specs: {
      variants: ['filled', 'outlined'],
      shape: 'rounded-corner-extra-small',
    },
    related: ['checkbox', 'radio-group', 'slider'],
    whenNotToUse:
      'For a yes/no choice use a Checkbox or Switch; for picking one of a few options use a Radio group.',
  },
  {
    slug: 'search-field',
    title: 'Search field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      "The search bar's 56px pill as a search box that filters a page, a list or a table in place, with a clear button. It never opens a search view.",
    propsComponents: ['SearchField'],
    playground: 'full',
    related: ['search', 'text-field', 'select'],
    keywords: [
      'filter',
      'filter a list',
      'search box',
      'searchbox',
      'in-page search',
      'clear button',
      'component tokens',
    ],
    whenNotToUse:
      'For suggestions or results in a view of their own use a Search bar; for a search inside a form use a Text field.',
  },
  {
    slug: 'message-field',
    title: 'Message field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A rounded field for writing something to send (a comment, a reply, a chat message) that grows from a pill into a box, with a send button, tools that open into their own row on focus, a reply banner, attachments and suggestions while typing (people after @, tags after #, emoji after :); plus its trigger. Not an M3 component (@windmorph/react-pro).',
    propsComponents: [
      'MessageField',
      'MessageFieldFrame',
      'MessageFieldTrigger',
      'MessageFieldSend',
    ],
    types: [
      'MentionSuggestionsOptions',
      'TagSuggestionsOptions',
      'MentionSuggestion',
      'TagSuggestion',
    ],
    playground: 'full',
    pro: true,
    specs: {
      sizes: ['sm', 'md', 'lg'],
      variants: ['filled', 'tonal', 'outlined'],
      shape: 'rounded-corner-full',
    },
    related: ['text-field', 'search', 'media-upload-grid', 'emoji-picker'],
    whenNotToUse:
      'For form input sent with the rest of a form use a Text field; for search use a Search bar.',
    keywords: [
      'composer',
      'chat input',
      'comment box',
      'message input',
      'send',
      'reply',
      'chat',
      'comment',
      'textarea',
      'auto grow',
      'autosize',
      "what's on your mind",
      'tools',
      'emoji',
      'attach',
      'useMessageField',
      'MessageFieldFrame',
      'MessageFieldSend',
      'docked',
      'character limit',
      'mention',
      'hashtag',
      'emoji suggestions',
      'suggestions while typing',
      'emoticons',
    ],
    hooks: ['useMessageField', 'useMessageFieldInput', 'useCoarsePointer'],
  },
  {
    slug: 'rich-message-field',
    title: 'Rich message field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A message field that formats as you type, with markers in plain text: bold, italic, strike, code, links, lists, quotes, code blocks, and headings and dividers where offered, with a formatting toolbar, and suggestions while typing (@mentions of people, #tags and emoji after :); plus FormattedText, which shows what it wrote. Not an M3 component (@windmorph/react-pro/rich-text, with Tiptap).',
    propsComponents: ['RichMessageField', 'FormattingToolbar', 'FormattedText'],
    playground: 'full',
    pro: true,
    related: ['message-field', 'text-field'],
    whenNotToUse:
      'For plain messages use a Message field; for long documents with tables or images, a full editor.',
    keywords: [
      'rich text',
      'formatting',
      'mention',
      '@mention',
      'tag people',
      'autocomplete',
      'markdown',
      'bold',
      'italic',
      'code block',
      'heading',
      'divider',
      'description',
      'editor',
      'wysiwyg',
      'tiptap',
      'formatted text',
      'markers',
      'parseMarkers',
      'hashtag',
      '#tag',
      'emoji suggestions',
      'tagMarker',
      'renderTag',
    ],
    hooks: ['useRichMessageField'],
    exports: ['mentionMarker', 'tagMarker', 'markersToPlainText'],
  },
  {
    slug: 'emoji-picker',
    title: 'Emoji picker',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A panel for choosing emoji, with search, a tab per category, recently used emoji and a skin tone; plus its trigger, which inserts at the caret of a message field and opens in a popover, a bottom sheet or docked in the keyboard’s place on phones; and createEmojiSuggestions, which suggests emoji after : in a message field. Not an M3 component (@windmorph/react-pro/emoji-picker, with emojibase-data).',
    propsComponents: ['EmojiPicker', 'EmojiPickerTrigger'],
    playground: 'full',
    pro: true,
    related: ['message-field', 'rich-message-field', 'reaction-picker'],
    whenNotToUse:
      'For a short, fixed row of reactions to a message, use a Reaction picker; for one-tap choices from a few options, chips or a Menu.',
    keywords: [
      'emoji',
      'emoji picker',
      'emoji keyboard',
      'smiley',
      'emoticons',
      'skin tone',
      'recently used',
      'custom emoji',
      'animated emoji',
      'emojibase',
      'emojibase-data',
      'insert emoji',
      'composer',
      'chat',
      'docked',
      'bottom sheet',
      'popover',
      'EMOJI_CATEGORIES',
      'EMOJI_SKIN_TONES',
      'shortcode',
      'emoji autocomplete',
      'emoji suggestions',
      'createEmojiSuggestions',
    ],
    hooks: ['useEmojiPickerStorage'],
    exports: [
      'EMOJI_CATEGORIES',
      'EMOJI_SKIN_TONES',
      'createEmojiSuggestions',
      'defaultShortcodesLoader',
    ],
    types: ['CustomEmoji', 'EmojiSelection', 'EmojiData', 'EmojiSuggestionsOptions'],
  },
  {
    slug: 'select',
    title: 'Select',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'An exposed dropdown menu: a field that opens a menu of options. One or several choices, sections, a search for long lists, a sheet on phones.',
    propsComponents: ['Select', 'SelectItem', 'SelectSection', 'OptionPopover'],
    playground: 'full',
    specs: {
      variants: ['filled', 'outlined'],
      shape: 'rounded-corner-extra-small',
      elevation: 'level2',
    },
    related: ['autocomplete', 'radio-group', 'menu', 'text-field'],
    whenNotToUse:
      'For a long list or options from a server use an Autocomplete; for up to about five options that should stay visible, a Radio group; for actions, a Menu.',
    keywords: [
      'dropdown',
      'drop-down',
      'picker',
      'select box',
      'exposed dropdown menu',
      'options',
      'combobox',
      'searchable select',
      'select with search',
    ],
  },
  {
    slug: 'autocomplete',
    title: 'Autocomplete',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A field you type into, with a menu of matching options. Accent-insensitive filtering, input chips for several choices, server results.',
    propsComponents: ['Autocomplete', 'AutocompleteItem', 'AutocompleteSection'],
    playground: 'full',
    specs: {
      variants: ['filled', 'outlined'],
      shape: 'rounded-corner-extra-small',
      elevation: 'level2',
    },
    related: ['select', 'search', 'chips', 'text-field'],
    whenNotToUse:
      'For a short, known list use a Select; to search content rather than choose a value, use Search.',
    keywords: [
      'combobox',
      'combo box',
      'typeahead',
      'type-ahead',
      'autosuggest',
      'suggestions',
      'dropdown',
      'picker',
      'filter',
      'tags',
      'multi-select',
    ],
  },
  {
    slug: 'file-trigger',
    title: 'File trigger',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'Makes any library button open the file picker, or the camera on phones; useFileTrigger does it from a menu item. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['FileTrigger'],
    hooks: ['useFileTrigger'],
    playground: 'full',
    pro: true,
    related: ['image-crop', 'button', 'icon-button'],
    whenNotToUse:
      'For several photos that people drop, reorder and watch upload, a Media upload grid.',
    keywords: [
      'file',
      'upload',
      'file picker',
      'file input',
      'attach',
      'camera',
      'photo upload',
      'browse',
    ],
  },
  {
    slug: 'image-crop',
    title: 'Image crop',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'Frames a photo before upload: drag, pinch or zoom it behind a fixed frame, and get the crop in the original pixels. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ImageCropDialog', 'ImageCropper'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-corner-medium',
    },
    related: ['dialog', 'slider', 'avatar'],
    whenNotToUse:
      'For photos shown as uploaded (attachments, documents, chat images), skip the crop and upload the file.',
    keywords: [
      'crop',
      'cropper',
      'avatar',
      'profile picture',
      'photo',
      'image',
      'upload',
      'zoom',
      'pan',
    ],
  },
  {
    slug: 'media-upload-grid',
    title: 'Media upload grid',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'The photos and videos someone is adding: upload progress and errors, remove and retry, drag to reorder (mouse, touch or keyboard), an add tile and file drop. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['MediaUploadGrid'],
    types: ['MediaUploadItem'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-corner-medium',
    },
    related: ['file-trigger', 'image-crop', 'progress'],
    whenNotToUse:
      'For one photo, such as a profile picture, use a File trigger and an Image crop; for documents, list the files instead.',
    keywords: [
      'upload',
      'photo upload',
      'image upload',
      'gallery',
      'photos',
      'attachments',
      'drag and drop',
      'drop zone',
      'dropzone',
      'reorder',
      'sortable',
      'thumbnails',
      'composer',
      'file upload',
    ],
  },
  {
    slug: 'phone-field',
    title: 'Phone field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A phone number with a searchable country picker; formats as typed and reports E.164. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['PhoneField'],
    playground: 'full',
    pro: true,
    specs: {
      variants: ['outlined', 'filled'],
      shape: 'rounded-corner-extra-small',
    },
    related: ['text-field', 'pin-input'],
    whenNotToUse:
      'For a number whose country never varies and needs no checking, a Text field with type="tel" is enough.',
    keywords: [
      'telephone',
      'mobile',
      'tel',
      'country code',
      'dialling code',
      'international',
      'E.164',
    ],
  },
  {
    slug: 'pin-input',
    title: 'PIN input',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'One box per character for verification codes, PINs and vouchers, with paste and one-time-code autofill. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['PinInput'],
    playground: 'full',
    pro: true,
    specs: {
      sizes: ['sm', 'md', 'lg'],
      variants: ['outlined', 'filled'],
      shape: 'rounded-corner-extra-small',
    },
    related: ['text-field'],
    whenNotToUse:
      'For anything of variable or longer length (passwords, recovery keys, phone numbers), use a Text field.',
    keywords: [
      'OTP',
      'one-time code',
      'verification code',
      'two-factor',
      '2FA',
      'passcode',
      'code input',
    ],
  },
  {
    slug: 'checkbox',
    title: 'Checkbox',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary: 'Selects any number of options, with checked, unchecked and indeterminate states.',
    propsComponents: ['Checkbox', 'CheckboxIndicator'],
    playground: 'full',
    related: ['switch', 'radio-group'],
    whenNotToUse:
      'For a single setting that takes effect immediately use a Switch; for one choice from a set use a Radio group.',
  },
  {
    slug: 'radio-group',
    title: 'Radio group',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary: 'A set of radio buttons for picking exactly one option; a Radio needs a RadioGroup.',
    propsComponents: ['RadioGroup', 'Radio'],
    playground: 'full',
    related: ['checkbox', 'switch'],
    whenNotToUse:
      'When any number of options may be selected use checkboxes; for a long list of choices use a Select.',
  },
  {
    slug: 'switch',
    title: 'Switch',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary: 'Toggles a single setting on or off, with optional icons in the thumb.',
    propsComponents: ['Switch'],
    playground: 'full',
    related: ['checkbox'],
    whenNotToUse: 'When the change needs confirmation or a Save action, use a Checkbox instead.',
  },
  {
    slug: 'slider',
    title: 'Slider',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary: 'Chooses a value or a range on a continuous or stepped scale, in five sizes.',
    propsComponents: ['Slider', 'RangeSlider'],
    playground: 'full',
    expressive: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
    },
    related: ['text-field', 'media-time-slider'],
    whenNotToUse:
      'When a precise value matters, use a Text field; for a few discrete options use a Radio group.',
  },
  {
    slug: 'media-time-slider',
    title: 'Media time slider',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      "A media player's position bar: where playback is, what has loaded, and the time under the pointer, to seek by pointer, touch and keyboard. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['MediaTimeSlider'],
    types: ['MediaTimeRanges', 'MediaTimeSliderChapter'],
    playground: 'full',
    pro: true,
    related: ['slider', 'media-viewer', 'progress'],
    whenNotToUse:
      "For choosing a number, or a volume, use a Slider; for progress the person can't move, a Progress indicator.",
    keywords: [
      'seek bar',
      'scrubber',
      'progress bar',
      'timeline',
      'video',
      'audio',
      'player',
      'playback',
      'buffered',
      'time slider',
      'position',
    ],
  },
  {
    slug: 'chips',
    title: 'Chips',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'Assist, suggestion, filter and input chips for compact actions and entries, in a chip set.',
    propsComponents: ['AssistChip', 'SuggestionChip', 'FilterChip', 'InputChip', 'ChipSet'],
    playground: 'full',
    specs: {
      variants: ['assist', 'suggestion', 'filter', 'input'],
      shape: 'rounded-corner-small',
    },
    related: ['button', 'text-field'],
    whenNotToUse:
      'For a primary action use a Button; for picking one of a fixed set in a form use a Radio group.',
    keywords: ['chip set', 'chip group', 'filter', 'suggestion', 'recipients', 'remove'],
  },
  {
    slug: 'accordion',
    title: 'Accordion',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A stack of headers that open and fold panels of content, one at a time or several: FAQs, settings groups, product details and filters. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Accordion', 'AccordionItem', 'AccordionHeader', 'AccordionPanel'],
    playground: 'full',
    pro: true,
    related: ['collapse', 'list', 'tabs'],
    whenNotToUse:
      'For one region your own control opens use Collapse; for nested rows, a List with child items; for peer views, Tabs.',
    keywords: [
      'accordion',
      'disclosure',
      'expansion panel',
      'faq',
      'expand',
      'collapse',
      'fold',
      'details',
      'summary',
    ],
  },
  {
    slug: 'card',
    title: 'Card',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary: 'A container for related content in three forms: static, pressable or a link.',
    propsComponents: ['Card'],
    playground: 'full',
    specs: {
      variants: ['filled', 'elevated', 'outlined'],
      shape: 'rounded-corner-medium',
    },
    related: ['list', 'carousel', 'dialog'],
    whenNotToUse:
      'For a plain row of text use a List item; for full-screen content a card adds no value.',
  },
  {
    slug: 'dialog',
    title: 'Dialog',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A modal surface for a focused task or a decision, with a title, content and actions, or full screen on compact windows.',
    propsComponents: [
      'Dialog',
      'DialogTrigger',
      'DialogTitle',
      'DialogHeader',
      'DialogContent',
      'DialogActions',
    ],
    playground: 'full',
    specs: {
      shape: 'rounded-corner-extra-large',
      elevation: 'level3',
    },
    related: ['sheets', 'menu', 'snackbar'],
    keywords: [
      'modal',
      'full screen',
      'fullscreen',
      'popup',
      'confirm',
      'custom position',
      'dialog position',
      'open from',
      'component tokens',
    ],
    whenNotToUse:
      'For a brief, non-blocking message use a Snackbar; for content that need not interrupt use a Sheet.',
  },
  {
    slug: 'menu',
    title: 'Menu',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A temporary list of choices anchored to a trigger, with groups, selection, submenus and context menus, or a bottom sheet on phones.',
    propsComponents: [
      'Menu',
      'MenuItem',
      'MenuGroup',
      'MenuTrigger',
      'SubmenuTrigger',
      'ContextMenuTrigger',
    ],
    keywords: [
      'submenu',
      'context menu',
      'right-click',
      'dropdown menu',
      'overflow menu',
      'bottom sheet menu',
      'menu as a bottom sheet',
      'container padding',
      'instant menu',
      'no animation',
      'toggle',
      'on/off setting',
      'checkable item',
      'component tokens',
    ],
    playground: 'full',
    specs: {
      elevation: 'level2',
    },
    related: ['split-button', 'list', 'dialog'],
    whenNotToUse:
      'For a persistent set of choices use a List or Tabs; for a single action use a Button.',
  },
  {
    slug: 'tooltip',
    title: 'Tooltip',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary: 'A plain label on hover or focus, or a rich tooltip with a subhead and an action.',
    propsComponents: [
      'Tooltip',
      'RichTooltip',
      'TooltipTrigger',
      'RichTooltipTrigger',
      'TooltipProvider',
    ],
    playground: 'full',
    specs: {
      variants: ['plain', 'rich'],
    },
    related: ['icon-button', 'badge'],
    whenNotToUse:
      "Don't hide essential information in a tooltip; put it in the UI. Touch users cannot hover.",
  },
  {
    slug: 'sheets',
    title: 'Sheets',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary: 'Bottom and side sheets for supplementary content, modal or standing in the layout.',
    propsComponents: ['BottomSheet', 'SideSheet', 'SheetTrigger'],
    playground: 'full',
    specs: {
      variants: ['modal', 'standard'],
      shape: 'bottom: rounded-corner-extra-large (top corners) · side: rounded-corner-large',
      elevation: 'level1 · standard side sheet: level0',
    },
    related: ['dialog', 'menu'],
    keywords: [
      'drawer',
      'panel',
      'peek',
      'non-modal',
      'filters',
      'drag handle',
      'swipe',
      'swipe to dismiss',
      'start edge',
    ],
    whenNotToUse: 'For a focused decision that must block the screen use a Dialog.',
  },
  {
    slug: 'list',
    title: 'List',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Rows with headline, overline, supporting text and leading or trailing content (icons, avatars, images, video thumbnails); items can be links, switches, checkboxes or radio buttons, and put in order by drag or a menu.',
    propsComponents: [
      'List',
      'ListItem',
      'ListSection',
      'ListItemImage',
      'ListItemVideo',
      'ListItemAvatar',
    ],
    hooks: ['useListItemReorder'],
    keywords: [
      'settings',
      'image list',
      'thumbnail',
      'video thumbnail',
      'divider',
      'line clamp',
      'ellipsis',
      'settings menu',
      'link list',
      'switch item',
      'checkbox item',
      'radio list',
      'expandable list',
      'tree',
      'listbox',
      'avatar',
      'toggle row',
      'segmented',
      'reorder',
      'drag to reorder',
      'drag handle',
      'sortable list',
    ],
    playground: 'full',
    specs: {
      variants: ['standard', 'segmented'],
    },
    related: ['card', 'menu'],
    whenNotToUse:
      'For top-level navigation use a Navigation rail or bar; for tabular data use a table.',
  },
  {
    slug: 'reorder-list',
    title: 'Reorder list',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A vertical list whose rows a person puts in order: by dragging a handle, with the arrow keys, or from a move menu with no drag at all, each move said to screen readers. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ReorderList', 'ReorderListItem'],
    hooks: ['useReorderListItem'],
    playground: 'full',
    pro: true,
    related: ['list', 'media-upload-grid', 'menu'],
    whenNotToUse:
      'For rows that are picked rather than ordered, use a List; to order photos being uploaded, the Media upload grid.',
    keywords: [
      'sortable',
      'drag and drop',
      'rearrange',
      'reorder',
      'drag to reorder',
      'sort',
      'playlist',
      'drag handle',
    ],
  },
  {
    slug: 'list-detail-layout',
    title: 'List-detail layout',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      "M3's list-detail canonical layout, sized by its own width: one pane at a time below 840px, the list beside the open item from 840px. For settings, an inbox or a dashboard. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['ListDetailLayout'],
    playground: 'full',
    pro: true,
    specs: {
      variants: ['plain', 'filled'],
      shape: 'rounded-corner-large',
    },
    related: ['list', 'navigation-rail', 'sheets'],
    whenNotToUse:
      "For a few peer views use Tabs; for a short task that doesn't need its own URL, a Dialog.",
    keywords: [
      'list detail',
      'list-detail',
      'master detail',
      'two pane',
      'split view',
      'canonical layout',
      'settings',
      'inbox',
      'adaptive layout',
    ],
  },
  {
    slug: 'carousel',
    title: 'Carousel',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A scrollable row of items that resize along keylines: multi-browse, uncontained, multi-aspect, hero or full-screen.',
    propsComponents: ['Carousel'],
    playground: 'full',
    expressive: true,
    keywords: ['slides', 'gallery', 'slideshow', 'image strip', 'stories', 'full-screen feed'],
    specs: {
      variants: ['multi-browse', 'uncontained', 'multi-aspect', 'hero', 'full-screen'],
      shape: 'rounded-corner-extra-large',
    },
    related: ['card', 'tabs'],
    whenNotToUse: 'When every item must be seen at once, use a grid of Cards instead.',
  },
  {
    slug: 'featured-carousel',
    title: 'Featured carousel',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'The large carousel at the top of a media or store page: one slide in front with whole slides set back beside it, moved by a swipe, side arrows or keys, and by itself only with a Pause control. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['FeaturedCarousel', 'FeaturedCarouselSlide', 'FeaturedCarouselPlaceholder'],
    hooks: ['useFeaturedCarouselSlide'],
    playground: 'full',
    pro: true,
    related: ['carousel', 'shelf', 'media-viewer'],
    whenNotToUse:
      "For M3's browsing row of pictures, use a Carousel; for a row of cards, a Shelf; to look through photos full screen, a Media viewer.",
    keywords: [
      'hero',
      'slideshow',
      'banner',
      'carousel',
      'slider',
      'featured',
      'spotlight',
      'auto-rotating',
      'rotator',
    ],
  },
  {
    slug: 'media-grid',
    title: 'Media grid',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Square photo and video tiles, a sideways row on compact windows and a grid from medium up; a press on a tile reports it (`onAction`), for the app to open the viewer. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['MediaGrid'],
    types: ['MediaGridItem'],
    playground: 'full',
    pro: true,
    related: ['media-viewer', 'media-upload-grid', 'carousel'],
    whenNotToUse:
      'For one large swipeable set use a Carousel; for photos being uploaded, the Media upload grid.',
    keywords: ['photos', 'videos', 'gallery', 'grid', 'thumbnails', 'images', 'tiles', 'album'],
  },
  {
    slug: 'media-viewer',
    title: 'Media viewer',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A full-screen viewer for a set of photos and videos: swipe between them, zoom photos, play videos, and read each caption and position. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['MediaViewer'],
    types: ['MediaViewerItem', 'MediaViewerVideo'],
    playground: 'full',
    pro: true,
    related: ['carousel', 'dialog', 'image-crop', 'video-player'],
    whenNotToUse:
      'To browse items inline on the page, use a Carousel; to frame a photo before upload, an Image crop.',
    keywords: [
      'lightbox',
      'gallery',
      'photo viewer',
      'image viewer',
      'slideshow',
      'fullscreen',
      'zoom',
      'pinch',
      'swipe',
      'photos',
      'videos',
      'video viewer',
      'container transform',
    ],
  },
  {
    slug: 'duration-tag',
    title: 'Duration tag',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      "A video's length in the corner of its picture, light on a dark see-through ground over any picture, read in words as part of the card's link. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['DurationTag', 'MediaFrame'],
    playground: 'full',
    pro: true,
    related: ['badge', 'tag', 'video-player'],
    whenNotToUse:
      'For a count or a status on an icon, use a Badge; for a label a person can act on, a Tag or a chip.',
    keywords: [
      'duration',
      'length',
      'runtime',
      'video length',
      'timestamp',
      'thumbnail overlay',
      'time badge',
      'video',
    ],
  },
  {
    slug: 'shelf',
    title: 'Shelf',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'One row of cards that scrolls sideways, with part of the next card showing at its end and Previous and Next at its sides for a mouse. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Shelf', 'ShelfPlaceholder'],
    playground: 'full',
    pro: true,
    related: ['carousel', 'media-grid', 'card'],
    whenNotToUse:
      "For M3's carousel of pictures that change size as they scroll, use a Carousel; when every item must be seen at once, a grid of Cards.",
    keywords: [
      'row',
      'scroller',
      'rail of cards',
      'horizontal list',
      'horizontal scroll',
      'row of cards',
      'swimlane',
      'strip',
    ],
  },
  {
    slug: 'video-player',
    title: 'Video player',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A video player complete with nothing set: its own controls, keys, touch gestures, captions and states over a file or a stream, drawn in the theme over any picture. Not an M3 component (@windmorph/react-pro).',
    propsComponents: [
      'VideoPlayer',
      'VideoPlayerControl',
      'VideoPlayerControlGroup',
      'VideoPlayerVolume',
      'VideoPlayerNotice',
      'MediaSlider',
    ],
    hooks: ['useVideoPlayer'],
    types: ['VideoPlayerPoster', 'VideoPlayerCaptionTrack'],
    playground: 'full',
    pro: true,
    related: ['video-player-settings', 'media-time-slider', 'duration-tag'],
    whenNotToUse:
      "For a position bar alone, in an audio player of your own, use the Media time slider; for a video's length on a card, a Duration tag.",
    keywords: [
      'video',
      'media player',
      'player',
      'playback',
      'captions',
      'subtitles',
      'full screen',
      'picture-in-picture',
      'theater mode',
      'streaming',
      'controls',
      'tap to unmute',
      'autoplay muted',
      'skip forward',
      'double tap',
      'logo',
    ],
  },
  {
    slug: 'video-player-settings',
    title: 'Video player settings',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      "A video player's settings: a small panel over the picture at the player's corner whose rows open pages in its place (speed, captions, quality), a bottom sheet on phones. Not an M3 component (@windmorph/react-pro).",
    propsComponents: [
      'VideoPlayerSettings',
      'VideoPlayerSettingsTrigger',
      'VideoPlayerSettingsItem',
      'VideoPlayerSettingsSwitch',
      'VideoPlayerSettingsChoice',
      'VideoPlayerSettingsSpeed',
      'VideoPlayerSettingsPage',
    ],
    types: ['VideoPlayerSettingsOption', 'VideoPlayerSettingsSpeedPreset'],
    playground: 'showcase',
    pro: true,
    related: ['video-player', 'menu', 'sheets'],
    whenNotToUse: 'For a menu of actions, use a Menu; for settings of a page, a List of switches.',
    keywords: [
      'settings',
      'playback speed',
      'quality',
      'captions',
      'subtitles',
      'gear',
      'video settings',
      'player menu',
    ],
  },
  {
    slug: 'shaped-icon',
    title: 'Shaped icon',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      "An icon in a circle or an M3 Expressive shape, in a colour role's container colours: emphasis for steps, features and empty states. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['ShapedIcon'],
    playground: 'full',
    pro: true,
    related: ['empty-state', 'avatar', 'icon-button'],
    whenNotToUse: 'For something to press use an Icon button; for a person or business, an Avatar.',
    keywords: [
      'icon',
      'shape',
      'shapes',
      'expressive',
      'cookie',
      'flower',
      'feature icon',
      'step icon',
      'decorative',
    ],
  },
  {
    slug: 'comment-row',
    title: 'Comment row',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'One comment or message in a thread: avatar, bubble, what goes under it and a 48dp actions row that spaces the comments. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['CommentRow'],
    playground: 'full',
    pro: true,
    related: ['reaction-picker', 'reaction-summary', 'collapse', 'message-field'],
    whenNotToUse: 'For rows of a settings list or a menu use a List.',
    keywords: ['comment', 'reply', 'message', 'chat', 'bubble', 'thread', 'conversation', 'review'],
  },
  {
    slug: 'collapse',
    title: 'Collapse',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Content that opens and folds on its height, as an accordion when two switch together: reply fields, answers, more filters. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Collapse'],
    playground: 'full',
    pro: true,
    related: ['expandable-text', 'message-field', 'list'],
    whenNotToUse:
      'For a stack of headers that open panels use Accordion; for text cut to a few lines, Expandable text; for content over the page, a dialog or a sheet.',
    keywords: [
      'accordion',
      'disclosure',
      'expand',
      'fold',
      'reveal',
      'show',
      'hide',
      'height',
      'keepMounted',
      'until-found',
      'find in page',
    ],
  },
  {
    slug: 'expandable-text',
    title: 'Expandable text',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Text cut to a few lines with "See more", shown only when it is cut, that expands it in place: posts, comments, reviews and bios. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ExpandableText'],
    playground: 'full',
    pro: true,
    related: ['card', 'link', 'list'],
    whenNotToUse:
      'For whole sections behind a heading use a list or a disclosure; to open the full text on its own page, a Link.',
    keywords: [
      'see more',
      'read more',
      'show more',
      'show less',
      'truncate',
      'line clamp',
      'clamp',
      'ellipsis',
      'collapse',
      'expand',
      'long text',
    ],
  },
  {
    slug: 'avatar',
    title: 'Avatar',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A picture with an initials or icon fallback, badges, 35 Expressive shapes and groups. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Avatar', 'AvatarGroup'],
    playground: 'full',
    pro: true,
    specs: {
      sizes: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'],
      shape: 'rounded-corner-full',
    },
    keywords: ['presence', 'online', 'away', 'offline', 'status dot', 'profile picture'],
    related: ['badge', 'chips', 'list'],
    whenNotToUse: 'For a status count or dot on an icon, use a Badge.',
  },
  {
    slug: 'badge',
    title: 'Badge',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary: 'A small dot or a short count or label, placed on an anchor with BadgedBox.',
    propsComponents: ['Badge', 'BadgedBox'],
    playground: 'full',
    specs: {
      sizes: ['small', 'large'],
      shape: 'rounded-corner-full',
    },
    related: ['navigation-bar', 'icon-button'],
    whenNotToUse: 'For a status that needs a label and context, use a Chip or inline text.',
  },
  {
    slug: 'tag',
    title: 'Tag',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A small, static label for a status or category: Sold, Open now, Featured. Tonal, filled or outlined, in M3, success and warning colours. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Tag', 'TagGroup'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-corner-full',
      variants: ['tonal', 'filled', 'outlined'],
    },
    related: ['badge', 'chips'],
    whenNotToUse:
      'For something pressable use a chip; for a count on an icon or avatar use a Badge.',
    keywords: ['tag', 'label', 'status', 'pill', 'lozenge', 'category', 'chip', 'badge', 'token'],
  },
  {
    slug: 'code-block',
    title: 'Code block',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Source code for documentation, highlighted at build time, with a copy button and optional line numbers. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['CodeBlock'],
    playground: 'showcase',
    pro: true,
    specs: { shape: 'rounded-corner-medium' },
    related: ['props-table'],
    whenNotToUse: 'For a word of code inside a sentence, use inline code.',
    keywords: ['code', 'snippet', 'source', 'syntax highlighting', 'copy', 'pre', 'documentation'],
  },
  {
    slug: 'props-table',
    title: 'Props table',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      "A component's props as a table: name, type, default and description, for documentation. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['PropsTable'],
    playground: 'showcase',
    pro: true,
    specs: { shape: 'rounded-corner-medium' },
    related: ['code-block'],
    whenNotToUse:
      'For data people sort, select or page through, build a data table; this one only documents an API.',
    keywords: ['props', 'api', 'properties', 'table', 'reference', 'documentation'],
  },
  {
    slug: 'divider',
    title: 'Divider',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A thin line that separates content, horizontal or vertical, with optional insets or a label.',
    propsComponents: ['Divider', 'LabeledDivider'],
    playground: 'full',
    related: ['list', 'card'],
    whenNotToUse: 'When whitespace already groups content, a divider adds visual noise.',
  },
  {
    slug: 'skip-link',
    title: 'Skip link',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      '"Skip to content" for keyboard users: off screen until focused, then it moves focus past the navigation (WCAG 2.4.1). Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['SkipLink'],
    playground: 'showcase',
    pro: true,
    related: ['link', 'top-app-bar'],
    whenNotToUse: 'For navigation people see, use a Link or the navigation components.',
    keywords: [
      'skip link',
      'skip to content',
      'skip navigation',
      'bypass blocks',
      'accessibility',
      'keyboard',
    ],
  },
  {
    slug: 'link',
    title: 'Link',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'Navigation written as text: in a sentence, as a name, or on its own line. Underlined in text, routed like every library link, with new-tab handling. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Link'],
    playground: 'full',
    pro: true,
    related: ['button', 'list'],
    whenNotToUse:
      "For a section's or dialog's action use a text Button; for a whole card or row, a Card or ListItem with href.",
    keywords: [
      'link',
      'anchor',
      'hyperlink',
      'text link',
      'href',
      'url',
      'external link',
      'link button',
      'onPress',
    ],
  },
  {
    slug: 'navigation-rail',
    title: 'Navigation rail',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'Top-level destinations along the start edge, collapsed or expanded, in medium windows.',
    propsComponents: ['NavigationRail', 'NavigationRailItem'],
    hooks: ['useNavigationRail'],
    playground: 'full',
    expressive: true,
    related: ['navigation-bar', 'tabs'],
    whenNotToUse: 'In compact windows use a Navigation bar; for in-page sections use Tabs.',
    keywords: ['side navigation', 'sidebar', 'nav rail', 'badge', 'divider', 'centred items'],
  },
  {
    slug: 'navigation-bar',
    title: 'Navigation bar',
    group: 'Navigation',
    railGroup: 'navigation',
    summary: '3–5 destinations along the bottom of compact and medium windows, stacked or inline.',
    propsComponents: ['NavigationBar', 'NavigationBarItem'],
    playground: 'full',
    expressive: true,
    related: ['navigation-rail', 'tabs'],
    whenNotToUse: 'For more than five destinations use a Navigation rail.',
    keywords: ['bottom navigation', 'tab bar', 'bottom bar', 'badge', 'hide on scroll'],
  },
  {
    slug: 'tabs',
    title: 'Tabs',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'Primary and secondary tab rows with a sliding indicator, scrollable when they overflow.',
    propsComponents: ['Tabs', 'Tab'],
    keywords: ['tab bar', 'badge', 'swipe', 'segmented sections'],
    playground: 'full',
    specs: {
      variants: ['primary', 'secondary'],
    },
    related: ['navigation-bar', 'top-app-bar'],
    whenNotToUse: 'For top-level app destinations use a Navigation bar or rail, not tabs.',
  },
  {
    slug: 'top-app-bar',
    title: 'Top app bar',
    group: 'Navigation',
    railGroup: 'navigation',
    summary: 'A header with the screen title and actions, in three sizes, with scroll behaviour.',
    propsComponents: ['TopAppBar'],
    playground: 'full',
    specs: {
      variants: ['small', 'medium', 'large'],
    },
    related: ['toolbars', 'search', 'navigation-rail'],
    keywords: [
      'header',
      'transparent app bar',
      'scrolled colour',
      'scrolled color',
      'app bar chips row',
      'chips under the title',
      'bottom row',
      'collapsing toolbar',
      'component tokens',
    ],
    whenNotToUse: 'For actions tied to content rather than the screen, use a Toolbar.',
  },
  {
    slug: 'search',
    title: 'Search',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'A search bar that opens a full-screen view on phones and a docked view on larger windows, and an app bar with search.',
    propsComponents: ['SearchBar', 'SearchAppBar'],
    playground: 'full',
    specs: {
      variants: ['auto', 'docked', 'full-screen'],
    },
    related: ['search-field', 'top-app-bar', 'text-field'],
    keywords: [
      'search view',
      'docked search',
      'full-screen search',
      'search results',
      'component tokens',
    ],
    whenNotToUse:
      'To filter content in place use a Search field; for a search inside a form use a Text field.',
  },
  {
    slug: 'toolbars',
    title: 'Toolbars',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'Docked and floating toolbars of related actions, with an optional FAB, scroll collapse and scroll exit.',
    propsComponents: ['FloatingToolbar', 'DockedToolbar', 'ToolbarFab'],
    hooks: ['useToolbarScrollExpansion', 'useToolbarScrollExit'],
    playground: 'full',
    expressive: true,
    specs: {
      variants: ['docked', 'floating'],
    },
    related: ['top-app-bar', 'fab', 'icon-button'],
    keywords: ['bottom app bar', 'action bar', 'overflow menu', 'scroll'],
    whenNotToUse: 'For the screen title and global actions use a Top app bar.',
  },
  {
    slug: 'alert',
    title: 'Alert',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary:
      "A message that stays until it's resolved: a form's error, a page's warning, a system notice. Error, info, success, warning and neutral, tonal or outlined. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['Alert'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-corner-medium',
      variants: ['tonal', 'outlined'],
    },
    related: ['snackbar', 'dialog', 'empty-state'],
    whenNotToUse:
      'For brief feedback use a Snackbar; for one field, its error text; for a decision that blocks the page, a Dialog.',
    keywords: [
      'alert',
      'banner',
      'notice',
      'message',
      'error message',
      'callout',
      'warning',
      'success',
    ],
  },
  {
    slug: 'snackbar',
    title: 'Snackbar',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary: 'A brief message with an optional action and dismiss, queued through a host.',
    propsComponents: ['Snackbar', 'SnackbarHost'],
    hooks: ['useSnackbarHostState'],
    playground: 'full',
    related: ['dialog', 'progress'],
    whenNotToUse:
      'For a message that must be acknowledged use a Dialog; for persistent status use inline text.',
  },
  {
    slug: 'progress',
    title: 'Progress indicators',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary: 'Linear and circular indicators, determinate or indeterminate, flat or wavy.',
    propsComponents: ['LinearProgressIndicator', 'CircularProgressIndicator'],
    playground: 'full',
    expressive: true,
    specs: {
      variants: ['linear', 'circular'],
    },
    related: ['loading-indicator', 'snackbar'],
    whenNotToUse: 'For a short indeterminate wait (under 5 seconds) prefer the Loading indicator.',
    keywords: [
      'progress bar',
      'spinner',
      'indeterminate',
      'thickness',
      'thick',
      'wavy',
      'stop indicator',
      'circular size',
      'component tokens',
    ],
  },
  {
    slug: 'load-more',
    title: 'Load more',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary:
      'The end of a list loaded a page at a time: loads as the end comes near, with Load more, a loading state and Retry. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['LoadMore'],
    playground: 'full',
    pro: true,
    related: ['loading-indicator', 'skeleton', 'list'],
    whenNotToUse: 'For numbered pages people jump between, use pagination.',
    keywords: [
      'infinite scroll',
      'pagination',
      'load more',
      'paging',
      'next page',
      'retry',
      'feed',
    ],
  },
  {
    slug: 'loading-indicator',
    title: 'Loading indicator',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary: 'An Expressive shape that morphs while it rotates; replaces the spinning circle.',
    propsComponents: ['LoadingIndicator'],
    playground: 'full',
    expressive: true,
    specs: {
      variants: ['default', 'contained'],
      shape: 'rounded-corner-full',
    },
    related: ['progress'],
    whenNotToUse: 'When progress can be measured, use a determinate Progress indicator instead.',
  },
  {
    slug: 'pull-to-refresh',
    title: 'Pull to refresh',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary:
      'Pull down at the top of a list or page to reload it, with a contained loading indicator that follows the pull.',
    propsComponents: ['PullToRefresh'],
    playground: 'full',
    expressive: true,
    specs: { shape: 'rounded-corner-full', elevation: 'level0' },
    related: ['loading-indicator', 'list', 'top-app-bar'],
    whenNotToUse:
      'For content that rarely changes, or as the only way to refresh: always offer a refresh button too.',
    keywords: [
      'refresh',
      'reload',
      'pull down',
      'swipe to refresh',
      'swipe down',
      'update feed',
      'pull to reload',
      'ptr',
    ],
  },
  {
    slug: 'skeleton',
    title: 'Skeleton',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary:
      'A placeholder in the shape of loading content, pure CSS with pulse or shimmer. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Skeleton', 'SkeletonGroup'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-corner-small',
      variants: ['rectangle', 'text', 'circle'],
    },
    related: ['loading-indicator', 'progress'],
    whenNotToUse:
      'When the shape of the coming content is unknown, or a whole page is loading, use the Loading indicator.',
  },
  {
    slug: 'empty-state',
    title: 'Empty state',
    group: 'Feedback & pickers',
    railGroup: 'feedback',
    summary:
      "Fills a region with nothing to show: no posts yet, no results, coming soon, or couldn't load with a retry. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['EmptyState'],
    playground: 'full',
    pro: true,
    specs: {
      shape: 'rounded-full',
      variants: ['plain', 'filled', 'elevated', 'outlined'],
    },
    related: ['card', 'skeleton', 'snackbar'],
    whenNotToUse:
      'While content loads, use a Skeleton; for feedback about an action, a Snackbar; for a form field, helper text.',
    keywords: [
      'empty',
      'empty state',
      'no results',
      'no data',
      'blank',
      'zero state',
      'nothing here',
      'placeholder',
      'error state',
      'retry',
    ],
  },
  {
    slug: 'date-picker',
    title: 'Date picker',
    group: 'Feedback & pickers',
    railGroup: 'pickers',
    summary:
      'Pick a single date or a range on a month grid or by typing, docked below a field or in a dialog.',
    propsComponents: ['DatePicker', 'DateRangePicker', 'DateField'],
    playground: 'full',
    related: ['time-picker', 'picker-dialog', 'text-field'],
    whenNotToUse:
      'For a date far in the past or future, such as a date of birth, use the docked DateField or the typed input rather than the calendar.',
    keywords: [
      'calendar',
      'date field',
      'date input',
      'typed date',
      'day or month first',
      'date of birth',
      'birthday',
      'docked',
      'date range',
      'day',
      'month',
      'year',
    ],
  },
  {
    slug: 'time-picker',
    title: 'Time picker',
    group: 'Feedback & pickers',
    railGroup: 'pickers',
    summary: 'Pick an hour and minute on a clock dial or by typing, 12- or 24-hour.',
    propsComponents: ['TimePicker', 'TimePickerModeToggle'],
    hooks: ['useTimePickerRoom'],
    playground: 'full',
    related: ['date-picker', 'picker-dialog'],
    whenNotToUse: 'For a rough time of day, a Select of presets may be simpler than a clock dial.',
    keywords: [
      'clock',
      'dial',
      'hour',
      'minute',
      'time input',
      'alarm',
      'am pm',
      '24-hour',
      'useTimePickerRoom',
    ],
  },
  {
    slug: 'picker-dialog',
    title: 'Picker dialog',
    group: 'Feedback & pickers',
    railGroup: 'pickers',
    summary:
      'The modal form of a date or time picker, with confirm, dismiss and mode-toggle slots.',
    propsComponents: ['PickerDialog', 'PickerDialogConfirmButton'],
    playground: 'full',
    related: ['date-picker', 'time-picker', 'dialog'],
    whenNotToUse: 'When the picker can sit inline in the layout, the docked form avoids a modal.',
    keywords: [
      'modal date picker',
      'full screen',
      'time picker dialog',
      'save',
      'confirm',
      'confirm button',
      'ok',
    ],
  },
  {
    slug: 'data-table',
    title: 'Data table',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Browse, sort, filter, select and act on records, from the browser or a server, with saved views and a compact form. Not an M3 component (@windmorph/react-pro).',
    propsComponents: [
      'DataTable',
      'DataTableToolbar',
      'DataTableView',
      'DataTablePagination',
      'DataTableFilterChips',
      'DataTableFilterDialog',
      'DataTableColumnSettings',
    ],
    playground: 'full',
    pro: true,
    hooks: ['useDataTable'],
    types: [
      'ColumnDef',
      'TableState',
      'DataTableRowAction',
      'DataTableCompactRow',
      'DataTableExtraChip',
    ],
    exports: ['repairTableState'],
    related: ['data-grid', 'list', 'tree-view'],
    whenNotToUse: 'To edit cell by cell use a DataGrid; for single-column items, a List.',
    keywords: [
      'table',
      'datagrid',
      'sort',
      'filter',
      'pagination',
      'columns',
      'column width',
      'bulk actions',
      'server side',
    ],
  },
  {
    slug: 'data-grid',
    title: 'Data grid',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'Spreadsheet-style editing, virtualized both ways, with typed editors, validation, keyboard ranges, and copy and paste. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['DataGrid'],
    playground: 'full',
    pro: true,
    types: [
      'DataGridColumn',
      'DataGridSelection',
      'DataGridCellChange',
      'DataGridCellState',
      'DataGridSummaryRow',
      'DataGridPastedCell',
    ],
    related: ['data-table', 'text-field'],
    whenNotToUse: 'To browse and act on rows use a DataTable.',
    keywords: ['spreadsheet', 'editable table', 'cells', 'virtualized', 'excel', 'copy paste'],
  },
  {
    slug: 'tree-view',
    title: 'Tree view',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'A hierarchy of rows that open and fold, with selection, their own controls and children that load. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['TreeView', 'TreeViewItemContent'],
    playground: 'full',
    pro: true,
    types: ['TreeViewNode'],
    related: ['list', 'accordion'],
    whenNotToUse: 'For a flat set use a List; for sections of content, an Accordion.',
    keywords: ['tree', 'hierarchy', 'folders', 'treegrid', 'nested', 'expand'],
  },
  {
    slug: 'popover',
    title: 'Popover',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'An anchored panel of any content, with managed focus and light dismiss, that fills the window on a phone. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Popover', 'PopoverTrigger'],
    playground: 'full',
    pro: true,
    related: ['menu', 'tooltip', 'dialog'],
    whenNotToUse:
      'For a list of actions use a Menu; for a few words, a Tooltip; for a task that needs full attention, a Dialog.',
    keywords: ['popup', 'flyout', 'anchored', 'overlay', 'dropdown panel'],
  },
  {
    slug: 'copy-field',
    title: 'Copy field',
    group: 'Inputs & selection',
    railGroup: 'inputs',
    summary:
      'A read-only value with a copy button and its own confirmation. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['CopyField'],
    playground: 'full',
    pro: true,
    related: ['text-field', 'snackbar'],
    whenNotToUse: 'To let someone type, use a TextField.',
    keywords: ['clipboard', 'copy', 'invite link', 'read only', 'api key'],
  },
  {
    slug: 'confirm-dialog',
    title: 'Confirm dialog',
    group: 'Containment & overlays',
    railGroup: 'containment',
    summary:
      'One dialog for "are you sure?": a question, what will happen, and two actions, locked while the action runs, with a failure kept inside it. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ConfirmDialog', 'ConfirmDialogActions'],
    playground: 'full',
    pro: true,
    related: ['dialog', 'alert', 'snackbar'],
    whenNotToUse:
      "For anything that isn't a yes-or-no decision use a Dialog; for an action that can be undone, do it and offer Undo in a Snackbar.",
    keywords: [
      'alert dialog',
      'are you sure',
      'delete confirmation',
      'confirmation',
      'destructive',
      'unsaved changes',
      'discard',
    ],
  },
  {
    slug: 'side-panel-rail',
    title: 'Side panel rail',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'A strip of icon links or buttons at the end edge of the window that hides to a small tab. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['SidePanelRail', 'SidePanelRailItem'],
    playground: 'full',
    pro: true,
    related: ['sheets', 'navigation-rail', 'navigation-rail-group'],
    whenNotToUse: 'For an app’s primary destinations, use a NavigationRail.',
    keywords: ['side panel', 'secondary navigation', 'tools', 'hide', 'collapse'],
  },
  {
    slug: 'navigation-rail-group',
    title: 'Navigation rail group',
    group: 'Navigation',
    railGroup: 'navigation',
    summary:
      'A rail destination that opens a secondary column of links on hover or focus, and folds as an accordion in an expanded rail. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['NavigationRailGroup', 'NavigationRailGroupItem'],
    playground: 'full',
    pro: true,
    related: ['navigation-rail', 'accordion'],
    whenNotToUse: 'With a handful of destinations, use NavigationRailItem alone.',
    keywords: [
      'sidebar',
      'secondary navigation',
      'submenu',
      'flyout',
      'nested navigation',
      'groups',
    ],
  },
  {
    slug: 'calendar',
    title: 'Calendar',
    group: 'Feedback & pickers',
    railGroup: 'pickers',
    summary:
      'An event calendar with month, week, day, agenda, resource schedule and timeline views, in any time zone. Not an M3 component (@windmorph/react-pro).',
    propsComponents: [
      'Calendar',
      'CalendarToolbar',
      'CalendarMonthView',
      'CalendarTimeGridView',
      'CalendarAgendaView',
      'CalendarTimelineView',
      'CalendarEvent',
    ],
    playground: 'full',
    pro: true,
    hooks: ['useCalendarState'],
    types: [
      'CalendarEventInput',
      'CalendarEntry',
      'CalendarResource',
      'CalendarBusinessHours',
      'CalendarBlockedRange',
      'CalendarRange',
      'CalendarEventChange',
      'CalendarCellInfo',
    ],
    related: ['date-picker', 'time-field'],
    whenNotToUse: 'To pick one date in a form, use a DatePicker.',
    keywords: [
      'events',
      'schedule',
      'scheduler',
      'agenda',
      'timeline',
      'bookings',
      'appointments',
      'resources',
    ],
  },
  {
    slug: 'time-field',
    title: 'Time field',
    group: 'Feedback & pickers',
    railGroup: 'pickers',
    summary: 'A compact field that takes what people type, with the time picker a press away.',
    propsComponents: ['TimeField'],
    playground: 'full',
    exports: ['Time', 'parseTime'],
    related: ['time-picker', 'date-picker', 'text-field'],
    whenNotToUse: 'For a single, deliberate choice, a TimePicker in a PickerDialog alone suits.',
    keywords: [
      'time input',
      'hours',
      'clock',
      '24 hour',
      'am pm',
      'docked',
      'time list',
      'dropdown',
    ],
  },
  {
    slug: 'stat-tile',
    title: 'Stat tile',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      'One number and how it moved: what it is, the figure, its change against something, and a small trend under the number. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['StatTile', 'Sparkline'],
    playground: 'full',
    pro: true,
    related: ['meter', 'line-chart', 'chart-frame'],
    whenNotToUse:
      'For a value against a limit, use a Meter; for how something changed over time in detail, a Line chart.',
    keywords: [
      'kpi',
      'metric',
      'scorecard',
      'big number',
      'sparkline',
      'trend',
      'dashboard',
      'figure',
      'change',
      'delta',
    ],
  },
  {
    slug: 'meter',
    title: 'Meter',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      'A value on a known scale, such as storage used or a quota, with a warning past a threshold said in words, never by colour alone. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['Meter', 'MeterList'],
    playground: 'full',
    pro: true,
    related: ['stat-tile', 'progress', 'segmented-bar'],
    whenNotToUse:
      "For a task's progress, use a Progress indicator; for one whole split into parts, a Segmented bar.",
    keywords: ['gauge', 'quota', 'usage', 'limit', 'capacity', 'storage', 'threshold', 'level'],
  },
  {
    slug: 'line-chart',
    title: 'Line chart',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      'Lines over time: one subject with a wash under it and others to compare with, read by pointer, finger and keyboard. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['LineChart', 'ChartLegend', 'ChartTooltip'],
    playground: 'full',
    pro: true,
    related: ['bar-chart', 'stat-tile', 'chart-frame'],
    whenNotToUse:
      'For a total made of parts over time, use a Bar chart; for one number and its trend, a Stat tile.',
    keywords: [
      'line graph',
      'time series',
      'trend',
      'over time',
      'target',
      'budget',
      'threshold',
      'reference line',
      'projection',
      'forecast',
      'graph',
      'plot',
      'comparison',
      'series',
    ],
  },
  {
    slug: 'bar-chart',
    title: 'Bar chart',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      'Columns over places: one series, or several stacked into a total, read by pointer, finger and keyboard. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['BarChart', 'ChartLegend', 'ChartTooltip'],
    playground: 'full',
    pro: true,
    related: ['line-chart', 'ranked-bars', 'chart-frame'],
    whenNotToUse:
      'To rank parts against each other, use Ranked bars; for a trend across many places, a Line chart.',
    keywords: ['column chart', 'stacked bars', 'graph', 'totals', 'over time', 'series'],
  },
  {
    slug: 'segmented-bar',
    title: 'Segmented bar',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      "One whole in a few parts, as a bar that prints its figures or a thin bar above a list of the parts; parts with an order can take the theme's ramp, lightest to darkest (the reverse in dark mode). Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['SegmentedBar', 'SegmentedList'],
    playground: 'full',
    pro: true,
    related: ['ranked-bars', 'meter', 'chart-frame'],
    whenNotToUse:
      "To compare parts that don't add up to a whole, use Ranked bars; for a value against a limit, a Meter.",
    keywords: [
      'stacked bar',
      'share',
      'breakdown',
      'composition',
      'parts of a whole',
      'percentage',
      'pie chart',
      'donut',
    ],
  },
  {
    slug: 'ranked-bars',
    title: 'Ranked bars',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      "Parts compared on one scale, largest first, with the rest in one row last; and a funnel's steps with each one's share of the step before. Not an M3 component (@windmorph/react-pro).",
    propsComponents: ['RankedBars', 'FunnelBars'],
    playground: 'full',
    pro: true,
    related: ['segmented-bar', 'bar-chart', 'chart-frame'],
    whenNotToUse:
      'For parts that make up one whole, use a Segmented bar; for change over time, a Bar chart or Line chart.',
    keywords: [
      'bar list',
      'leaderboard',
      'top items',
      'ranking',
      'funnel',
      'conversion',
      'drop-off',
      'horizontal bars',
    ],
  },
  {
    slug: 'chart-frame',
    title: 'Chart frame',
    group: 'Charts',
    railGroup: 'charts',
    summary:
      'The card a chart sits in: its title names the chart, a switch shows the same numbers as a table, and it has empty, loading, pending and error states. Not an M3 component (@windmorph/react-pro).',
    propsComponents: ['ChartFrame'],
    playground: 'full',
    pro: true,
    related: ['line-chart', 'bar-chart', 'data-table'],
    whenNotToUse:
      'A chart that needs no title or table, such as a sparkline in a tile, can stand on its own.',
    keywords: [
      'chart card',
      'chart container',
      'data table view',
      'loading',
      'empty state',
      'error',
      'dashboard card',
    ],
  },
  {
    slug: 'primitives',
    title: 'Primitives',
    group: 'Primitives',
    railGroup: 'primitives',
    summary:
      'The internal building blocks M3 components are made from, exported for custom controls.',
    keywords: ['shapes', 'static shapes', 'shape morph', 'custom component'],
    propsComponents: [],
    exports: [
      'AnimatedNumber',
      'staggerDelays',
      'resample',
      'toAriaPlacement',
      'closedByOverlayOptions',
      'ButtonBase',
      'LinkElement',
      'isLinkProps',
      'linkRel',
      'Surface',
      'surfaceStyles',
      'TouchTarget',
      'Overlay',
      'FieldLabel',
      'SupportingText',
      'ErrorText',
      'CharacterCounter',
      'FieldErrorIcon',
      'SelectionControl',
      'selectionControlStyles',
      'getM3Spring',
      'springWithVelocityToLinearEasing',
      'springProgressWithVelocity',
      'TriggerContext',
      'DomDirectionLocale',
      'localeWithDirection',
      'morphPathAt',
      'getMorph',
      'RoundedPolygon',
      'CornerRounding',
      'Cubic',
      'Morph',
      'MaterialShapes',
      'materialShapeNames',
      'polygonToPath',
      'morphToPath',
      'cubicsToPath',
      'splitRootProps',
      'RootDOMProps',
      'WrapperRootDOMProps',
      'DescriptionAria',
      'pickWidgetAria',
      'pickDescriptionAria',
      'splitDataAttributes',
      'sliderThumbInputProps',
      'sliderArrowRaises',
      'mergeDataTokens',
      'ThemeScopeContext',
      'generateSchemeColors',
      'themeSelector',
      'MaterialShapePath',
      'materialShapePaths',
      'materialShapeMask',
      'circleShape',
      'cookie12SidedShape',
      'defineComponentTokens',
      'componentTokensCss',
      'closeOnBackEnabled',
    ],
    hooks: [
      'useM3SpringValue',
      'useM3SpringValues',
      'useEntrance',
      'useKeepPressedInPlace',
      'useNearestReveal',
      'usePageHeight',
      'useReorder',
      'useSliderTouchTrack',
      'useScrollRestoration',
      'useCloseOnBack',
      'useScrollKeys',
      'useLabels',
      'useRevealEntering',
      'useLinkElement',
      'useNestedOverlayState',
      'useModalOpen',
      'useOpenPopupBoxes',
      'useOpenSurface',
      'useM3Interaction',
      'useM3Morph',
      'useM3Spring',
      'usePresence',
      'useKeyboardInset',
      'useTriggerProps',
    ],
  },
];

/** The catalog keyed by slug. */
export const COMPONENT_META_MAP: Record<string, ComponentMeta> = Object.fromEntries(
  COMPONENT_META.map((meta) => [meta.slug, meta]),
);

/**
 * The pages in a rail group, in alphabetical order by title, so the flyout, the drawer and
 * the gallery list them the same way.
 */
export const pagesInRailGroup = (id: RailGroupId): ComponentMeta[] =>
  COMPONENT_META.filter((meta) => meta.railGroup === id).sort((a, b) =>
    a.title.localeCompare(b.title, 'en'),
  );

/**
 * The rail groups shown in the Browse-components gallery: every rail group EXCEPT the
 * `primitives` reference page (which is a building-block reference, not a component family).
 * This is the single source of truth for the gallery, so its card count and category count
 * stay in step with the homepage stat.
 */
export const GALLERY_RAIL_GROUPS: RailGroup[] = RAIL_GROUPS.filter(
  (group) => group.id !== 'primitives',
);

/**
 * The homepage "Components" stat and the Browse-components gallery card count: the number of
 * component GALLERY PAGES (component families), i.e. every documented page except the
 * Primitives reference. Computed from the catalog, never a literal — this is the exact
 * number of cards the gallery renders.
 */
export const COMPONENT_PAGE_COUNT = COMPONENT_META.filter(
  (meta) => meta.railGroup !== 'primitives',
).length;

/** The number of gallery categories (non-primitive rail groups), for honest hero copy. */
export const CATEGORY_COUNT = GALLERY_RAIL_GROUPS.length;

/**
 * Each M3 component page's counterpart on m3.material.io (the path under `/components/`),
 * linked from its Guidelines tab. Windmorph Pro components aren't part of M3, so they have
 * none; neither does the Primitives reference.
 */
export const M3_GUIDELINES: Record<string, string> = {
  button: 'buttons',
  'icon-button': 'icon-buttons',
  'button-group': 'button-groups',
  'split-button': 'split-button',
  fab: 'floating-action-button',
  'fab-menu': 'fab-menu',
  'text-field': 'text-fields',
  select: 'menus',
  autocomplete: 'menus',
  checkbox: 'checkbox',
  'radio-group': 'radio-button',
  switch: 'switch',
  slider: 'sliders',
  chips: 'chips',
  card: 'cards',
  dialog: 'dialogs',
  menu: 'menus',
  tooltip: 'tooltips',
  sheets: 'bottom-sheets',
  list: 'lists',
  carousel: 'carousel',
  badge: 'badges',
  divider: 'divider',
  'navigation-rail': 'navigation-rail',
  'navigation-bar': 'navigation-bar',
  tabs: 'tabs',
  'top-app-bar': 'app-bars',
  search: 'search',
  toolbars: 'toolbars',
  snackbar: 'snackbar',
  progress: 'progress-indicators',
  'loading-indicator': 'loading-indicator',
  'date-picker': 'date-pickers',
  'time-picker': 'time-pickers',
  'picker-dialog': 'date-pickers',
};

/** The m3.material.io guidelines URL for a component page, if it has one. */
export function m3GuidelinesUrl(slug: string): string | null {
  const path = M3_GUIDELINES[slug];
  return path ? `https://m3.material.io/components/${path}/overview` : null;
}
