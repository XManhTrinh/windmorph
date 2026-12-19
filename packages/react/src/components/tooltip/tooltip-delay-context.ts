'use client';

import { createContext, use } from 'react';

// The delays a `TooltipProvider` sets, read by every tooltip trigger. Its own module, apart
// from the provider, so the triggers (under every icon button) carry only this context.
// (Line comments: a doc block would ship with each trigger.)

export interface TooltipDelays {
  openDelay?: number | undefined;
  closeDelay?: number | undefined;
}

export const TooltipDelayContext = createContext<TooltipDelays>({});

export const useTooltipDelays = (): TooltipDelays => use(TooltipDelayContext);
