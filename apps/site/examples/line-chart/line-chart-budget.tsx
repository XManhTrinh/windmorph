'use client';

import { ChartFrame, LineChart, type ChartReference } from '@windmorph/react-pro/charts';

const DAYS = Array.from({ length: 10 }, (_, index) => {
  const day = index * 3 + 1;
  return { key: `2026-06-${day}`, tick: `${day} Jun`, name: `${day} June` };
});

const BUDGET: ChartReference[] = [
  { key: 'included', label: 'Included', value: 200 },
  { key: 'budget', label: 'Budget', value: 500 },
];

/**
 * What a month has used so far, and where it is heading. The `dotted` line carries on from the
 * last day, in the same `slot`, so it has the same colour; `references` draws the amounts it is
 * measured against, with their names.
 */
export function LineChartBudget() {
  return (
    <ChartFrame title="Storage used" description="June so far, in GB" className="w-full">
      <LineChart
        places={DAYS}
        placeLabel="Day"
        subject="used"
        references={BUDGET}
        series={[
          {
            key: 'used',
            label: 'Used',
            slot: 1,
            values: [20, 85, 130, 210, 260, 330, null, null, null, null],
          },
          {
            key: 'pace',
            label: 'At this pace',
            slot: 1,
            dotted: true,
            values: [null, null, null, null, null, 330, 392, 454, 516, 578],
          },
        ]}
      />
    </ChartFrame>
  );
}
