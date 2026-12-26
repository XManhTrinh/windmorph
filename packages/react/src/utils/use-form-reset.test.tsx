import { CalendarDate, Time } from '@internationalized/date';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  startTransition,
  StrictMode,
  useActionState,
  useReducer,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { pressInPage } from '../../test/press-in-page';
import { setMediaQueries } from '../../test/setup';
import { DateField } from '../components/date-picker/DateField';
import { DateRangePicker, type DateRange } from '../components/date-picker/DatePicker';
import { COMPACT_WINDOW } from '../components/date-picker/use-media-query';
import { TimeField } from '../components/time-picker/TimeField';

/*
 * React resets a `<form action>` once its action is done, in the same commit that brings the
 * `defaultValue` the action gave. Each form here has React's own `<input defaultValue>` beside the
 * field, typed into the same way: the field has to show what that shows, and send it.
 */
type Value = CalendarDate | Time;
interface Kind {
  /** The texts and what they stand for: the first is the default there is. */
  values: [string, Value][];
  Field: (props: {
    defaultValue: Value | null;
    onChange: (value: Value | null) => void;
  }) => React.JSX.Element;
}
const KINDS: Record<string, Kind> = {
  DateField: {
    values: [
      ['03/05/2030', new CalendarDate(2030, 3, 5)],
      ['11/27/2030', new CalendarDate(2030, 11, 27)],
      ['12/24/2031', new CalendarDate(2031, 12, 24)],
    ],
    Field: ({ defaultValue, onChange }) => (
      <DateField
        label="Field"
        name="field"
        defaultValue={defaultValue as CalendarDate | null}
        onChange={onChange}
      />
    ),
  },
  TimeField: {
    values: [
      ['9:00 AM', new Time(9)],
      ['3:30 PM', new Time(15, 30)],
      ['4:15 PM', new Time(16, 15)],
    ],
    Field: ({ defaultValue, onChange }) => (
      <TimeField
        label="Field"
        name="field"
        defaultValue={defaultValue as Time | null}
        onChange={onChange}
      />
    ),
  },
};

const box = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

