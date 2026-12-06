'use client';

import { Button, Menu, MenuGroup, MenuItem, MenuTrigger } from '@windmorph/react';
import { useState } from 'react';

/**
 * One on/off setting beside actions: `control="checkbox"` gives "Active status" a state of its
 * own, drawn as M3's selected item with its check. A press, Enter or Space toggles it and keeps
 * the menu open; "Profile" and "Sign out" stay actions that close it.
 */
export function MenuSetting() {
  const [active, setActive] = useState(true);
  return (
    <MenuTrigger>
      <Button variant="tonal">Account</Button>
      <Menu aria-label="Account">
        <MenuGroup aria-label="Profile">
          <MenuItem key="profile">Profile</MenuItem>
          <MenuItem
            key="active"
            control="checkbox"
            checked={active}
            onCheckedChange={setActive}
            description="Others see when you're online"
          >
            Active status
          </MenuItem>
        </MenuGroup>
        <MenuGroup aria-label="Session">
          <MenuItem key="sign-out">Sign out</MenuItem>
        </MenuGroup>
      </Menu>
    </MenuTrigger>
  );
}
