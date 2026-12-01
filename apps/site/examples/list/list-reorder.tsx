'use client';

import { List, ListItem, ListItemAvatar } from '@windmorph/react';
import { useState } from 'react';

const STOPS = [
  { key: 'harbour', name: 'Harbour', time: '9:00' },
  { key: 'old-town', name: 'Old town', time: '10:30' },
  { key: 'market', name: 'Night market', time: '13:00' },
  { key: 'river', name: 'River walk', time: '15:30' },
];

/**
 * Items a person puts in order: drag a handle with a mouse, a finger or a pen, or press it for
 * Move up, Move down, to the top and to the bottom. `onReorder` gives back every key in the new
 * order, and the list renders the items in it.
 */
export function ListReorder() {
  const [order, setOrder] = useState(STOPS.map((stop) => stop.key));
  const byKey = new Map(STOPS.map((stop) => [stop.key, stop]));
  return (
    <div className="w-full max-w-sm rounded-corner-extra-large bg-surface-container p-3">
      <List
        aria-label="Day plan"
        variant="segmented"
        onReorder={(keys) => setOrder(keys.map(String))}
      >
        {order.map((key, index) => {
          const stop = byKey.get(key)!;
          return (
            <ListItem
              key={key}
              leading={<ListItemAvatar>{index + 1}</ListItemAvatar>}
              supportingText={stop.time}
            >
              {stop.name}
            </ListItem>
          );
        })}
      </List>
    </div>
  );
}
