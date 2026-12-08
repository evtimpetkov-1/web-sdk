import config from './config';

/** the math's mode names (config.betModes keys); the RGS sends them back uppercase */
export type RgsMode = keyof typeof config.betModes;
