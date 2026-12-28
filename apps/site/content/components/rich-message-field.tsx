import type { ComponentDoc } from './doc';
import { messageFieldTokenSet } from '@windmorph/react-pro';
import { mentionListTokenSet, richTextTokenSet } from '@windmorph/react-pro/rich-text';
import { ExampleViewer } from '../../components/example-viewer';
import { TokenTable } from '../../components/token-table';
import { readExampleSource } from '../../lib/example-source';
import { highlightSource } from '../../lib/highlight';
import { InlineCode } from '../../components/inline-code';
import { lazyExample } from '../../lib/lazy-example';

const RichMessageFieldComment = lazyExample(
  'rich-message-field/rich-message-field-comment',
  'RichMessageFieldComment',
);
const RichMessageFieldMentions = lazyExample(
  'rich-message-field/rich-message-field-mentions',
  'RichMessageFieldMentions',
);
const RichMessageFieldSuggestions = lazyExample(
  'rich-message-field/rich-message-field-suggestions',
  'RichMessageFieldSuggestions',
);
const RichMessageFieldPost = lazyExample(
  'rich-message-field/rich-message-field-post',
  'RichMessageFieldPost',
);
const RichMessageFieldDialog = lazyExample(
  'rich-message-field/rich-message-field-dialog',
  'RichMessageFieldDialog',
);
const FormattedTextOwnLinks = lazyExample(
  'rich-message-field/formatted-text-own-links',
  'FormattedTextOwnLinks',
);

