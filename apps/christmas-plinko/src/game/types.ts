import type config from './config';

export type BetMode = keyof typeof config.betModes;
export type GameType = 'basegame' | 'freegame';
