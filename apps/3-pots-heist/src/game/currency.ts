import { setCurrencyMeta } from 'utils-shared/amount';

import { EGP_SIGN } from './constants';

/**
 * This game's own currency entries, over the shared table (utils-shared/amount.ts). Imported for its effect
 * by routes/+layout.svelte, so it runs before anything is drawn.
 * The Arabic sign is kept in the order it is DRAWN (laid left to right it reads ج.م): the bar and the shop lay
 * it down as it is, and every amount this game draws itself goes through drawnOrder() (i18n/format.ts).
 */
if (EGP_SIGN === 'arabic') setCurrencyMeta('EGP', { symbol: 'م.ج', decimals: 2, symbolAfter: true });
