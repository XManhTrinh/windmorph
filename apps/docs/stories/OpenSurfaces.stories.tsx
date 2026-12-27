import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  BottomSheet,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Menu,
  MenuItem,
  MenuTrigger,
  Select,
  SelectItem,
  SheetTrigger,
  SubmenuTrigger,
} from '@windmorph/react';
import { useModalOpen, useOpenPopupBoxes, useOpenSurface } from '@windmorph/react/primitives';
import { useRef, useState } from 'react';

const meta = { title: 'Foundations/Open surfaces' } satisfies Meta;

export default meta;

/** An overlay of the page's own, in its flow, so it moves with the page. */
function Note() {
  const ref = useRef<HTMLParagraphElement>(null);
  useOpenSurface('popup', ref);
  return (
    <p
      ref={ref}
      data-testid="note"
      className="rounded-corner-medium bg-tertiary-container p-4 text-on-tertiary-container"
    >
      Three stops
    </p>
  );
}

/**
 * What the two hooks see: whether a modal is open, and a dashed line round each open popup, where
 * the page is told that it is.
 */
export const OpenSurfaces: StoryObj = {
  render: function Render() {
    const native = useRef<HTMLDialogElement>(null);
    const inside = useRef<HTMLParagraphElement>(null);
    const modal = useModalOpen();
    const overInside = useModalOpen(inside);
    const boxes = useOpenPopupBoxes();
    const [note, setNote] = useState(false);
    return (
      <div className="flex min-h-[1600px] flex-col items-start gap-4 bg-surface p-4 pt-48 text-on-surface">
        <output data-testid="modal">{modal ? 'A modal is open' : 'No modal is open'}</output>
        <DialogTrigger>
          <Button>Dialog</Button>
          <Dialog>
            <DialogTitle>Trip</DialogTitle>
            <DialogContent>
              <p ref={inside} data-testid="inside">
                {overInside ? 'Under another modal' : 'Under none'}
              </p>
              <Button onPress={() => native.current?.showModal()}>Native over it</Button>
            </DialogContent>
          </Dialog>
        </DialogTrigger>
        <SheetTrigger>
          <Button>Sheet</Button>
          <BottomSheet aria-label="Trip">
            <p className="p-6">Three stops</p>
          </BottomSheet>
        </SheetTrigger>
        <Button onPress={() => native.current?.showModal()}>Native dialog</Button>
        <MenuTrigger>
          <Button>Menu</Button>
          <Menu presentation="popover">
            <MenuItem>Rename</MenuItem>
            <SubmenuTrigger>
              <MenuItem>Move to</MenuItem>
              <Menu>
                <MenuItem>Archive</MenuItem>
                <MenuItem>Drafts</MenuItem>
              </Menu>
            </SubmenuTrigger>
          </Menu>
        </MenuTrigger>
        <Select label="Town" presentation="menu">
          <SelectItem key="lyon">Lyon</SelectItem>
          <SelectItem key="basel">Basel</SelectItem>
          <SelectItem key="split">Split</SelectItem>
        </Select>
        <Button onPress={() => setNote(!note)}>Note</Button>
        {note && (
          <div>
            <Note />
          </div>
        )}
        {boxes.map(({ left, top, width, height }, index) => (
          <div
            key={index}
            data-testid="box"
            aria-hidden="true"
            className="pointer-events-none fixed z-(--md-sys-z-tooltip) outline-2 outline-error outline-dashed"
            style={{ left, top, width, height }}
          />
        ))}
        <dialog ref={native} aria-label="Terms" className="m-auto p-6">
          <form method="dialog">
            <button type="submit">Agree</button>
          </form>
        </dialog>
      </div>
    );
  },
};
