'use client';

import { MessageField } from '@windmorph/react-pro';
import { EmojiPickerTrigger, createEmojiSuggestions } from '@windmorph/react-pro/emoji-picker';
import { useState } from 'react';

/**
 * Built once for the page, with the trigger's `storageKey`, so a suggestion picked joins the
 * picker's Recently used and the picker's skin tone applies to the suggestions. Emoticons are
 * on: `:)` and a space become 🙂.
 */
const emojiSuggestions = createEmojiSuggestions({
  storageKey: 'docs-emoji-picker',
  emoticons: true,
});

/**
 * Emoji suggested while typing: `:` and two letters (`:sm`) list matching emoji, Enter or
 * Tab puts one in, and `:smile:` turns into its emoji as the second colon goes in. The picker
 * in the tools stays for browsing.
 */
export function EmojiPickerSuggestions() {
  const [text, setText] = useState('');
  const [sent, setSent] = useState<string[]>([]);

  const send = (message: string) => {
    setSent((current) => [...current, message]);
    setText('');
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ol className="flex flex-col items-end gap-2" aria-label="Sent messages">
        {sent.map((message, index) => (
          <li
            key={index}
            className="rounded-corner-large bg-primary px-4 py-2 text-body-medium whitespace-pre-line text-on-primary"
          >
            {message}
          </li>
        ))}
      </ol>
      <MessageField
        aria-label="Message"
        placeholder="Message (try :sm or :smile:)"
        value={text}
        onChange={setText}
        onSubmit={send}
        tools={<EmojiPickerTrigger storageKey="docs-emoji-picker" />}
        emojiSuggestions={emojiSuggestions}
      />
    </div>
  );
}
