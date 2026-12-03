import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconButton } from '../components/icon-button/IconButton';
import { Menu, MenuItem } from '../components/menu/Menu';
import { MenuTrigger } from '../components/menu/menu-trigger';
import { ButtonBase } from './ButtonBase';

describe('ButtonBase', () => {
  it('sets data-dragged from the dragged input, for every element type', () => {
    render(
      <>
        <ButtonBase dragged>Button</ButtonBase>
        <ButtonBase dragged as="div">
          Div
        </ButtonBase>
        <ButtonBase dragged href="/trips">
          Link
        </ButtonBase>
        <ButtonBase dragged toggle>
          Toggle
        </ButtonBase>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Button' })).toHaveAttribute('data-dragged');
    expect(screen.getByRole('button', { name: 'Div' })).toHaveAttribute('data-dragged');
    expect(screen.getByRole('link', { name: 'Link' })).toHaveAttribute('data-dragged');
    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('data-dragged');
  });

  it("keeps a consumer's tabIndex, for every element type, and none while disabled", () => {
    render(
      <>
        <ButtonBase tabIndex={-1}>Button</ButtonBase>
        <ButtonBase tabIndex={-1} as="div">
          Div
        </ButtonBase>
        <ButtonBase tabIndex={-1} href="/trips">
          Link
        </ButtonBase>
        <ButtonBase tabIndex={-1} toggle>
          Toggle
        </ButtonBase>
        <ButtonBase tabIndex={-1} pending>
          Pending
        </ButtonBase>
        <ButtonBase>Plain</ButtonBase>
        <ButtonBase tabIndex={0} as="div" disabled>
          Disabled
        </ButtonBase>
      </>,
    );
    for (const name of ['Button', 'Div', 'Toggle', 'Pending']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('tabindex', '-1');
    }
    expect(screen.getByRole('link', { name: 'Link' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'Plain' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: 'Disabled' })).not.toHaveAttribute('tabindex');
  });

  it("keeps a menu button's tabIndex, with its tooltip around it", () => {
    render(
      <MenuTrigger>
        <IconButton tabIndex={-1} aria-label="More" icon={<svg />} />
        <Menu>
          <MenuItem key="copy">Copy</MenuItem>
        </Menu>
      </MenuTrigger>,
    );
    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('tabindex', '-1');
  });

  it("keeps a consumer's data-dragged instead of overwriting it", () => {
    const { rerender } = render(<ButtonBase data-dragged="">Card</ButtonBase>);
    expect(screen.getByRole('button')).toHaveAttribute('data-dragged');
    rerender(<ButtonBase>Card</ButtonBase>);
    expect(screen.getByRole('button')).not.toHaveAttribute('data-dragged');
  });
});
