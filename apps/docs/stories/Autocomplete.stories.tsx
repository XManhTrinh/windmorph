import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Autocomplete,
  AutocompleteItem,
  AutocompleteSection,
  DENSITIES,
  matchesSearch,
  type Density as DensityLevel,
  type AutocompleteKey,
  type TextFieldVariant,
} from '@windmorph/react';
import { useEffect, useState } from 'react';
import { SearchIcon } from './icons';
import {
  LAYOUT_OVERRIDES,
  LAYOUT_OVERRIDE_NAMES,
  type LayoutOverrideName,
} from './layout-overrides';

const meta = {
  title: 'Components/Autocomplete',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj;

interface City {
  id: string;
  name: string;
  country: string;
}

const CITIES: City[] = [
  { id: 'zrh', name: 'Zürich', country: 'Switzerland' },
  { id: 'sp', name: 'São Paulo', country: 'Brazil' },
  { id: 'mlg', name: 'Málaga', country: 'Spain' },
  { id: 'ldn', name: 'London', country: 'United Kingdom' },
  { id: 'bham', name: 'Birmingham', country: 'United Kingdom' },
  { id: 'syd', name: 'Sydney', country: 'Australia' },
  { id: 'mel', name: 'Melbourne', country: 'Australia' },
  { id: 'hou', name: 'Houston', country: 'United States' },
  { id: 'sj', name: 'San Jose', country: 'United States' },
];

const renderCity = (city: City) => (
  <AutocompleteItem key={city.id} description={city.country}>
    {city.name}
  </AutocompleteItem>
);

/** Both variants: empty, chosen, a leading icon, invalid and disabled. */
export const Variants: Story = {
  render: () => (
    <div className="grid gap-6 bg-surface p-4 medium:grid-cols-2" data-testid="variants">
      {(['filled', 'outlined'] as const).map((variant) => (
        <div key={variant} className="flex flex-col gap-6">
          <Autocomplete
            variant={variant}
            label="City"
            defaultItems={CITIES}
            supportingText="Where you live"
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            label="City"
            defaultItems={CITIES}
            defaultValue="ldn"
            leadingIcon={<SearchIcon />}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            label="City"
            defaultItems={CITIES}
            required
            invalid
            errorMessage="Choose a city"
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            label="City"
            defaultItems={CITIES}
            defaultValue="zrh"
            disabled
          >
            {renderCity}
          </Autocomplete>
        </div>
      ))}
    </div>
  ),
};

/** Grouped by country, with sections. */
export const Sections: Story = {
  render: () => {
    const countries = [...new Set(CITIES.map((city) => city.country))];
    return (
      <div className="bg-surface p-4" style={{ minHeight: 480 }} data-testid="sections">
        <Autocomplete label="City">
          {countries.map((country) => (
            <AutocompleteSection key={country} title={country}>
              {CITIES.filter((city) => city.country === country).map((city) => (
                <AutocompleteItem key={city.id}>{city.name}</AutocompleteItem>
              ))}
            </AutocompleteSection>
          ))}
        </Autocomplete>
      </div>
    );
  },
};

/** Multiple selection as input chips; Backspace in the empty input removes the last one. */
export const Multiple: Story = {
  render: function Render() {
    const [value, setValue] = useState<AutocompleteKey[]>(['zrh', 'ldn']);
    return (
      <div className="flex flex-col gap-4 bg-surface p-4" data-testid="multiple">
        <Autocomplete
          label="Cities you'd move to"
          selectionMode="multiple"
          defaultItems={CITIES}
          value={value}
          onChange={setValue}
          maxSelections={3}
          supportingText="Up to three"
        >
          {renderCity}
        </Autocomplete>
        <p className="text-body-medium text-on-surface-variant">
          Value: <output data-testid="value">{value.join(', ') || '(none)'}</output>
        </p>
      </div>
    );
  },
};

/** Options loaded for what was typed, with the loading indicator meanwhile. */
export const Async: Story = {
  render: function Render() {
    const [query, setQuery] = useState('');
    const [items, setItems] = useState<City[]>([]);
    const [loading, setLoading] = useState(false);
    useEffect(() => {
      if (!query) return;
      const timer = setTimeout(() => {
        setItems(CITIES.filter((city) => matchesSearch(city.name, query)));
        setLoading(false);
      }, 600);
      return () => clearTimeout(timer);
    }, [query]);
    return (
      <div className="bg-surface p-4" style={{ minHeight: 360 }} data-testid="async">
        <Autocomplete
          label="City"
          items={items}
          inputValue={query}
          onInputChange={(next) => {
            setQuery(next);
            setLoading(next !== '');
            if (!next) setItems([]);
          }}
          loading={loading}
        >
          {renderCity}
        </Autocomplete>
      </div>
    );
  },
};

interface Person {
  id: string;
  name: string;
}
const PEOPLE: Person[] = [
  { id: 'alex', name: 'Alex Morgan' },
  { id: 'priya', name: 'Priya Nair' },
  { id: 'zoe', name: 'Zoë Müller' },
];
/**
 * A people picker: several choices from options loaded for what was typed. A chosen person
 * keeps their chip, with their picture, when the next search no longer lists them.
 */
export const AsyncMultiple: Story = {
  render: function Render() {
    const [query, setQuery] = useState('');
    const [items, setItems] = useState<Person[]>([]);
    const [loading, setLoading] = useState(false);
    const [value, setValue] = useState<AutocompleteKey[]>([]);
    useEffect(() => {
      if (!query) return;
      const timer = setTimeout(() => {
        setItems(PEOPLE.filter((person) => matchesSearch(person.name, query)));
        setLoading(false);
      }, 300);
      return () => clearTimeout(timer);
    }, [query]);
    return (
      <div className="bg-surface p-4" style={{ minHeight: 360 }} data-testid="async-multiple">
        <Autocomplete
          label="People"
          selectionMode="multiple"
          items={items}
          inputValue={query}
          onInputChange={(next) => {
            setQuery(next);
            setLoading(next !== '');
            if (!next) setItems([]);
          }}
          value={value}
          onChange={(next) => setValue((next ?? []) as AutocompleteKey[])}
          loading={loading}
        >
          {(person: Person) => (
            <AutocompleteItem
              key={person.id}
              leadingIcon={<span className="block size-6 rounded-full bg-primary" />}
            >
              {person.name}
            </AutocompleteItem>
          )}
        </Autocomplete>
        <p className="mt-4 text-body-medium text-on-surface-variant">
          Value: <output data-testid="value">{value.join(', ') || '(none)'}</output>
        </p>
      </div>
    );
  },
};
/** Free text with `allowCustomValue`, and labels the app passes in. */
export const CustomLabels: Story = {
  render: () => (
    <div className="bg-surface p-4" data-testid="custom-labels">
      <Autocomplete
        label="City"
        defaultItems={CITIES}
        allowCustomValue
        labels={{
          noResults: 'Nothing found',
          loading: 'Loading',
          showOptions: 'Show options',
          remove: 'Remove',
        }}
      >
        {renderCity}
      </Autocomplete>
    </div>
  ),
};

/** Controlled, inside a form, with the value it reports. */
export const Interactive: Story = {
  render: function Render() {
    const [city, setCity] = useState<AutocompleteKey | null>(null);
    return (
      <form className="flex flex-col gap-4 bg-surface p-4" data-testid="interactive">
        <Autocomplete
          label="City"
          name="city"
          defaultItems={CITIES}
          value={city}
          onChange={setCity}
          clearable
          disabledKeys={['mlg']}
        >
          {renderCity}
        </Autocomplete>
        <p className="text-body-medium text-on-surface-variant">
          Value: <output data-testid="value">{city ?? '(none)'}</output>
        </p>
      </form>
    );
  },
};

/**
 * Clearable, single and multiple, with and without a label: the field keeps its 56px
 * container as text is typed, an option is chosen and the clear button shows.
 */
export const Clearable: StoryObj<{ variant: TextFieldVariant }> = {
  args: { variant: 'filled' },
  argTypes: { variant: { control: 'inline-radio', options: ['filled', 'outlined'] } },
  render: ({ variant }) => (
    <div className="flex flex-col gap-6 bg-surface p-4" style={{ minHeight: 480 }}>
      <Autocomplete variant={variant} label="City" defaultItems={CITIES} clearable>
        {renderCity}
      </Autocomplete>
      <Autocomplete variant={variant} aria-label="Town" defaultItems={CITIES} clearable>
        {renderCity}
      </Autocomplete>
      <Autocomplete
        variant={variant}
        label="Cities"
        selectionMode="multiple"
        defaultItems={CITIES}
        clearable
      >
        {renderCity}
      </Autocomplete>
    </div>
  ),
};

/**
 * Web density 0 to -3, one column per level: the field loses 4px per step (56 → 44px), and
 * with chips its first row too. Each field is `data-testid="<level>-<case>"`.
 */
export const Density: StoryObj<{ variant: TextFieldVariant }> = {
  args: { variant: 'filled' },
  argTypes: { variant: { control: 'inline-radio', options: ['filled', 'outlined'] } },
  render: ({ variant }) => (
    <div className="grid grid-cols-4 items-start gap-4 bg-surface p-4" data-testid="density">
      {DENSITIES.map((density: DensityLevel) => (
        <div key={density} className="flex min-w-0 flex-col gap-4">
          <p className="text-title-small">{`Density ${density}`}</p>
          <Autocomplete
            variant={variant}
            density={density}
            label="City"
            defaultItems={CITIES}
            className="w-full"
            data-testid={`${density}-empty`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            label="City"
            defaultItems={CITIES}
            defaultInputValue="Lon"
            clearable
            className="w-full"
            data-testid={`${density}-clear`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            aria-label="Town"
            defaultItems={CITIES}
            defaultValue="zrh"
            className="w-full"
            data-testid={`${density}-no-label`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            label="City"
            defaultItems={CITIES}
            invalid
            errorMessage="Choose a city"
            className="w-full"
            data-testid={`${density}-error`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            label="City"
            defaultItems={CITIES}
            defaultValue="ldn"
            disabled
            className="w-full"
            data-testid={`${density}-disabled`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            label="Cities"
            selectionMode="multiple"
            defaultItems={CITIES}
            defaultValue={['zrh']}
            className="w-full"
            data-testid={`${density}-chips`}
          >
            {renderCity}
          </Autocomplete>
          <Autocomplete
            variant={variant}
            density={density}
            aria-label="Towns"
            selectionMode="multiple"
            defaultItems={CITIES}
            defaultValue={['sp']}
            className="w-full"
            data-testid={`${density}-chips-no-label`}
          >
            {renderCity}
          </Autocomplete>
        </div>
      ))}
    </div>
  ),
};

/** Layout safety (architecture §10). */
export const LayoutOverride: StoryObj<{
  override: LayoutOverrideName;
  transformedAncestor: boolean;
}> = {
  args: { override: 'none', transformedAncestor: false },
  argTypes: { override: { control: 'select', options: LAYOUT_OVERRIDE_NAMES } },
  render: ({ override, transformedAncestor }) => (
    <div
      className={transformedAncestor ? 'translate-x-2' : undefined}
      style={{ minHeight: 360, width: 360 }}
    >
      <Autocomplete
        data-testid="target"
        label="City"
        defaultItems={CITIES}
        className={LAYOUT_OVERRIDES[override]}
      >
        {renderCity}
      </Autocomplete>
    </div>
  ),
};