describe.each(Object.entries(KINDS))('%s in a form with an action', (_, { values, Field }) => {
  const [[first], [second], [third]] = values as [
    [string, Value],
    [string, Value],
    [string, Value],
  ];
  const valueOf = (text: string | null) => values.find(([known]) => known === text)?.[1] ?? null;

  /** What the action answers: the text to edit next, or `undefined` to give nothing back. */
  type Answer = (sent: string) => string | null | undefined;

  function open(answer: Answer, { strict = false, initial = first as string | null } = {}) {
    const sent: [field: string, native: string][] = [];
    const onChange = vi.fn();
    function Edit() {
      const [saved, action] = useActionState(async (before: string | null, data: FormData) => {
        sent.push([String(data.get('field')), String(data.get('native'))]);
        const next = await Promise.resolve(answer(String(data.get('field'))));
        return next === undefined ? before : next;
      }, initial);
      // What a refresh brings later, as a list fetched again after a save.
      const [refreshed, setRefreshed] = useState<string>();
      const text = refreshed ?? saved;
      return (
        <form action={action}>
          <Field defaultValue={valueOf(text)} onChange={onChange} />
          <input aria-label="Native" name="native" defaultValue={text ?? undefined} />
          <button>Save</button>
          {values.map(([to]) => (
            <button key={to} type="button" onClick={() => setRefreshed(to)}>
              Refresh to {to}
            </button>
          ))}
        </form>
      );
    }
    render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
    return { sent, onChange };
  }

  const type = async (text: string) => {
    for (const name of ['Native', 'Field']) {
      await userEvent.clear(box(name));
      await userEvent.type(box(name), text);
    }
  };
  const save = async () => {
    await press('Save');
    // The action's answer, and the reset that comes with it.
    await act(async () => {});
  };
  const expectBoth = (text: string) => {
    expect(box('Native')).toHaveValue(text);
    expect(box('Field')).toHaveValue(text);
  };

  describe.each([
    ['without StrictMode', false],
    ['in StrictMode', true],
  ])('%s', (_mode, strict) => {
    it('shows what was saved, and sends that again', async () => {
      const { sent, onChange } = open((text) => text, { strict });
      await type(second);
      await save();
      expectBoth(second);
      await save();
      expectBoth(second);
      await type(third);
      await save();
      expectBoth(third);
      await save();
      expect(sent).toEqual([second, second, third, third].map((text) => [text, text]));
      // The reset changed nothing, so it tells the app nothing.
      expect(onChange.mock.calls.map(([value]) => String(value))).toEqual(
        [second, third].map((text) => String(valueOf(text))),
      );
    });

    it('keeps what was sent when an error gives it back, from an empty field too', async () => {
      const { sent } = open((text) => text, { strict, initial: null });
      await type(second);
      await save();
      expectBoth(second);
      await save();
      expect(sent.at(-1)).toEqual([second, second]);
    });

    it('goes back to its default when an error gives nothing back', async () => {
      const { sent, onChange } = open(() => undefined, { strict });
      await type(second);
      await save();
      expectBoth(first);
      expect(onChange).toHaveBeenLastCalledWith(valueOf(first));
      await save();
      expect(sent.at(-1)).toEqual([first, first]);
    });

    // Reset, an input shows a new default until it's edited: the save's own may come after it.
    it('shows a default that comes after the reset, and never over an edit', async () => {
      const { sent, onChange } = open(() => undefined, { strict });
      await type(second);
      await save();
      expectBoth(first);
      await press(`Refresh to ${second}`);
      expectBoth(second);
      expect(onChange).toHaveBeenLastCalledWith(valueOf(second));
      const calls = onChange.mock.calls.length;
      await press(`Refresh to ${first}`);
      await press(`Refresh to ${second}`);
      expectBoth(second);
      expect(onChange).toHaveBeenCalledTimes(calls + 2);
      await save();
      expect(sent.at(-1)).toEqual([second, second]);
      await type(third);
      await press(`Refresh to ${first}`);
      expectBoth(third);
      await save();
      expect(sent.at(-1)).toEqual([third, third]);
    });

    // React puts the app's new default and the field's answer to the reset in one commit.
    it.each(['before', 'after', 'as'])(
      'shows a default its app sets just %s it resets the form',
      async (order) => {
        const onChange = vi.fn();
        function Edit() {
          const [saved, setSaved] = useState(first);
          const save = async (form: HTMLFormElement, next: string) => {
            await Promise.resolve();
            if (order === 'before') setSaved(next);
            form.reset();
            if (order === 'after') setSaved(next);
          };
          return (
            <form
              onReset={() => order === 'as' && setSaved(box('Native').value)}
              onSubmit={(event) => {
                event.preventDefault();
                void save(event.currentTarget, box('Native').value);
              }}
            >
              <Field defaultValue={valueOf(saved)} onChange={onChange} />
              <input aria-label="Native" name="native" defaultValue={saved} />
              <button>Save</button>
            </form>
          );
        }
        render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
        for (const text of [second, third]) {
          await type(text);
          await userEvent.tab();
          onChange.mockClear();
          for (let time = 0; time < 2; time += 1) {
            await save();
            expectBoth(text);
          }
          expect(onChange).not.toHaveBeenCalled();
        }
      },
    );

    // Answered before the transition is rendered, it went back to the old default on the way.
    it.each(['now', 'after a save'])(
      'hears nothing of a reset in a transition that brings what was typed: %s',
      async (when) => {
        const onChange = vi.fn();
        function Edit() {
          const [saved, setSaved] = useState(first);
          const [, startTransition] = useTransition();
          const answer = (form: HTMLFormElement | null) =>
            startTransition(() => {
              setSaved(second);
              form?.reset();
            });
          const start = (form: HTMLFormElement | null) => {
            if (when === 'now') return answer(form);
            startTransition(async () => {
              await Promise.resolve();
              answer(form);
            });
          };
          return (
            <form>
              <Field defaultValue={valueOf(saved)} onChange={onChange} />
              <input aria-label="Native" name="native" defaultValue={saved} />
              <button type="button" onClick={(event) => start(event.currentTarget.form)}>
                Save
              </button>
              <p>{saved === second && 'Saved'}</p>
            </form>
          );
        }
        render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
        await type(second);
        await userEvent.tab();
        onChange.mockClear();
        await pressInPage('Save');
        expectBoth(second);
        expect(onChange).not.toHaveBeenCalled();
      },
    );

    // A state change made in an action waits for its end, which the browser's own reset doesn't.
    it('is reset soon in an action, and keeps an edit made before that ends', async () => {
      let finish = () => {};
      const ended = new Promise<void>((resolve) => (finish = resolve));
      // An action left open would hold back those of the tests after it.
      onTestFinished(() => finish());
      function Edit() {
        const [isPending, startTransition] = useTransition();
        const start = (form: HTMLFormElement | null) =>
          startTransition(async () => {
            form?.reset();
            await ended;
          });
        return (
          <form>
            <Field defaultValue={valueOf(first)} onChange={() => {}} />
            <input aria-label="Native" name="native" defaultValue={first} />
            <button type="button" onClick={(event) => start(event.currentTarget.form)}>
              Save
            </button>
            <output>{isPending ? 'Saving' : 'Ready'}</output>
          </form>
        );
      }
      render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
      await type(second);
      await save();
      expect(box('Native')).toHaveValue(first);
      await waitFor(() => expectBoth(first));
      expect(screen.getByRole('status')).toHaveTextContent('Saving');
      await type(third);
      finish();
      await act(async () => {});
      expect(screen.getByRole('status')).toHaveTextContent('Ready');
      expectBoth(third);
    });

    it('is reset in an action when another reset right after is stopped', async () => {
      let finish = () => {};
      const ended = new Promise<void>((resolve) => (finish = resolve));
      onTestFinished(() => act(async () => finish()));
      function Edit() {
        const [saving, startTransition] = useTransition();
        const stop = useRef(false);
        const start = (form: HTMLFormElement | null) => {
          startTransition(async () => {
            form?.reset();
            await ended;
          });
          stop.current = true;
          form?.reset();
        };
        return (
          <form onReset={(event) => stop.current && event.preventDefault()}>
            <Field defaultValue={valueOf(first)} onChange={() => {}} />
            <input aria-label="Native" name="native" defaultValue={first} />
            <button type="button" onClick={(event) => start(event.currentTarget.form)}>
              Save
            </button>
            <p role="status">{saving && 'Saving'}</p>
          </form>
        );
      }
      render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
      await type(second);
      await save();
      await waitFor(() => expectBoth(first));
      expect(screen.getByRole('status')).toHaveTextContent('Saving');
    });

    it('goes back to its default when its own change resets the form in an action', async () => {
      let finish = () => {};
      const ended = new Promise<void>((resolve) => (finish = resolve));
      const onChange = vi.fn();
      function Edit() {
        const [, startTransition] = useTransition();
        return (
          <form>
            <Field
              defaultValue={valueOf(first)}
              onChange={(value) => {
                onChange(value);
                if (String(value) !== String(valueOf(second))) return;
                startTransition(async () => {
                  box('Native').form?.reset();
                  await ended;
                });
              }}
            />
            <input aria-label="Native" name="native" defaultValue={first} />
          </form>
        );
      }
      render(strict ? <StrictMode children={<Edit />} /> : <Edit />);
      await type(second);
      await userEvent.tab();
      await waitFor(() => expectBoth(first));
      finish();
      await act(async () => {});
      expectBoth(first);
      expect(onChange.mock.calls).toEqual([[valueOf(second)], [valueOf(first)]]);
    });

    it('shows no new default before a reset', async () => {
      open(() => undefined, { strict });
      await press(`Refresh to ${second}`);
      expectBoth(first);
    });

    it('shows what the action made of it, or nothing', async () => {
      const answers = [third, null];
      const { onChange } = open(() => answers.shift(), { strict });
      await type(second);
      await save();
      expectBoth(third);
      expect(onChange).toHaveBeenLastCalledWith(valueOf(third));
      await type(second);
      await save();
      expectBoth('');
      expect(onChange).toHaveBeenLastCalledWith(null);
    });
  });
});

