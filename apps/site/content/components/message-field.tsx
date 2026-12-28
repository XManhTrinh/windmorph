import type { ComponentDoc } from './doc';
import { messageFieldTokenSet } from '@windmorph/react-pro';
import { mentionListTokenSet } from '@windmorph/react-pro/rich-text';
import { ExampleViewer } from '../../components/example-viewer';
import { TokenTable } from '../../components/token-table';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { SavedDefault } from '../../components/saved-default';
import { lazyExample } from '../../lib/lazy-example';

const MessageFieldChat = lazyExample('message-field/message-field-chat', 'MessageFieldChat');
const MessageFieldComment = lazyExample(
  'message-field/message-field-comment',
  'MessageFieldComment',
);
const MessageFieldDocked = lazyExample('message-field/message-field-docked', 'MessageFieldDocked');
const MessageFieldLimit = lazyExample('message-field/message-field-limit', 'MessageFieldLimit');
const MessageFieldSuggestions = lazyExample(
  'message-field/message-field-suggestions',
  'MessageFieldSuggestions',
);
const MessageFieldTriggerExample = lazyExample(
  'message-field/message-field-trigger',
  'MessageFieldTriggerExample',
);
const MessageFieldVariants = lazyExample(
  'message-field/message-field-variants',
  'MessageFieldVariants',
);

