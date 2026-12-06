import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { axeViolations } from '../../../test/axe';
import { cn } from '../../utils/cn';
import { checkboxStyles } from './checkbox-styles';
import { CheckboxIndicator } from './CheckboxIndicator';

describe('CheckboxIndicator', () => {
  it('draws the box alone: no input, no tab stop, hidden from assistive tech', async () => {
    const { container } = render(<CheckboxIndicator />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('SPAN');
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveClass('group/control');
    expect(container.querySelector('input')).toBeNull();
    expect(container.querySelector('[tabindex]')).toBeNull();
    expect(container.querySelector('[data-touch-target]')).toBeNull();
    expect(root.querySelector('[data-slot="box"] svg')).not.toBeNull();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it('stays hidden from assistive tech whatever the app passes', () => {
    const { container } = render(<CheckboxIndicator aria-hidden={false} />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it("draws Checkbox's box: the recipe's classes, joined without the recipe", () => {
    const { container } = render(<CheckboxIndicator />);
    const slots = checkboxStyles();
    const box = container.querySelector('[data-slot="box"]')!;
    expect(box.getAttribute('class')).toBe(slots.box());
    expect(box.querySelector('svg')!.getAttribute('class')).toBe(slots.icon());
    const [check, dash] = box.querySelectorAll('path');
    expect(check!.getAttribute('class')).toBe(cn(slots.mark(), slots.check()));
    expect(dash!.getAttribute('class')).toBe(cn(slots.mark(), slots.dash()));
  });

  it('carries the state its box draws, the dash winning over the check', () => {
    const { container, rerender } = render(<CheckboxIndicator />);
    const root = container.firstElementChild as HTMLElement;
    for (const name of ['checked', 'indeterminate', 'invalid', 'disabled']) {
      expect(root).not.toHaveAttribute(`data-${name}`);
    }
    rerender(<CheckboxIndicator checked invalid disabled />);
    expect(root).toHaveAttribute('data-checked');
    expect(root).toHaveAttribute('data-invalid');
    expect(root).toHaveAttribute('data-disabled');
    rerender(<CheckboxIndicator checked indeterminate />);
    expect(root).not.toHaveAttribute('data-checked');
    expect(root).toHaveAttribute('data-indeterminate');
  });

  it("reads the checkbox's tokens and merges an app's token sets", () => {
    const { container } = render(<CheckboxIndicator data-tokens="app-row-mark" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('data-tokens')!.split(' ')).toEqual(
      expect.arrayContaining(['md-comp-checkbox', 'app-row-mark']),
    );
    expect(root.querySelector('[data-slot="box"]')).toHaveAttribute(
      'data-tokens',
      'md-comp-checkbox',
    );
  });

  it('puts className, style, ref, id and DOM attributes on the root and classNames on its parts', () => {
    const ref = createRef<HTMLSpanElement>();
    const { container } = render(
      <CheckboxIndicator
        ref={ref}
        id="mark"
        data-probe="yes"
        style={{ marginInlineEnd: 16 }}
        className="align-top"
        classNames={{ box: 'rounded-[4px]', icon: 'stroke-[3px]' }}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute('id', 'mark');
    expect(root).toHaveAttribute('data-probe', 'yes');
    expect(root).toHaveStyle({ marginInlineEnd: '16px' });
    // The consumer's class wins over the root's own alignment through `cn()`.
    expect(root).toHaveClass('align-top');
    expect(root).not.toHaveClass('align-middle');
    const box = root.querySelector('[data-slot="box"]')!;
    expect(box).toHaveClass('rounded-[4px]');
    expect(box).not.toHaveClass('rounded-[2px]');
    expect(box.querySelector('svg')).toHaveClass('stroke-[3px]');
  });

  it('leaves the name, the state and the keys to the control around it', async () => {
    function Row() {
      const [checked, setChecked] = useState(false);
      return (
        <div
          role="checkbox"
          aria-checked={checked}
          tabIndex={0}
          onClick={() => setChecked(!checked)}
        >
          <CheckboxIndicator checked={checked} />
          Weekly report
        </div>
      );
    }
    const { container } = render(<Row />);
    const row = screen.getByRole('checkbox', { name: 'Weekly report' });
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    await userEvent.click(row);
    expect(row).toHaveAttribute('aria-checked', 'true');
    expect(container.querySelector('[data-tokens~="md-comp-checkbox"]')).toHaveAttribute(
      'data-checked',
    );
    expect(await axeViolations(container)).toEqual([]);
  });
});
