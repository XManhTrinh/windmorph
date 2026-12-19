'use client';

import { createContext, use } from 'react';
import type { DateOrder } from '../date-picker/date-format';

// The typed dates' order a `LocaleProvider` sets for the components below it; `undefined` for
// the locale's own. Its own module, so the date fields carry only this context.
export const DateOrderContext = createContext<DateOrder | undefined>(undefined);

export const useDateOrder = (): DateOrder | undefined => use(DateOrderContext);
