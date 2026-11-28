'use client';

import { Avatar, type TagSuggestion } from '@windmorph/react-pro';
import { createEmojiSuggestions } from '@windmorph/react-pro/emoji-picker';
import { FormattedText, RichMessageField } from '@windmorph/react-pro/rich-text';
import { useState } from 'react';

const PEOPLE = [
  { id: 'u1', label: 'Alex Kim', description: '@alex.kim · Friend' },
  { id: 'u2', label: 'Sam Lee', description: '@sam.lee · Friend' },
  { id: 'u3', label: 'Priya Shah', description: '@priya.shah · Following' },
];

const TAGS: TagSuggestion[] = [
  { id: 't-design', label: 'design', description: '1,204 posts' },
  { id: 't-desserts', label: 'desserts', description: '860 posts' },
  { id: 't-dinner', label: 'dinner', description: '2,045 posts' },
];

/** Emoji after `:`, built once for the page: the data loads on the first `:` typed. */
const emojiSuggestions = createEmojiSuggestions({ storageKey: 'docs-emoji-picker' });

/**
 * Mentions, tags and emoji together: a picked person or tag goes in as one token, stored as
 * `<@id|Name>` or `<#id|tag>`, and an emoji as text. `FormattedText` shows the tokens, here
 * as links with `renderMention` and `renderTag`.
 */
export function RichMessageFieldSuggestions() {
  const [posts, setPosts] = useState([
    'Crème brûlée for <@u2|Sam Lee> tonight 🍮 <#t-desserts|desserts>',
  ]);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ul className="flex flex-col gap-2" aria-label="Posts">
        {posts.map((post, index) => (
          <li
            key={index}
            className="rounded-corner-large bg-surface-container px-4 py-2 text-body-medium text-on-surface"
          >
            <FormattedText
              text={post}
              renderMention={({ id, label }) => (
                <a href={`#demo-person-${id}`} className="wm-mention hover:underline">
                  {label}
                </a>
              )}
              renderTag={({ id, label }) => (
                <a href={`#demo-tag-${id}`} className="wm-tag hover:underline">
                  #{label}
                </a>
              )}
            />
          </li>
        ))}
      </ul>
      <RichMessageField
        aria-label="Write a post"
        placeholder="Write a post… (try @, # or :sm)"
        leading={<Avatar name="Alex Morgan" decorative size="md" />}
        sendVariant="standard"
        clearOnSubmit
        onSubmit={(text) => setPosts((current) => [...current, text])}
        mentions={{
          search: (query) =>
            PEOPLE.filter((person) => person.label.toLowerCase().includes(query.toLowerCase())).map(
              (person) => ({
                ...person,
                avatar: <Avatar name={person.label} decorative size="sm" />,
              }),
            ),
        }}
        tags={{
          search: (query) => TAGS.filter((tag) => tag.label.startsWith(query.toLowerCase())),
        }}
        emojiSuggestions={emojiSuggestions}
      />
    </div>
  );
}
