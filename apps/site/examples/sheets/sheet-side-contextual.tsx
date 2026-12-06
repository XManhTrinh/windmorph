'use client';

import { Button, IconButton, List, ListItem, SheetTrigger, SideSheet } from '@windmorph/react';
import { useState } from 'react';
import { CloseIcon, DeleteIcon } from '../../components/icons';

const FILES = ['Budget.xlsx', 'Notes.txt', 'Plan.pdf', 'Photo.jpg'];

/**
 * A contextual header in selection mode, as M3's contextual top bar: once files are selected,
 * the leading close clears the selection (`onBack` with `backIcon` and `labels.back`), the
 * title counts them and the actions act on them. `closeButton={false}` leaves out the
 * sheet's own close meanwhile, so only one close icon shows; it comes back with the normal
 * header. `aria-label` keeps the sheet's name as the title changes. Escape in the list
 * clears the selection first, then closes the sheet.
 */
export function SheetSideContextual() {
  const [selected, setSelected] = useState<Set<string | number> | 'all'>(new Set());
  const count = selected === 'all' ? FILES.length : selected.size;
  const selecting = count > 0;
  return (
    <SheetTrigger>
      <Button>Open files</Button>
      <SideSheet
        aria-label="Files"
        title={selecting ? `${count} selected` : 'Files'}
        closeButton={!selecting}
        {...(selecting
          ? {
              onBack: () => setSelected(new Set()),
              backIcon: <CloseIcon />,
              labels: { back: 'Clear selection' },
              actions: (
                <IconButton
                  variant="standard"
                  icon={<DeleteIcon />}
                  aria-label="Delete"
                  onPress={() => setSelected(new Set())}
                />
              ),
            }
          : {})}
      >
        <List
          aria-label="Files"
          selectionMode="multiple"
          selectedKeys={selected}
          onSelectionChange={setSelected}
        >
          {FILES.map((file) => (
            <ListItem key={file}>{file}</ListItem>
          ))}
        </List>
      </SideSheet>
    </SheetTrigger>
  );
}
