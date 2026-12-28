'use client';

import {
  Calendar,
  type CalendarEventInput,
  type CalendarResource,
} from '@windmorph/react-pro/calendar';
import { createElement } from 'react';
import { DENSITY_OPTIONS, type PlaygroundDescriptor, asDensity, loose } from './shared';

const CalendarAny = loose(Calendar);

const CALENDAR_EVENTS: CalendarEventInput[] = [
  {
    id: 'standup',
    title: 'Standup',
    start: '2026-11-11T09:00:00Z',
    end: '2026-11-11T09:30:00Z',
    status: 'Confirmed',
    resourceIds: ['room-a'],
  },
  {
    id: 'review',
    title: 'Design review',
    start: '2026-11-12T13:00:00Z',
    end: '2026-11-12T14:30:00Z',
    color: 'tertiary',
    resourceIds: ['room-b'],
  },
  { id: 'trip', title: 'Conference', allDay: true, start: '2026-11-16', end: '2026-11-18' },
];
const CALENDAR_ZONE = { timeZone: 'UTC', now: '2026-11-11T08:00:00Z' };
const CALENDAR_ROOMS: CalendarResource[] = [
  { id: 'room-a', title: 'Room A' },
  { id: 'room-b', title: 'Room B' },
];
/** Every view, so the view control works: left to its default, a narrow preview offers two. */
const CALENDAR_VIEWS = [
  'month',
  'week',
  'day',
  'agenda',
  'resource-schedule',
  'resource-timeline',
] as const;
const isResourceView = (values: Record<string, unknown>) =>
  String(values.view ?? '').startsWith('resource');

/** The calendar's playground. */
export const CALENDAR_DESCRIPTORS: Record<string, PlaygroundDescriptor> = {
  calendar: {
    component: 'Calendar',
    importFrom: '@windmorph/react-pro/calendar',
    notRendered: {
      CalendarToolbar: 'A part `Calendar` composes for you; pass `toolbar` to replace it.',
      CalendarMonthView: 'A part `Calendar` composes for you.',
      CalendarTimeGridView: 'A part `Calendar` composes for you.',
      CalendarAgendaView: 'A part `Calendar` composes for you.',
      CalendarTimelineView: 'A part `Calendar` composes for you.',
      CalendarEvent: 'Every event is one; `renderEvent` replaces its content.',
    },
    notControlled: {
      defaultDate: 'The first period shown, as `date`.',
      empty: 'Content of your own for an agenda with nothing in it.',
      resources: 'A list of your own; the "Rooms: a schedule and a timeline" example shows it.',
      date: 'The period shown, which the toolbar changes in the preview.',
      views: 'A list of views; the "Rooms: a schedule and a timeline" example shows it.',
      timeZone: 'Fixed in the preview, so its events keep their times.',
      now: 'Fixed in the preview, so the sample week is the one shown.',
      calendar: 'A calendar system’s identifier, which most apps take from the locale.',
      visibleHours: 'A pair of hours, which the time views show.',
      businessHours: 'A list of your own; the "Rooms: a schedule and a timeline" example shows it.',
      blockedRanges: 'A list of your own; the "Rooms: a schedule and a timeline" example shows it.',
      icons: 'Replacement icons, one per control.',
    },
    render: ({ density, firstDayOfWeek, ...props }) =>
      createElement(
        'div',
        { className: 'w-full' },
        createElement(CalendarAny, {
          ...props,
          ...CALENDAR_ZONE,
          'aria-label': 'Bookings',
          events: CALENDAR_EVENTS,
          resources: CALENDAR_ROOMS,
          views: CALENDAR_VIEWS,
          firstDayOfWeek: firstDayOfWeek ?? undefined,
          density: asDensity(density),
        }),
      ),
    defaultProps: {
      view: 'month',
      firstDayOfWeek: undefined,
      slotDuration: 30,
      timelineUnit: 'hour',
      scheduleDays: 1,
      agendaDays: 30,
      maxEventsPerDay: 3,
      loading: false,
      density: 0,
    },
    surfacedProps: [
      'view',
      'firstDayOfWeek',
      'slotDuration',
      'timelineUnit',
      'scheduleDays',
      'agendaDays',
      'maxEventsPerDay',
      'loading',
      'density',
    ],
    enumOptions: DENSITY_OPTIONS,
    controlKinds: { density: 'number' },
    numberRanges: {
      slotDuration: { min: 5, max: 60, step: 5 },
      scheduleDays: { min: 1, max: 7, step: 1 },
      agendaDays: { min: 7, max: 60, step: 1 },
      maxEventsPerDay: { min: 1, max: 6, step: 1 },
    },
    codeSlots: {
      'aria-label': '"Bookings"',
      events: (values) =>
        `[{ id: 'standup', title: 'Standup', start: '2026-11-11T09:00:00Z', end: '2026-11-11T09:30:00Z'${isResourceView(values) ? ", resourceIds: ['room-a']" : ''} }]`,
      views: (values) =>
        isResourceView(values) ? "['resource-schedule', 'resource-timeline']" : null,
      resources: (values) =>
        isResourceView(values) ? "[{ id: 'room-a', title: 'Room A' }]" : null,
    },
  },
};