// Such as the time it is: each `onChange` renders the app, which gives another.
it.each(Object.entries(KINDS))(
  'hears one default when each render of the app has a new one (%s)',
  async (_, { values, Field }) => {
    const onChange = vi.fn();
    function Clock() {
      const [turn, render] = useReducer((before: number) => before + 1, 0);
      return (
        <form>
          <Field
            defaultValue={values[turn % 2]![1]}
            onChange={(value) => {
              onChange(value);
              render();
            }}
          />
          <button type="reset">Reset</button>
        </form>
      );
    }
    render(<Clock />);
    await userEvent.clear(box('Field'));
    await userEvent.type(box('Field'), values[2]![0]);
    await userEvent.tab();
    onChange.mockClear();
    await press('Reset');
    expect(onChange).toHaveBeenCalledTimes(1);
  },
);

// Picked in the calendar, a date is an edit too, though nothing was typed.
it('keeps a date picked after the reset when a new default comes', async () => {
  function Edit() {
    const [day, setDay] = useState(5);
    return (
      <form>
        <DateField label="Date" defaultValue={new CalendarDate(2030, 3, day)} />
        <button type="reset">Reset</button>
        <button type="button" onClick={() => setDay(day + 1)}>
          Refresh
        </button>
      </form>
    );
  }
  render(<Edit />);
  await press('Reset');
  await press('Refresh');
  expect(box('Date')).toHaveValue('03/06/2030');
  await press('Open calendar');
  await userEvent.click(screen.getByRole('button', { name: /March 20, 2030/ }));
  await press('OK');
  await press('Refresh');
  expect(box('Date')).toHaveValue('03/20/2030');
});

