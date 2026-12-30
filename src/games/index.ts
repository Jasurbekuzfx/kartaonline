import type { Engine, TableGameId } from './types';
import { durakEngine } from './durak';
import { buraEngine } from './bura';
import { kozelEngine } from './kozel';
import { g108Engine } from './g108';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ENGINES: Record<TableGameId, Engine<any>> = {
  durak: durakEngine,
  bura: buraEngine,
  kozel: kozelEngine,
  g108: g108Engine,
};
