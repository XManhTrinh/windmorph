'use client';

import {
  Avatar,
  MessageField,
  type MentionSuggestion,
  type SuggestionSearchOptions,
  type TagSuggestion,
} from '@windmorph/react-pro';
import { createEmojiSuggestions } from '@windmorph/react-pro/emoji-picker';
import { useState } from 'react';

const PEOPLE = [
  { id: 'u1', label: 'Alex Kim', description: '@alex.kim · Friend' },
  { id: 'u2', label: 'Sam Lee', description: '@sam.lee · Friend' },
  { id: 'u3', label: 'Priya Shah', description: '@priya.shah · Following' },
  { id: 'u4', label: 'Zoë Müller', description: '@zoe.muller' },
];

const TAGS: TagSuggestion[] = [
  { id: 'design', label: 'design', description: '1,204 posts' },
  { id: 'desserts', label: 'desserts', description: '860 posts' },
  { id: 'devnotes', label: 'devnotes', description: '312 posts' },
  { id: 'dinner', label: 'dinner', description: '2,045 posts' },
];

/** Emoji after `:`, built once for the page: the data loads on the first `:` typed. */
const emojiSuggestions = createEmojiSuggestions({ storageKey: 'docs-emoji-picker' });

/**
 * Stands in for the app's people search, which takes a moment: the field passes a signal that
 * aborts once a newer query has replaced this one, so a slow answer is never shown late.
 */
function searchPeople(query: string, { signal }: SuggestionSearchOptions) {
  return new Promise<MentionSuggestion[]>((resolve, reject) => {
    const timer = setTimeout(() => {
      const found = PEOPLE.filter((person) =>
        person.label.toLowerCase().includes(query.toLowerCase()),
      );
      resolve(
        found.map((person) => ({
          ...person,
          avatar: <Avatar name={person.label} decorative size="sm" />,
        })),
      );
    }, 250);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

const searchTags = (query: string) =>
  TAGS.filter((tag) => tag.label.startsWith(query.toLowerCase()));

/**
 * Suggestions while typing: `@` and a name suggest people, `#` and a word suggest tags, and
 * `:` and two letters suggest emoji. The arrows move through the list, Enter or Tab puts the
 * choice in (`@Alex Kim `, `#design `, 🙂) and Escape dismisses it; focus stays in the text.
 */
export function MessageFieldSuggestions() {
  const [sent, setSent] = useState<string[]>([]);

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
        placeholder="Message (try @, # or :sm)"
        clearOnSubmit
        onSubmit={(text) => setSent((current) => [...current, text])}
        mentions={{ search: searchPeople }}
        tags={{ search: searchTags }}
        emojiSuggestions={emojiSuggestions}
      />
    </div>
  );
}