// The pick ends a reset that waits for its action too: it was made after it.
it.each<
  [string, { isCompact?: boolean; field: ReactNode; pick: () => Promise<void>; text: string }]
>([
  [
    'date picked in the calendar',
    {
      field: <DateField label="Field" defaultValue={new CalendarDate(2030, 3, 5)} />,
      pick: async () => {
        await press('Open calendar');
        await press('Wednesday, March 20, 2030');
        await press('OK');
      },
      text: '03/20/2030',
    },
  ],
  [
    'date picked in the dialog of a compact window',
    {
      isCompact: true,
      field: <DateField label="Field" defaultValue={new CalendarDate(2030, 3, 5)} />,
      pick: async () => {
        await press('Open calendar');
        await screen.findByRole('dialog');
        await press('Wednesday, March 20, 2030');
        await press('Save');
      },
      text: '03/20/2030',
    },
  ],
  [
    'time picked in the list',
    {
      field: <TimeField label="Field" presentation="docked" defaultValue={new Time(9)} />,
      pick: async () => {
        await press('Open time picker');
        await userEvent.click(await screen.findByRole('option', { name: '11:00 AM' }));
      },
      text: '11:00 AM',
    },
  ],
  [
    'time picked in the dialog',
    {
      field: <TimeField label="Field" defaultValue={new Time(9)} />,
      pick: async () => {
        await press('Open time picker');
        const hour = (await screen.findByRole('dialog')).querySelector('input')!;
        await userEvent.clear(hour);
        await userEvent.type(hour, '11');
        await press('OK');
      },
      text: '11:00 AM',
    },
  ],
])('keeps a %s while a reset waits for an action to end', async (_, { isCompact, ...kind }) => {
  if (isCompact) setMediaQueries({ [COMPACT_WINDOW]: true });
  let finish = () => {};
  const ended = new Promise<void>((resolve) => (finish = resolve));
  render(
    <form>
      {kind.field}
      <button
        type="button"
        onClick={({ currentTarget }) =>
          startTransition(async () => {
            currentTarget.form?.reset();
            await ended;
          })
        }
      >
        Send
      </button>
    </form>,
  );
  await press('Send');
  await kind.pick();
  await act(async () => finish());
  expect(box('Field')).toHaveValue(kind.text);
});

// A range picker's typed fields have no `name`, so the form neither sends nor resets them.
it('leaves the dates of a range picker as they are after a form action', async () => {
  const range: DateRange = {
    start: new CalendarDate(2030, 3, 5),
    end: new CalendarDate(2030, 3, 9),
  };
  function Edit() {
    const [saved, setSaved] = useState(range);
    const [, action] = useActionState(async () => setSaved(edited), undefined);
    const [edited, setEdited] = useState(range);
    return (
      <form action={action}>
        <DateRangePicker defaultMode="input" defaultValue={saved} onChange={setEdited} />
        <button>Save</button>
        <output>{String(saved.end)}</output>
      </form>
    );
  }
  render(<Edit />);
  const end = box('End date');
  await userEvent.clear(end);
  await userEvent.type(end, '03/20/2030');
  for (let i = 0; i < 2; i++) {
    await press('Save');
    await act(async () => {});
    expect(screen.getByRole('status')).toHaveTextContent('2030-03-20');
    expect(box('Start date')).toHaveValue('03/05/2030');
    expect(end).toHaveValue('03/20/2030');
  }
});
