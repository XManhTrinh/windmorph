import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DatePickerSave } from '../examples/date-picker/date-picker-save';
import { TimeFieldOptional } from '../examples/time-field/time-field-optional';

/**
 * A typed field gives its value as the focus leaves it, and a screen reader's click doesn't move
 * the focus. The examples people copy save what is typed all the same.
 */
const clickSave = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }));

async function type(field: HTMLElement, text: string) {
  const user = userEvent.setup();
  await user.clear(field);
  await user.type(field, text);
  expect(field).toHaveFocus();
}

describe("the examples with a Save of the page's own", () => {
  it('saves the date just typed, and none that is refused', async () => {
    render(<DatePickerSave />);
    const field = screen.getByRole('textbox');
    await type(field, '04/05/2030');
    clickSave();
    expect(screen.getByText('Saved: 2030-04-05')).toBeInTheDocument();
    for (const refused of ['99/99/2030', '04/05/2029', ' ']) {
      await type(field, refused);
      clickSave();
      expect(field).toBeInvalid();
      expect(screen.getByText('Saved: 2030-04-05')).toBeInTheDocument();
    }
    await type(field, '06/07/2030');
    clickSave();
    expect(screen.getByText('Saved: 2030-06-07')).toBeInTheDocument();
  });

  it('saves the time just typed, or none, and nothing that is refused', async () => {
    render(<TimeFieldOptional />);
    const field = screen.getByRole('textbox');
    await type(field, '99:99');
    clickSave();
    expect(field).toBeInvalid();
    expect(screen.getByText('Saved: nothing yet')).toBeInTheDocument();
    await type(field, '9:30');
    clickSave();
    expect(screen.getByText('Saved: 09:30:00')).toBeInTheDocument();
    await userEvent.setup().clear(field);
    clickSave();
    expect(screen.getByText('Saved: no reminder')).toBeInTheDocument();
  });
});