/** Message field page body: purpose, examples, behaviour, motion, accessibility and tokens. */
export async function MessageFieldBody(): Promise<ComponentDoc> {
  const [comment, chat, suggestions, trigger, variants, docked, limit] = await Promise.all([
    readExampleSource('message-field/message-field-comment.tsx'),
    readExampleSource('message-field/message-field-chat.tsx'),
    readExampleSource('message-field/message-field-suggestions.tsx'),
    readExampleSource('message-field/message-field-trigger.tsx'),
    readExampleSource('message-field/message-field-variants.tsx'),
    readExampleSource('message-field/message-field-docked.tsx'),
    readExampleSource('message-field/message-field-limit.tsx'),
  ]);
  const [commentHtml, chatHtml, suggestionsHtml, triggerHtml, variantsHtml, dockedHtml, limitHtml] =
    await Promise.all([
      highlightSource(comment),
      highlightSource(chat),
      highlightSource(suggestions),
      highlightSource(trigger),
      highlightSource(variants),
      highlightSource(docked),
      highlightSource(limit),
    ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="A comment field"
            code={comment}
            html={commentHtml}
            fileName="message-field-comment.tsx"
          >
            <MessageFieldComment />
          </ExampleViewer>
          <ExampleViewer
            title="A chat composer: a reply banner, attachments and a microphone"
            code={chat}
            html={chatHtml}
            fileName="message-field-chat.tsx"
          >
            <MessageFieldChat />
          </ExampleViewer>
          <ExampleViewer
            title="Suggestions while typing: @ for people, # for tags, : for emoji"
            code={suggestions}
            html={suggestionsHtml}
            fileName="message-field-suggestions.tsx"
          >
            <MessageFieldSuggestions />
          </ExampleViewer>
          <ExampleViewer
            title="The trigger, opening the post composer"
            code={trigger}
            html={triggerHtml}
            fileName="message-field-trigger.tsx"
          >
            <MessageFieldTriggerExample />
          </ExampleViewer>
          <ExampleViewer
            title="Variants and sizes"
            code={variants}
            html={variantsHtml}
            fileName="message-field-variants.tsx"
          >
            <MessageFieldVariants />
          </ExampleViewer>
          <ExampleViewer
            title="Docked as a card's footer once it opens"
            code={docked}
            html={dockedHtml}
            fileName="message-field-docked.tsx"
          >
            <MessageFieldDocked />
          </ExampleViewer>
          <ExampleViewer
            title="A limit, a label and an error; Ctrl or ⌘ + Enter sends"
            code={limit}
            html={limitHtml}
            fileName="message-field-limit.tsx"
          >
            <MessageFieldLimit />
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
            A rounded field for writing something to send: a comment, a reply, a chat message. It is
            a pill on one line, like the search bar, focused or not, and grows into a rounded box as
            the text runs over several lines. Enter sends, a send button grows in with the first
            character, and slots hold an avatar, icon buttons, a reply banner and attachments. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>, so it comes from{' '}
            <InlineCode>@windmorph/react-pro</InlineCode>.{' '}
            <InlineCode>MessageFieldTrigger</InlineCode> is the same look as one button
            (&quot;What&apos;s on your mind?&quot;) that opens a bigger composer, or a link to one
            with <InlineCode>href</InlineCode> or <InlineCode>render</InlineCode>.
          </p>
          <p className="text-body-large text-on-surface-variant">
            Use a <InlineCode>TextField</InlineCode> for form input that is submitted with the rest
            of a form (a bio, an address), and a <InlineCode>SearchBar</InlineCode> for search: it
            has search semantics, a back button and a suggestions view. Use a message field when
            what&apos;s written is sent on its own, straight away.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="behaviour" className="text-headline-small text-on-surface">
            Behaviour
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The text grows from <InlineCode>minRows</InlineCode> (1) to{' '}
              <InlineCode>maxRows</InlineCode> (6), then scrolls inside the field.{' '}
              <InlineCode>value</InlineCode> / <InlineCode>onChange</InlineCode> (or{' '}
              <InlineCode>defaultValue</InlineCode>) hold it.
            </li>
            <li>
              Without <InlineCode>value</InlineCode>, a reset of its form gives it its{' '}
              <InlineCode>defaultValue</InlineCode> back and calls <InlineCode>onChange</InlineCode>
              . <SavedDefault value="text" /> Do the same with a text the action refuses, or the
              reset takes it away. With <InlineCode>value</InlineCode>, the text is yours to reset.
            </li>
            <li>
              <InlineCode>submitOn</InlineCode>: <InlineCode>{"'enter'"}</InlineCode> (Enter sends,
              Shift+Enter is a new line; on touch screens Enter is a new line and Send sends, as
              most chat apps do on phones), <InlineCode>{"'mod-enter'"}</InlineCode> (Ctrl or
              ⌘+Enter sends) or <InlineCode>{"'none'"}</InlineCode> (only the button). Nothing is
              sent while an input method is composing (pinyin, kana or a dead-key accent), and a
              blank value is never sent. <InlineCode>onSubmit</InlineCode> gets the trimmed text.{' '}
              <InlineCode>sendable</InlineCode> overrides &quot;any text&quot;: a photo alone can be
              sent, or Send can wait for an upload.
            </li>
            <li>
              The field doesn&apos;t clear itself: clear <InlineCode>value</InlineCode> once the
              send succeeds, or set <InlineCode>clearOnSubmit</InlineCode>. While{' '}
              <InlineCode>pending</InlineCode>, the send button shows the loading indicator and
              ignores presses; a send that ends while <InlineCode>invalid</InlineCode> shakes the
              field once beside <InlineCode>errorMessage</InlineCode>.
            </li>
            <li>
              <InlineCode>emptyAction</InlineCode> takes the send button&apos;s place while there is
              nothing to send, such as a microphone. After a send by key that leaves focus on Send,
              it comes once focus moves on. Without one, an open field keeps Send there, disabled.{' '}
              <InlineCode>{'send={false}'}</InlineCode> hides the send button, and{' '}
              <InlineCode>{'sendVariant="standard"'}</InlineCode> shows it as the icon alone, in
              primary.
            </li>
            <li>
              <InlineCode>onFileAccept</InlineCode> gets files pasted or dropped onto the field that
              match <InlineCode>accept</InlineCode>, and the field shows its drag-over state.{' '}
              <InlineCode>accept</InlineCode> lists MIME types, wildcards (
              <InlineCode>image/*</InlineCode>) or extensions (<InlineCode>.pdf</InlineCode>): list
              the extensions beside the MIME types (
              <InlineCode>{"['text/csv', '.csv']"}</InlineCode>
              ), since a file&apos;s type comes from the system and can differ from the one you
              expect. <InlineCode>*</InlineCode> or <InlineCode>*/*</InlineCode> takes any file, and
              an entry may hold several types, comma-separated.{' '}
              <InlineCode>onFileReject(rejections)</InlineCode> gets the files a paste or drop
              brought that weren&apos;t taken, after <InlineCode>onFileAccept</InlineCode> and never
              with an empty list, each with its <InlineCode>reason</InlineCode> (
              <InlineCode>type</InlineCode>, off <InlineCode>accept</InlineCode>), so you can say
              why a file didn&apos;t appear. A paste whose HTML holds words is a text paste whatever
              files it carries (copied cells or a document bring a picture of themselves), neither
              taken nor reported; a copied picture, whose HTML is the image alone, is taken, or
              reported when <InlineCode>accept</InlineCode> leaves it out. A paste that takes no
              file still pastes as usual, and reports its files unless it carries plain text (a
              copied file&apos;s name). Without <InlineCode>onFileAccept</InlineCode> or{' '}
              <InlineCode>onFilePick</InlineCode>, files are ignored and text pastes as usual; a
              disabled or read-only field takes no files.
            </li>
            <li>
              <InlineCode>onFilePick(pick)</InlineCode> is called once for each paste or drop that
              brings files, with all of them: <InlineCode>accepted</InlineCode> and{' '}
              <InlineCode>rejected</InlineCode> (with their reasons), each in the order the files
              came; <InlineCode>accepted</InlineCode> is empty when every file was refused. It runs
              first, then <InlineCode>onFileAccept</InlineCode> and{' '}
              <InlineCode>onFileReject</InlineCode>, all in the same task, so you can add what fits
              and say once what was left out. A paste the field leaves as text calls nothing. It
              alone is enough to take files, here and on <InlineCode>MessageFieldFrame</InlineCode>.
            </li>
            <li>
              <InlineCode>maxLength</InlineCode> never cuts what&apos;s written: past it, the
              counter turns to the error colour, the field is invalid and Send waits, so a long
              paste loses no words. The counter (&quot;1,840 / 2,000&quot;) shows from{' '}
              <InlineCode>counterThreshold</InlineCode> (90%), or always with{' '}
              <InlineCode>counter</InlineCode>; nearing, reaching and passing the limit are each
              announced once.
            </li>
            <li>
              <InlineCode>banner</InlineCode> is a row above the text (&quot;Replying to Sam&quot;),
              with a close button when <InlineCode>onBannerClose</InlineCode> is set;{' '}
              <InlineCode>attachments</InlineCode> is a row of content above the text, such as{' '}
              <InlineCode>MediaUploadGrid</InlineCode> with{' '}
              <InlineCode>{'layout="row"'}</InlineCode>. <InlineCode>onEscape</InlineCode> handles
              Escape, for example to cancel the reply.
            </li>
            <li>
              <InlineCode>tools</InlineCode> holds icon buttons with their own actions (emoji,
              attach, GIF), at the end of the text row, in a toolbar: one Tab stop, and arrow keys
              between them. With <InlineCode>expandOnFocus</InlineCode>, the first focus opens the
              field, as a comment field under a post often does: the text takes the first row, and
              the tools and Send are on the second, with Send disabled until there&apos;s text. It
              stays open, so the page doesn&apos;t move each time focus leaves; it also starts open
              with text or a banner in it. A tool reaches the field with{' '}
              <InlineCode>useMessageField()</InlineCode>: <InlineCode>insertText</InlineCode> puts
              text at the caret (over the selection), and the app gets the same through{' '}
              <InlineCode>handleRef</InlineCode>. The closed pill hides its tools when they&apos;d
              leave the text too narrow, or always with{' '}
              <InlineCode>{'toolsWhenIdle="hidden"'}</InlineCode>; give{' '}
              <InlineCode>MessageFieldTrigger</InlineCode> the same icons as{' '}
              <InlineCode>tools</InlineCode> so the pill matches.
            </li>
            <li>
              <InlineCode>toolbar</InlineCode> is a row of controls inside the open field, such as
              formatting buttons: above the text, between the text and the tools (in thumb reach on
              phones), or by window size (<InlineCode>toolbarPlacement</InlineCode>).{' '}
              <InlineCode>docked</InlineCode> squares the corners on the field&apos;s spring, for a
              field that becomes its container&apos;s footer (a card&apos;s comment field);{' '}
              <InlineCode>{'docked="when-open"'}</InlineCode> docks it once it opens. Where it sits
              is the app&apos;s.
            </li>
            <li>
              Icon buttons in <InlineCode>leading</InlineCode> and <InlineCode>trailing</InlineCode>{' '}
              take the field&apos;s size. An avatar as tall as them (32px at{' '}
              <InlineCode>sm</InlineCode>, 40px at <InlineCode>md</InlineCode> and{' '}
              <InlineCode>lg</InlineCode>) sits concentric in the pill. Slot buttons sit 48px apart
              (16px beside <InlineCode>xs</InlineCode> buttons, 8px beside{' '}
              <InlineCode>sm</InlineCode>), so their 48px touch targets never overlap.
            </li>
            <li>
              The field keeps its height in a dense theme: its icon buttons stay at density 0 (the
              tools, Send, the banner&apos;s close and the slots), so a{' '}
              <InlineCode>density</InlineCode> on a provider or <InlineCode>ThemeScope</InlineCode>{' '}
              never squeezes their touch targets together.
            </li>
            <li>
              Focusing the text never scrolls the page: a press on the field, Send, the
              banner&apos;s close and <InlineCode>insertText</InlineCode> put the caret back without
              moving it. The app&apos;s own <InlineCode>focus()</InlineCode> (through{' '}
              <InlineCode>handleRef</InlineCode>) brings a field that is wholly off screen into view
              with a short, smooth scroll.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="suggestions" className="text-headline-small text-on-surface">
            Suggestions while typing
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>mentions</InlineCode>, <InlineCode>tags</InlineCode> and{' '}
              <InlineCode>emojiSuggestions</InlineCode> suggest as you type:{' '}
              <InlineCode>@</InlineCode> and a name suggest people, <InlineCode>#</InlineCode> and a
              word suggest tags, and <InlineCode>:</InlineCode> and two letters (
              <InlineCode>:sm</InlineCode>) suggest emoji. Without them, each is just a character.
              Choosing one puts <InlineCode>@Name </InlineCode>, <InlineCode>#tag </InlineCode> or
              the emoji in place of what was typed, through the browser&apos;s own insert, so undo
              takes it out again; a tag typed and not chosen stays as typed. (
              <InlineCode>RichMessageField</InlineCode> puts people and tags in as tokens.)
            </li>
            <li>
              <InlineCode>{'mentions.search(query, { signal })'}</InlineCode> and{' '}
              <InlineCode>{'tags.search(query, { signal })'}</InlineCode> return the people or tags
              to suggest, best first: the app decides who and in what order. They run after a short
              pause in typing and may be async; <InlineCode>signal</InlineCode> is aborted once a
              newer query has replaced the search or the list has closed, so pass it on to{' '}
              <InlineCode>fetch</InlineCode>, and an answer that comes anyway is ignored. A search
              that takes a while shows a loading row, and one that fails shows nothing.{' '}
              <InlineCode>maxItems</InlineCode> caps the list (8), and{' '}
              <InlineCode>classNames</InlineCode> reaches its parts.
            </li>
            <li>
              <InlineCode>emojiSuggestions</InlineCode> is a source built by{' '}
              <InlineCode>createEmojiSuggestions()</InlineCode> from{' '}
              <InlineCode>@windmorph/react-pro/emoji-picker</InlineCode>: build it once, at module
              level or in a <InlineCode>useMemo</InlineCode>. A field without it never loads the
              emoji data; with it, the data loads from your own bundle on the first{' '}
              <InlineCode>:</InlineCode>. Its options (<InlineCode>minChars</InlineCode>,{' '}
              <InlineCode>replaceOnColon</InlineCode>, <InlineCode>maxItems</InlineCode>,{' '}
              <InlineCode>emoticons</InlineCode>, which turns <InlineCode>:)</InlineCode> into 🙂,
              custom emoji and the picker&apos;s Recently used) are on the Emoji picker page.
            </li>
            <li>
              <InlineCode>@</InlineCode> and <InlineCode>:</InlineCode> start a suggestion only at
              the start of the text, after a space or after opening punctuation (
              <InlineCode>(</InlineCode>, <InlineCode>&quot;</InlineCode>), and{' '}
              <InlineCode>#</InlineCode> only at the start or after a space, with a character after
              it. So <InlineCode>10:30</InlineCode>, a link&apos;s <InlineCode>https://</InlineCode>{' '}
              and <InlineCode>name@example.com</InlineCode> never open a list. A name may hold
              single spaces (<InlineCode>@Alex Ki</InlineCode>), and the trigger nearest the caret
              wins (<InlineCode>@Alex #de</InlineCode> suggests tags).
            </li>
            <li>
              A list opens only as the text changes, never as the caret moves back into a word. It
              opens above the field first, where a composer at the foot of a conversation has room,
              and below where there isn&apos;t. It moves with the field, so a scroll of the page
              doesn&apos;t close it, and pressing a suggestion keeps focus in the text.
            </li>
            <li>
              Focus stays in the text: Arrow Up and Arrow Down move through the list (wrapping),
              Enter or Tab puts the active suggestion in, and Escape dismisses the list until its
              query changes. Escape is the list&apos;s only while a list or its loading row shows;
              otherwise it goes on to the field&apos;s <InlineCode>onEscape</InlineCode>.
            </li>
            <li>
              The list&apos;s words are <InlineCode>labels</InlineCode> keys:{' '}
              <InlineCode>mentionSuggestions</InlineCode>, <InlineCode>mentionLoading</InlineCode>,{' '}
              <InlineCode>mentionResults</InlineCode>, <InlineCode>tagSuggestions</InlineCode>,{' '}
              <InlineCode>tagLoading</InlineCode>, <InlineCode>tagResults</InlineCode>,{' '}
              <InlineCode>emojiSuggestions</InlineCode>, <InlineCode>emojiLoading</InlineCode> and{' '}
              <InlineCode>emojiResults</InlineCode>, or once for the app under the{' '}
              <InlineCode>MessageField</InlineCode> key of a <InlineCode>LabelsProvider</InlineCode>
              . If the list&apos;s code can&apos;t load (offline, say), the field shows no list and
              keeps working.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="motion" className="text-headline-small text-on-surface">
            Motion
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The field breathes as it grows: the pill&apos;s corners morph to extra-large (28px) as
              the text wraps or a banner or attachments open, and the height follows on the default
              spatial spring, so a new line slides the field open. Focus never changes the shape:
              one line stays a pill.
            </li>
            <li>
              The send button grows in from a small circle on the fast spatial spring and shrinks
              away with the last character. Pressing it squares its corners and springs back;{' '}
              <InlineCode>MessageFieldTrigger</InlineCode>&apos;s press morph runs on the effects
              spring, with no bounce, as the core&apos;s non-toggle buttons. While sending, the send
              icon gives way to the loading indicator, which morphs through Material shapes.
            </li>
            <li>
              Opening on focus puts the tools on their row at once and springs the field&apos;s
              height and corners, so the new row slides into view; Send grows in.
            </li>
            <li>
              The banner and attachments open and close on a spring with a fade, so the text never
              jumps; the counter fades in.
            </li>
            <li>
              A send that fails while <InlineCode>invalid</InlineCode> shakes the field once, each
              step on the fast spatial spring.
            </li>
            <li>
              A field hidden with its container (<InlineCode>display: none</InlineCode> on a
              dialog&apos;s other step or a hidden tab) keeps its height and shows again at it, from
              the first frame; text changed while hidden takes its new height at once. Only the
              field&apos;s own changes move it.
            </li>
            <li>
              The springs follow the motion scheme. Under reduced motion, shapes and heights change
              at once and nothing scales or shakes, but the fades stay on their effects timing: the
              rows, Send, its icon and the loading indicator still fade in and out.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="theming-and-tokens" className="text-headline-small text-on-surface">
            Theming &amp; tokens
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>variant</InlineCode>: <InlineCode>filled</InlineCode> (
              <InlineCode>surface-container-high</InlineCode>, as the search bar),{' '}
              <InlineCode>tonal</InlineCode> (<InlineCode>secondary-container</InlineCode>) or{' '}
              <InlineCode>outlined</InlineCode> (an <InlineCode>outline</InlineCode> border,{' '}
              <InlineCode>primary</InlineCode> while focused). The tonal placeholder is{' '}
              <InlineCode>on-surface-variant</InlineCode>, quieter than the text, and switches to{' '}
              <InlineCode>on-secondary-container</InlineCode> at medium and high contrast so it
              keeps 4.5:1 (an app&apos;s <InlineCode>--wm-message-field-placeholder</InlineCode>{' '}
              still wins). Disabled colours use the system disabled opacities.{' '}
              <InlineCode>size</InlineCode>: <InlineCode>sm</InlineCode> 40px (
              <InlineCode>body-medium</InlineCode>), <InlineCode>md</InlineCode> 48px and{' '}
              <InlineCode>lg</InlineCode> 56px (<InlineCode>body-large</InlineCode>).
            </li>
            <li>
              A grown field&apos;s corner is extra-large (28px), close to the pill&apos;s own
              radius, so the corners barely change as it grows. Inside a container with corners of
              its own (a dialog, a card, a sheet), set a smaller one than the container&apos;s, for
              example{' '}
              <InlineCode>
                --wm-message-field-grown-corner: var(--md-sys-shape-corner-large)
              </InlineCode>
              , so the field reads as a rounded rectangle in it and not a second bubble. The post
              composer of the trigger example does.
            </li>
            <li>
              Every value the field paints is a token: set the variables below on the field (
              <InlineCode>className</InlineCode>) or on any ancestor, globally or per theme. Sizes
              and variants only change their defaults. The send button, the banner&apos;s close
              button and the tools are ordinary <InlineCode>IconButton</InlineCode>s, so a theme
              reaches them as it does any button, and <InlineCode>classNames</InlineCode> reaches
              each one.
            </li>
            <li>
              <InlineCode>classNames</InlineCode> styles the <InlineCode>root</InlineCode>,{' '}
              <InlineCode>label</InlineCode>, <InlineCode>field</InlineCode>,{' '}
              <InlineCode>banner</InlineCode>, <InlineCode>bannerClose</InlineCode>,{' '}
              <InlineCode>toolbar</InlineCode>, <InlineCode>attachments</InlineCode>,{' '}
              <InlineCode>leading</InlineCode>, <InlineCode>input</InlineCode>,{' '}
              <InlineCode>tools</InlineCode>, <InlineCode>trailing</InlineCode>, the send
              button&apos;s parts (<InlineCode>send.root</InlineCode>,{' '}
              <InlineCode>send.icon</InlineCode>, <InlineCode>send.glyph</InlineCode>,{' '}
              <InlineCode>send.loading</InlineCode>), <InlineCode>emptyAction</InlineCode>,{' '}
              <InlineCode>supportingText</InlineCode> and <InlineCode>counter</InlineCode>; the
              trigger&apos;s <InlineCode>root</InlineCode>, <InlineCode>leading</InlineCode>,{' '}
              <InlineCode>text</InlineCode>, <InlineCode>tools</InlineCode> and{' '}
              <InlineCode>trailing</InlineCode>. <InlineCode>sendIcon</InlineCode> and{' '}
              <InlineCode>closeIcon</InlineCode> replace the icons.
            </li>
            <li>
              <InlineCode>MessageFieldFrame</InlineCode> is everything around the text, exported so
              another text box can sit inside it (<InlineCode>useMessageFieldInput</InlineCode>);{' '}
              <InlineCode>MessageField</InlineCode> is the frame with a{' '}
              <InlineCode>{'<textarea>'}</InlineCode>, and <InlineCode>RichMessageField</InlineCode>{' '}
              the frame with formatting.
            </li>
          </ul>
          <TokenTable set={messageFieldTokenSet} caption="Message field tokens" />
          <p className="text-body-large text-on-surface-variant">
            The suggestion list carries the core menu&apos;s tokens, and its{' '}
            <InlineCode>container</InlineCode>, <InlineCode>corner</InlineCode> and{' '}
            <InlineCode>label-color</InlineCode> default to the{' '}
            <InlineCode>--md-comp-menus-*</InlineCode> ones, so an app&apos;s menu theme reaches it
            too; its rows follow density as the core menu&apos;s do. Its own tokens are these (
            <InlineCode>mentionListTokenSet</InlineCode> from{' '}
            <InlineCode>@windmorph/react-pro/rich-text</InlineCode>). It renders in a popover
            outside the field, so set them on <InlineCode>:root</InlineCode> or a theme wrapper, or
            for one field in the <InlineCode>classNames.list</InlineCode> of{' '}
            <InlineCode>mentions</InlineCode>, <InlineCode>tags</InlineCode> or the emoji source
            (for example <InlineCode>[--wm-mention-list-corner:8px]</InlineCode>). Each{' '}
            <InlineCode>classNames</InlineCode> also reaches <InlineCode>item</InlineCode>,{' '}
            <InlineCode>avatar</InlineCode>, <InlineCode>icon</InlineCode>,{' '}
            <InlineCode>label</InlineCode>, <InlineCode>description</InlineCode> and{' '}
            <InlineCode>loading</InlineCode>.
          </p>
          <TokenTable set={mentionListTokenSet} caption="Suggestion list tokens" />
        </section>
      </>
    ),
  };
}
