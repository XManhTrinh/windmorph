import type { ComponentSpecData } from './types';

/** Spec data for the Windmorph Pro inputs, by page slug. */
export const INPUTS_PRO_SPEC: Record<string, ComponentSpecData> = {
  'media-time-slider': {
    covers: [
      {
        name: 'The position, the loaded ranges and the time under the pointer',
        kind: 'configuration',
        examples: ['media-time-slider/media-time-slider-states'],
      },
      {
        name: 'An hour-long media (`h:mm:ss`) and a length not known yet',
        kind: 'configuration',
        examples: ['media-time-slider/media-time-slider-states'],
      },
      {
        name: 'A player that seeks on `onChangeEnd`',
        kind: 'use case',
        examples: ['media-time-slider/media-time-slider-player'],
      },
      {
        name: 'A picture of the moment, a curve and marks (`preview`, `graph`, `marks`)',
        kind: 'configuration',
        examples: ['media-time-slider/media-time-slider-moments'],
      },
      {
        name: 'Over a video, in a dark `ThemeScope`',
        kind: 'use case',
        examples: ['media-time-slider/media-time-slider-video'],
      },
    ],
    extensions: [
      {
        item: 'Built to the M3 slider, for media',
        note: 'M3 has no media components and its slider tracks start at 16px; this one is a 4px bar that grows to 8px with a handle while active, in the slider’s colour roles and springs, with a 48px target and the core slider’s touch handling.',
      },
    ],
  },
  'copy-field': {
    covers: [
      {
        name: 'Filled and outlined (`variant`)',
        kind: 'variant',
        examples: ['copy-field/copy-field-variants'],
      },
      {
        name: 'Copying something other than what shows (`copyValue`)',
        kind: 'configuration',
        examples: ['copy-field/copy-field-masked'],
      },
    ],
  },
  'message-field': {
    covers: [
      {
        name: 'Variants: filled, tonal and outlined',
        kind: 'variant',
        examples: ['message-field/message-field-variants'],
      },
      {
        name: 'Sizes: sm, md and lg',
        kind: 'configuration',
        examples: ['message-field/message-field-variants'],
      },
      {
        name: 'Opens on focus, with tools and a standard Send',
        kind: 'configuration',
        examples: ['message-field/message-field-comment'],
      },
      {
        name: 'Reply banner, attachments and an empty action',
        kind: 'configuration',
        examples: ['message-field/message-field-chat'],
      },
      {
        name: 'Docked as a footer',
        kind: 'configuration',
        examples: ['message-field/message-field-docked'],
      },
      {
        name: 'Character limit, label, supporting text and error',
        kind: 'configuration',
        examples: ['message-field/message-field-limit'],
      },
      {
        name: 'Send on Ctrl or ⌘ + Enter',
        kind: 'configuration',
        examples: ['message-field/message-field-limit'],
      },
      {
        name: 'Suggestions while typing: people, tags and emoji (`mentions`, `tags`, `emojiSuggestions`)',
        kind: 'configuration',
        examples: ['message-field/message-field-suggestions'],
      },
      {
        name: 'Comments and chat',
        kind: 'use case',
        examples: ['message-field/message-field-comment', 'message-field/message-field-chat'],
      },
      {
        name: 'A trigger that opens a composer (`MessageFieldTrigger`)',
        kind: 'use case',
        examples: ['message-field/message-field-trigger'],
      },
    ],
    extensions: [
      {
        item: 'Built on the M3 search bar and text field',
        note: 'A pill like the search bar that grows into a rounded box over several lines, with the text field’s colour roles, a counter and error text; M3 has no message composer of its own.',
      },
    ],
  },
  'emoji-picker': {
    covers: [
      {
        name: 'The panel on its own (`EmojiPicker`)',
        kind: 'configuration',
        examples: ['emoji-picker/emoji-picker-panel', 'emoji-picker/emoji-picker-custom'],
      },
      {
        name: 'In a message field’s tools, inserting at the caret',
        kind: 'use case',
        examples: ['emoji-picker/emoji-picker-message-field'],
      },
      {
        name: 'Popover, bottom sheet or docked in the keyboard’s place (`presentation`)',
        kind: 'configuration',
        examples: ['emoji-picker/emoji-picker-message-field', 'emoji-picker/emoji-picker-status'],
      },
      {
        name: 'A one-off pick that closes (`closeOnSelect`)',
        kind: 'configuration',
        examples: ['emoji-picker/emoji-picker-status'],
      },
      {
        name: 'Custom emoji and their text (`custom`, `customText`)',
        kind: 'configuration',
        examples: ['emoji-picker/emoji-picker-custom'],
      },
      {
        name: 'Another language’s data and words (`loadData`, `locale`, `LabelsProvider`)',
        kind: 'configuration',
        examples: ['emoji-picker/emoji-picker-german'],
      },
      {
        name: 'Emoji suggested after a colon in a message field (`createEmojiSuggestions`)',
        kind: 'use case',
        examples: ['emoji-picker/emoji-picker-suggestions'],
      },
    ],
    extensions: [
      {
        item: 'Not an M3 component',
        note: 'M3 has no emoji picker; it is drawn with M3’s surface roles, the core’s secondary Tabs, SearchField, Menu, IconButton and BottomSheet, and the type scale.',
      },
      {
        item: 'Only what the device draws',
        note: 'Emoji newer than the device’s font, and flags where they draw as two letters, are hidden, found once per page with nothing stored.',
      },
    ],
  },
  'rich-message-field': {
    covers: [
      {
        name: 'Formatting toolbar on demand (`formatting="toggle"`)',
        kind: 'configuration',
        examples: ['rich-message-field/rich-message-field-comment'],
      },
      {
        name: 'Formatting toolbar always shown, at the top',
        kind: 'configuration',
        examples: ['rich-message-field/rich-message-field-post'],
      },
      {
        name: 'Mentions',
        kind: 'configuration',
        examples: ['rich-message-field/rich-message-field-mentions'],
      },
      {
        name: 'Tags and emoji suggested while typing (`tags`, `emojiSuggestions`)',
        kind: 'configuration',
        examples: ['rich-message-field/rich-message-field-suggestions'],
      },
      {
        name: 'Showing what it wrote (`FormattedText`)',
        kind: 'use case',
        examples: [
          'rich-message-field/rich-message-field-comment',
          'rich-message-field/rich-message-field-mentions',
        ],
      },
      {
        name: "A post's composer",
        kind: 'use case',
        examples: ['rich-message-field/rich-message-field-post'],
      },
      {
        name: 'In a dialog, with a smaller corner than the dialog’s (`--wm-message-field-grown-corner`)',
        kind: 'use case',
        examples: ['rich-message-field/rich-message-field-dialog'],
      },
    ],
    extensions: [
      {
        item: 'Formatting as you type',
        note: 'The message field’s frame with a rich-text editor (Tiptap, an optional peer dependency), handing out plain markers that `FormattedText` shows.',
      },
    ],
  },
  'file-trigger': {
    covers: [
      {
        name: 'Any library button as the trigger',
        kind: 'configuration',
        examples: ['file-trigger/file-trigger-photo'],
      },
      {
        name: 'File types (`accept`)',
        kind: 'configuration',
        examples: ['file-trigger/file-trigger-photo', 'file-trigger/file-trigger-folder'],
      },
      {
        name: 'The camera on phones (`capture`)',
        kind: 'configuration',
        examples: ['file-trigger/file-trigger-photo'],
      },
      {
        name: 'Several files or a folder (`multiple`, `directory`)',
        kind: 'configuration',
        examples: ['file-trigger/file-trigger-folder'],
      },
      {
        name: 'From a menu item (`useFileTrigger`)',
        kind: 'use case',
        examples: ['file-trigger/file-trigger-menu'],
      },
    ],
  },
  'image-crop': {
    covers: [
      {
        name: 'In a dialog (`ImageCropDialog`)',
        kind: 'variant',
        examples: ['image-crop/image-crop-avatar'],
      },
      {
        name: 'Inline (`ImageCropper`)',
        kind: 'variant',
        examples: ['image-crop/image-crop-inline'],
      },
      {
        name: 'Round avatar guide',
        kind: 'configuration',
        examples: ['image-crop/image-crop-avatar'],
      },
      {
        name: 'Frame aspect ratio',
        kind: 'configuration',
        examples: ['image-crop/image-crop-inline'],
      },
      {
        name: 'Saving with progress (`pending`, `progress`)',
        kind: 'configuration',
        examples: ['image-crop/image-crop-avatar'],
      },
    ],
    extensions: [
      {
        item: 'Built on the M3 dialog',
        note: 'Full screen with the M3 full-screen dialog’s header on compact windows, and a basic dialog on larger ones.',
      },
    ],
  },
  'media-upload-grid': {
    covers: [
      {
        name: 'Grid layout',
        kind: 'variant',
        examples: ['media-upload-grid/media-upload-grid-composer'],
      },
      {
        name: 'Row layout',
        kind: 'variant',
        examples: ['media-upload-grid/media-upload-grid-row'],
      },
      {
        name: 'Upload progress, error and retry (`retryable`)',
        kind: 'configuration',
        examples: ['media-upload-grid/media-upload-grid-composer'],
      },
      {
        name: 'Sorting by drag, the other tiles sliding aside, and a menu per photo',
        kind: 'configuration',
        examples: ['media-upload-grid/media-upload-grid-composer'],
      },
      {
        name: 'A limit on photos (`maxItems`)',
        kind: 'configuration',
        examples: [
          'media-upload-grid/media-upload-grid-composer',
          'media-upload-grid/media-upload-grid-row',
        ],
      },
      {
        name: 'Disabled',
        kind: 'configuration',
        examples: ['media-upload-grid/media-upload-grid-disabled'],
      },
      {
        name: 'Videos, and opening a tile in the viewer (`onAction` with the tile)',
        kind: 'configuration',
        examples: ['media-upload-grid/media-upload-grid-video'],
      },
    ],
    extensions: [
      {
        item: 'Videos and a waiting state',
        note: "A video (`kind: 'video'`) shows your poster with a play mark and its length, and the grid never loads the video; `status: 'queued'` shows a quiet Waiting chip, and `statusText` a tile's own words for its state.",
      },
      {
        item: 'Opening a tile',
        note: "With `onAction`, a press, Enter or Space opens a tile, and the tile is handed on for the viewer's `origin`; a drag still reorders, and Alt + Enter (Option + Enter on Apple devices) picks it up from the keyboard.",
      },
      {
        item: 'Making room while a photo is dragged',
        note: "The other tiles slide aside to open the place the photo will land, for mouse, touch and keyboard drags, and the photo under the pointer is drawn at M3's dragged elevation; `onReorder` gets exactly the order shown.",
      },
    ],
  },
  'phone-field': {
    covers: [
      {
        name: 'Variants: filled (default) and outlined',
        kind: 'variant',
        examples: ['phone-field/phone-field-variants'],
      },
      {
        name: 'Priority countries and a starting country',
        kind: 'configuration',
        examples: ['phone-field/phone-field-signup'],
      },
      {
        name: 'Invalid number',
        kind: 'configuration',
        examples: ['phone-field/phone-field-variants'],
      },
      {
        name: 'Flags',
        kind: 'configuration',
        examples: ['phone-field/phone-field-flags'],
      },
      {
        name: 'Required, read-only and disabled',
        kind: 'configuration',
        examples: ['phone-field/phone-field-states'],
      },
      {
        name: 'Country names in another language (`locale`)',
        kind: 'configuration',
        examples: ['phone-field/phone-field-states'],
      },
      {
        name: 'Density, 56 to 44px (`density`)',
        kind: 'configuration',
        examples: ['phone-field/phone-field-density'],
      },
      {
        name: 'A phone number at sign-up',
        kind: 'use case',
        examples: ['phone-field/phone-field-signup'],
      },
    ],
    extensions: [
      {
        item: 'Built on the M3 text field and select',
        note: 'The number is a `TextField`, and the country a searchable `Select` that opens as the M3 menu on medium and larger windows and as a bottom sheet on compact ones.',
      },
    ],
  },
  'pin-input': {
    covers: [
      {
        name: 'Variants: outlined and filled',
        kind: 'variant',
        examples: ['pin-input/pin-input-variants'],
      },
      {
        name: 'Sizes: small, medium and large',
        kind: 'configuration',
        examples: ['pin-input/pin-input-variants'],
      },
      {
        name: 'Corners from the M3 shape scale',
        kind: 'configuration',
        examples: ['pin-input/pin-input-corners', 'pin-input/pin-input-pin'],
      },
      {
        name: 'Character sets: numeric, alphabetic and alphanumeric',
        kind: 'configuration',
        examples: ['pin-input/pin-input-corners', 'pin-input/pin-input-groups'],
      },
      {
        name: 'Groups, a separator and a custom pattern',
        kind: 'configuration',
        examples: ['pin-input/pin-input-groups'],
      },
      {
        name: 'Masked',
        kind: 'configuration',
        examples: ['pin-input/pin-input-pin'],
      },
      {
        name: 'Invalid, required, read-only and disabled',
        kind: 'configuration',
        examples: ['pin-input/pin-input-states', 'pin-input/pin-input-verification'],
      },
      {
        name: 'Density, 56 to 44px (`density`)',
        kind: 'configuration',
        examples: ['pin-input/pin-input-density'],
      },
      {
        name: 'A verification code that submits itself',
        kind: 'use case',
        examples: ['pin-input/pin-input-verification'],
      },
    ],
    extensions: [
      {
        item: 'Built on the M3 text field',
        note: 'Each box reads the `--wm-pin-input-*` tokens, whose defaults are the text field’s outlined or filled tokens, so a text field theme restyles it too. One real input sits over the boxes, so autofill, paste and screen readers see a single field.',
      },
    ],
  },
};