/** Rich message field page body: purpose, examples, behaviour, accessibility and tokens. */
export async function RichMessageFieldBody(): Promise<ComponentDoc> {
  const [comment, post, dialog, mentions, suggestions, ownLinks] = await Promise.all([
    readExampleSource('rich-message-field/rich-message-field-comment.tsx'),
    readExampleSource('rich-message-field/rich-message-field-post.tsx'),
    readExampleSource('rich-message-field/rich-message-field-dialog.tsx'),
    readExampleSource('rich-message-field/rich-message-field-mentions.tsx'),
    readExampleSource('rich-message-field/rich-message-field-suggestions.tsx'),
    readExampleSource('rich-message-field/formatted-text-own-links.tsx'),
  ]);
  const [commentHtml, postHtml, dialogHtml, mentionsHtml, suggestionsHtml, ownLinksHtml] =
    await Promise.all([
      highlightSource(comment),
      highlightSource(post),
      highlightSource(dialog),
      highlightSource(mentions),
      highlightSource(suggestions),
      highlightSource(ownLinks),
    ]);

  return {
    overview: (
      <>
        <section className="flex flex-col gap-6">
          <h2 id="examples" className="text-headline-small text-on-surface">
            Examples
          </h2>
          <ExampleViewer
            title="A comment field, and the comments it wrote"
            code={comment}
            html={commentHtml}
            fileName="rich-message-field-comment.tsx"
          >
            <RichMessageFieldComment />
          </ExampleViewer>
          <ExampleViewer
            title="A post's composer: the toolbar always shows, Enter is a new line"
            code={post}
            html={postHtml}
            fileName="rich-message-field-post.tsx"
          >
            <RichMessageFieldPost />
          </ExampleViewer>
          <ExampleViewer
            title="A post’s composer in a dialog, with a smaller corner than the dialog’s"
            code={dialog}
            html={dialogHtml}
            fileName="rich-message-field-dialog.tsx"
          >
            <RichMessageFieldDialog />
          </ExampleViewer>
          <ExampleViewer
            title="Mentions: @ suggests people, and posted mentions link to them"
            code={mentions}
            html={mentionsHtml}
            fileName="rich-message-field-mentions.tsx"
          >
            <RichMessageFieldMentions />
          </ExampleViewer>
          <ExampleViewer
            title="Tags and emoji beside mentions: # suggests tags, : suggests emoji"
            code={suggestions}
            html={suggestionsHtml}
            fileName="rich-message-field-suggestions.tsx"
          >
            <RichMessageFieldSuggestions />
          </ExampleViewer>
          <ExampleViewer
            title="FormattedText: the app’s own links as ordinary links, by their safe path"
            code={ownLinks}
            html={ownLinksHtml}
            fileName="formatted-text-own-links.tsx"
          >
            <FormattedTextOwnLinks />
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
            A message field that formats as you type, with markers in plain text: bold looks bold,
            code gets its box, and lists, quotes and code blocks are blocks. It is the{' '}
            <InlineCode>MessageField</InlineCode> frame (its look, rows, tools, Send, counter and
            tokens) with a rich editor inside, and it hands out plain text in the{' '}
            <strong className="text-on-surface">marker format</strong> (
            <InlineCode>*bold*</InlineCode>, <InlineCode>_italic_</InlineCode>,{' '}
            <InlineCode>~strike~</InlineCode>, <InlineCode>{'`code`'}</InlineCode>,{' '}
            <InlineCode>[words](https://…)</InlineCode>, <InlineCode>{'> quote'}</InlineCode>,{' '}
            <InlineCode>- item</InlineCode>, <InlineCode>1. item</InlineCode>,{' '}
            <InlineCode>{'```'}</InlineCode> code blocks, and <InlineCode># heading</InlineCode> and{' '}
            <InlineCode>---</InlineCode> dividers where a field offers them), which{' '}
            <InlineCode>FormattedText</InlineCode> shows. A quote can hold a list or a code block,
            and a list item a code block. It is{' '}
            <strong className="text-on-surface">not an M3 component</strong>, and comes from{' '}
            <InlineCode>@windmorph/react-pro/rich-text</InlineCode>, which needs the{' '}
            <InlineCode>@tiptap/*</InlineCode> packages (an optional peer dependency, so apps that
            don&apos;t use it never install them).
          </p>
          <p className="text-body-large text-on-surface-variant">
            Use a <InlineCode>MessageField</InlineCode> where formatting isn&apos;t wanted (chat,
            search-like inputs), and a full document editor for tables or images in the text.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="behaviour" className="text-headline-small text-on-surface">
            Behaviour
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              <InlineCode>formatting</InlineCode>: <InlineCode>{"'toggle'"}</InlineCode> (an Aa tool
              shows and hides the formatting toolbar), <InlineCode>{"'always'"}</InlineCode> (the
              toolbar stays, for a composer on larger windows) or{' '}
              <InlineCode>{"'none'"}</InlineCode>. The toolbar is the field&apos;s{' '}
              <InlineCode>toolbar</InlineCode> row: <InlineCode>formattingPlacement</InlineCode>{' '}
              puts it above the text, between the text and the tools, or{' '}
              <InlineCode>{"'auto'"}</InlineCode>: between on phones, in thumb reach, and above from
              medium windows.
            </li>
            <li>
              The buttons, and ⌘ or Ctrl + B, I, Shift+X and Shift+C, toggle formats without
              inserting anything visible, and show pressed where their format is on. Typing the
              markers turns them into formatting; <InlineCode>{'```'}</InlineCode> then Enter starts
              a code block. Link asks for an http or https address in a dialog, or takes a link off.
              The toolbar is one Tab stop: the arrows move between its buttons and wrap, Home and
              End reach the first and last, and a <InlineCode>separator</InlineCode> divides its
              groups. Its buttons stay at density 0, so the field keeps its height in a dense theme.
              They are disabled in a read-only field; for buttons of your own,{' '}
              <InlineCode>isReadOnly</InlineCode> from <InlineCode>useRichMessageField</InlineCode>{' '}
              says when.
            </li>
            <li>
              <strong className="text-on-surface">Headings and dividers</strong>, for a longer text
              such as a description: add <InlineCode>{"'heading'"}</InlineCode> and{' '}
              <InlineCode>{"'divider'"}</InlineCode> to{' '}
              <InlineCode>formattingToolbar.groups</InlineCode> (they aren&apos;t in the default
              toolbar). Heading makes the caret&apos;s line a heading, or a paragraph again (a{' '}
              <InlineCode>## </InlineCode> one too); Divider puts a line after the caret&apos;s
              block. Where they&apos;re offered, <InlineCode># </InlineCode> and{' '}
              <InlineCode>## </InlineCode> at a line&apos;s start, <InlineCode>---</InlineCode>{' '}
              alone on a line, ⌘ or Ctrl + Alt + 1 and a pasted page&apos;s headings make them;
              Backspace at a heading&apos;s start makes it a paragraph. Only there: in a chat or a
              comment, <InlineCode># </InlineCode> stays words (stored as{' '}
              <InlineCode>\# words</InlineCode>, which reads back as the words), so{' '}
              <InlineCode>#tags</InlineCode> are never headings. Every field shows a heading or
              divider in the text it&apos;s given and writes it back. Their words are the{' '}
              <InlineCode>heading</InlineCode> and <InlineCode>divider</InlineCode>{' '}
              <InlineCode>labels</InlineCode>.
            </li>
            <li>
              Enter sends, except in a list (the next item; an empty one ends the list) or a code
              block (a new line), and on touch screens, where it&apos;s a new line and Send sends;
              Shift+Enter starts a new line, and ⌘ or Ctrl + Enter always sends (
              <InlineCode>submitOn</InlineCode> as in <InlineCode>MessageField</InlineCode>). Tab
              and Shift+Tab leave the field, also from inside a list.
            </li>
            <li>
              <InlineCode>value</InlineCode> / <InlineCode>onChange</InlineCode> (or{' '}
              <InlineCode>defaultValue</InlineCode>) hold the text in the marker format;{' '}
              <InlineCode>onSubmit</InlineCode> gets it trimmed. Everything else is the
              frame&apos;s: <InlineCode>tools</InlineCode> (after Aa),{' '}
              <InlineCode>banner</InlineCode>, <InlineCode>attachments</InlineCode>,{' '}
              <InlineCode>onFilePick</InlineCode>, <InlineCode>onFileAccept</InlineCode> and{' '}
              <InlineCode>onFileReject</InlineCode>, <InlineCode>maxLength</InlineCode> (never cut;
              it counts the stored marker text, so markers and mentions count:{' '}
              <InlineCode>*bold*</InlineCode> is 6), <InlineCode>expandOnFocus</InlineCode>,{' '}
              <InlineCode>docked</InlineCode> and the rest. <InlineCode>handleRef</InlineCode> adds{' '}
              <InlineCode>format</InlineCode>, <InlineCode>setLink</InlineCode> and{' '}
              <InlineCode>removeLink</InlineCode> to <InlineCode>focus</InlineCode>,{' '}
              <InlineCode>insertText</InlineCode> and <InlineCode>clear</InlineCode>. Focusing the
              text (a press on the field or a tool, <InlineCode>insertText</InlineCode>) never
              scrolls the page; the app&apos;s <InlineCode>focus()</InlineCode> brings a field that
              is wholly off screen into view.
            </li>
            <li>
              Controlled, set the text in <InlineCode>onChange</InlineCode>. What the app makes of
              it there (capitals) is put in the field, the caret in place. A draft set late
              (debounced, or from a store) loses nothing: the field keeps what was typed and sends
              it. So hold back a text that is too long with <InlineCode>maxLength</InlineCode>, not
              with a <InlineCode>value</InlineCode> cut short. Text the app sets itself, such as
              another conversation&apos;s draft, starts a new undo history, and so does{' '}
              <InlineCode>clearOnSubmit</InlineCode>; a <InlineCode>value</InlineCode> that becomes
              empty, or is empty after a send, empties the field. Give a field that several
              conversations share a <InlineCode>key</InlineCode> for each one, since two empty
              drafts look the same to it.
            </li>
            <li>
              It isn&apos;t a form control: it has no <InlineCode>name</InlineCode>, and a
              form&apos;s reset leaves it alone. Send its text with a hidden input set from{' '}
              <InlineCode>onChange</InlineCode>, and empty it once a form action is done, with{' '}
              <InlineCode>handleRef</InlineCode>&apos;s <InlineCode>clear()</InlineCode> or a new{' '}
              <InlineCode>key</InlineCode>.
            </li>
            <li>
              <InlineCode>onFileAccept</InlineCode> gets files pasted or dropped onto the field that
              match <InlineCode>accept</InlineCode>, before the editor sees them.{' '}
              <InlineCode>onFileReject(rejections)</InlineCode> gets the files a paste or drop
              brought that weren&apos;t taken, after <InlineCode>onFileAccept</InlineCode> and never
              with an empty list, each with its <InlineCode>reason</InlineCode> (
              <InlineCode>type</InlineCode>, off <InlineCode>accept</InlineCode>), so you can say
              why a file didn&apos;t appear. A paste whose HTML holds words is a text paste whatever
              files it carries (copied cells or a document bring a picture of themselves), neither
              taken nor reported; a copied picture, whose HTML is the image alone, is taken, or
              reported when <InlineCode>accept</InlineCode> leaves it out. A paste that takes no
              file still pastes as usual, and reports its files unless it carries plain text (a
              copied file&apos;s name).
            </li>
            <li>
              <InlineCode>onFilePick(pick)</InlineCode> is called once for each paste or drop that
              brings files, with all of them: <InlineCode>accepted</InlineCode> and{' '}
              <InlineCode>rejected</InlineCode> (with their reasons), each in the order the files
              came; <InlineCode>accepted</InlineCode> is empty when every file was refused. It runs
              first, then <InlineCode>onFileAccept</InlineCode> and{' '}
              <InlineCode>onFileReject</InlineCode>, all in the same task, so you can add what fits
              and say once what was left out. A paste the field leaves as text calls nothing, and{' '}
              <InlineCode>onFilePick</InlineCode> alone is enough to take files.
            </li>
            <li>
              <InlineCode>FormattedText</InlineCode> shows the marker format as elements, never HTML
              from the text. Its headings start at <InlineCode>headingLevel</InlineCode> (3 by
              default: under the page&apos;s <InlineCode>h1</InlineCode> and a section&apos;s{' '}
              <InlineCode>h2</InlineCode>), a <InlineCode>## </InlineCode> one a level deeper, at
              most <InlineCode>h6</InlineCode>; they look like <InlineCode>title-large</InlineCode>{' '}
              and <InlineCode>title-medium</InlineCode> at any level. A divider is an{' '}
              <InlineCode>hr</InlineCode>, a separator. Links are http and https only, open in a new
              tab and get <InlineCode>{'rel="ugc nofollow noopener noreferrer"'}</InlineCode>;{' '}
              <InlineCode>{'links={false}'}</InlineCode> shows them as words inside something
              pressable. Links to the app&apos;s own pages can be ordinary links:{' '}
              <InlineCode>internalLinks(url)</InlineCode> picks them (say,{' '}
              <InlineCode>{'(url) => url.origin === SITE_ORIGIN'}</InlineCode>, a constant from the
              app&apos;s config: it runs on the server too, where there is no{' '}
              <InlineCode>location</InlineCode>, and must answer the same there), and they open in
              the same tab, through the app&apos;s <InlineCode>RouterProvider</InlineCode> on the
              page&apos;s own origin (its <InlineCode>navigate</InlineCode> gets the link as
              written, a full <InlineCode>https://</InlineCode> address), with no new-tab mark or
              words and <InlineCode>internalLinkRel</InlineCode> (none by default) in place of{' '}
              <InlineCode>ugc nofollow</InlineCode>. <InlineCode>renderLink(link)</InlineCode>{' '}
              renders a link yourself, for instance with your router&apos;s link component (the
              others never prefetch, since a stranger wrote their addresses); return{' '}
              <InlineCode>undefined</InlineCode> to keep the default for that link. For a router
              that takes a path, render the link there and give it{' '}
              <InlineCode>link.path</InlineCode>: the path with one leading slash, then the search
              and hash. Never use the address&apos;s raw <InlineCode>pathname</InlineCode>:{' '}
              <InlineCode>https://site.example//other.example/x</InlineCode> has the pathname{' '}
              <InlineCode>//other.example/x</InlineCode>, which a browser or router reads as an
              address on another site, so a crafted link would send people there. An address whose
              path starts with <InlineCode>//</InlineCode> is never one of the app&apos;s own,
              whatever <InlineCode>internalLinks</InlineCode> says.{' '}
              <InlineCode>parseMarkers</InlineCode>, <InlineCode>markersToDoc</InlineCode> and{' '}
              <InlineCode>docToMarkers</InlineCode> read and convert the format.{' '}
              <InlineCode>parseMarkers</InlineCode> gives a quote&apos;s{' '}
              <InlineCode>blocks</InlineCode> (paragraphs, lists and code blocks), read the way the
              text&apos;s own blocks are (<InlineCode>lines</InlineCode>, its plain lines, is
              deprecated). A numbered list has <InlineCode>start</InlineCode>, its first number,
              when it isn&apos;t 1, and a list item&apos;s code blocks and further lines are in the
              list&apos;s <InlineCode>blocks</InlineCode>.
            </li>
            <li>
              The format has bold, italic, strikethrough, code, links, mentions and tags in a line,
              and headings, dividers, quotes, code blocks and lists of one level. Formatting is read
              around whole words: <InlineCode>2*3*4</InlineCode> stays as typed, and formatting on
              part of a word, or in a language written without spaces such as Chinese or Japanese,
              shows its markers. A quote holds paragraphs, lists and code blocks, no headings,
              dividers or quotes. A link&apos;s formatting covers all its words.{' '}
              <InlineCode>markersToPlainText</InlineCode> gives the words alone, with a numbered
              list&apos;s numbers.
            </li>
          </ul>
        </section>
      </>
    ),
    api: (
      <>
        <section className="flex flex-col gap-3">
          <h2 id="suggestions" className="text-headline-small text-on-surface">
            Mentions, tags and emoji
          </h2>
          <ul className="flex flex-col gap-2 ps-5 text-body-large text-on-surface-variant [&>li]:list-disc">
            <li>
              The field suggests as you type, as <InlineCode>MessageField</InlineCode> does, with
              the same props: <InlineCode>mentions</InlineCode> (<InlineCode>@</InlineCode> and a
              name), <InlineCode>tags</InlineCode> (<InlineCode>#</InlineCode> and a word) and{' '}
              <InlineCode>emojiSuggestions</InlineCode> (<InlineCode>:</InlineCode> and two letters,
              a source built once by <InlineCode>createEmojiSuggestions()</InlineCode> from{' '}
              <InlineCode>@windmorph/react-pro/emoji-picker</InlineCode>). The trigger rules, keys
              and list are the same in both fields; see Message field&apos;s Suggestions while
              typing.
            </li>
            <li>
              <InlineCode>{'mentions.search(query, { signal })'}</InlineCode> and{' '}
              <InlineCode>{'tags.search(query, { signal })'}</InlineCode> return what to suggest,
              best first: the app decides who and which tags, and how they match. They run after a
              short pause in typing; <InlineCode>signal</InlineCode> is aborted once a newer query
              has replaced the search or the list has closed, and an older answer is ignored, so the
              loading row follows the latest search only. One that takes a while shows that loading
              row, and one that fails shows nothing. <InlineCode>maxItems</InlineCode> caps the list
              (8).
            </li>
            <li>
              The list opens above the field first, and below where there&apos;s no room, drawn as
              the core&apos;s menu: its container, elevation 2, state layers and the pressed ripple.
              Arrows move (the active suggestion shows keyboard focus), Enter or Tab puts it in,
              Escape dismisses the list while it shows, and pressing a suggestion picks it; focus
              stays in the text throughout. The &quot;N people&quot;, &quot;N tags&quot; or &quot;N
              emoji&quot; status is in the page before its first count, so screen readers announce
              it.
            </li>
            <li>
              A picked person is one <InlineCode>@Name</InlineCode> token (Backspace takes it out
              whole), stored as <InlineCode>{'<@id|Name>'}</InlineCode>: the id finds the person
              later, and the name written stays for anyone who can&apos;t see them. A picked tag is
              one <InlineCode>#tag</InlineCode> token, stored as{' '}
              <InlineCode>{'<#id|tag>'}</InlineCode>; a tag typed and not picked stays text. An
              emoji goes in as text. <InlineCode>mentionMarker(id, name)</InlineCode> and{' '}
              <InlineCode>tagMarker(id, tag)</InlineCode> write a token; an id&apos;s spaces,{' '}
              <InlineCode>|</InlineCode>, <InlineCode>{'<'}</InlineCode> and{' '}
              <InlineCode>{'>'}</InlineCode> are percent-encoded (and a <InlineCode>%</InlineCode>{' '}
              that would read as an escape), so any non-empty id reads back as written.
            </li>
            <li>
              <InlineCode>FormattedText</InlineCode> shows a mention as{' '}
              <InlineCode>@Name</InlineCode> in the mention colour and a tag as{' '}
              <InlineCode>#tag</InlineCode> in the tag colour (the mention&apos;s, by default), or
              as <InlineCode>renderMention</InlineCode> and <InlineCode>renderTag</InlineCode> draw
              them: usually a link with the <InlineCode>wm-mention</InlineCode> or{' '}
              <InlineCode>wm-tag</InlineCode> class to the person or the tag&apos;s page, or the
              name as plain text.
            </li>
            <li>
              A mention or a tag copied in the field keeps its person or tag when it&apos;s pasted
              in this field or another. One copied from <InlineCode>FormattedText</InlineCode> is
              pasted as its words, since the ids aren&apos;t in the page. Where the ids may be
              public, keep it by drawing yours in{' '}
              <InlineCode>
                {'<span data-type="mention" data-id={id} data-label={label}>'}
              </InlineCode>{' '}
              in <InlineCode>renderMention</InlineCode>, with{' '}
              <InlineCode>{'data-type="tag"'}</InlineCode> in <InlineCode>renderTag</InlineCode>.
            </li>
            <li>
              <InlineCode>{'markersToPlainText(text, { mention, tag })'}</InlineCode> gives the
              words without the markers, for a page&apos;s title and description, a link preview or
              a notification: mentions read <InlineCode>@Name</InlineCode> and tags{' '}
              <InlineCode>#tag</InlineCode>, or as <InlineCode>mention</InlineCode> and{' '}
              <InlineCode>tag</InlineCode> write them (a person&apos;s current name, say).
            </li>
            <li>
              The list&apos;s words are the <InlineCode>MessageField</InlineCode>{' '}
              <InlineCode>labels</InlineCode> keys (<InlineCode>mentionSuggestions</InlineCode>,{' '}
              <InlineCode>tagSuggestions</InlineCode>, <InlineCode>emojiSuggestions</InlineCode> and
              their <InlineCode>Loading</InlineCode> and <InlineCode>Results</InlineCode> words),
              which a <InlineCode>LabelsProvider</InlineCode> sets under its{' '}
              <InlineCode>MessageField</InlineCode> key, or its{' '}
              <InlineCode>RichMessageField</InlineCode> key for this field alone.
            </li>
            <li>
              The suggestion list&apos;s rows follow density as the core menu&apos;s do (44px at 0,
              32px at −3).
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 id="theming-and-tokens" className="text-headline-small text-on-surface">
            Theming &amp; tokens
          </h2>
          <p className="text-body-large text-on-surface-variant">
            The field takes every <InlineCode>--wm-message-field-*</InlineCode> token (see Message
            field); inside a dialog, a card or a sheet, give the grown field a smaller corner than
            the container&apos;s (<InlineCode>--wm-message-field-grown-corner</InlineCode>), as the
            dialog example does. The formatted text, while writing and in{' '}
            <InlineCode>FormattedText</InlineCode>, takes these, on the text or any ancestor: bold
            and mentions use the emphasized body weight (tags take the mention&apos;s colour and
            weight unless <InlineCode>--wm-rich-text-tag-color</InlineCode> or{' '}
            <InlineCode>--wm-rich-text-tag-weight</InlineCode> says otherwise), inline code keeps
            the text&apos;s size, code blocks are <InlineCode>body-medium</InlineCode>, headings{' '}
            <InlineCode>title-large</InlineCode> and <InlineCode>title-medium</InlineCode>, and a
            divider is <InlineCode>outline-variant</InlineCode>, as the core&apos;s Divider.{' '}
            <InlineCode>classNames</InlineCode> reaches the field&apos;s parts and, through{' '}
            <InlineCode>formattingToolbar</InlineCode>, the toolbar&apos;s{' '}
            <InlineCode>root</InlineCode>, <InlineCode>button</InlineCode> and{' '}
            <InlineCode>divider</InlineCode>; <InlineCode>formattingIcon</InlineCode> and{' '}
            <InlineCode>formattingToolbar.icons</InlineCode> replace the icons.
          </p>
          <TokenTable set={richTextTokenSet} caption="Rich text tokens" />
          <p className="text-body-large text-on-surface-variant">
            The suggestion list (for people, tags and emoji) carries the core menu&apos;s tokens,
            and its <InlineCode>container</InlineCode>, <InlineCode>corner</InlineCode> and{' '}
            <InlineCode>label-color</InlineCode> default to the{' '}
            <InlineCode>--md-comp-menus-*</InlineCode> ones, so an app&apos;s menu theme reaches it
            too. Its own tokens are these. It renders in a popover outside the field, so set them on{' '}
            <InlineCode>:root</InlineCode> or a theme wrapper, or for one field in the{' '}
            <InlineCode>classNames.list</InlineCode> of <InlineCode>mentions</InlineCode>,{' '}
            <InlineCode>tags</InlineCode> or the emoji source (for example{' '}
            <InlineCode>[--wm-mention-list-corner:8px]</InlineCode>). Each{' '}
            <InlineCode>classNames</InlineCode> also reaches its <InlineCode>item</InlineCode>,{' '}
            <InlineCode>avatar</InlineCode>, <InlineCode>icon</InlineCode>,{' '}
            <InlineCode>label</InlineCode>, <InlineCode>description</InlineCode> and{' '}
            <InlineCode>loading</InlineCode>, with Tailwind classes that win over the defaults.
          </p>
          <TokenTable set={mentionListTokenSet} caption="Suggestion list tokens" />
          <details className="text-body-large text-on-surface-variant">
            <summary className="cursor-pointer text-on-surface">
              The field&apos;s own tokens
            </summary>
            <div className="pt-3">
              <TokenTable set={messageFieldTokenSet} caption="Message field tokens" />
            </div>
          </details>
        </section>
      </>
    ),
  };
}
