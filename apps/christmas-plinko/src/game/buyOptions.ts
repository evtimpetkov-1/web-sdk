/**
 * The generic UI's bonus shop: switches (ante-like modes, type 'activate') and buys
 * (type 'buy'). EMPTY until the math defines modes (risk levels, ball counts, bonus
 * buys); with no mode but the base game the bar hides its bonus button.
 */
export type ShopOffer = {
	/** RGS bet mode, uppercase (betModeMeta key) */
	key: string;
	title: () => string;
	description: () => string;
	/** x base bet */
	costMultiplier: number;
	maxWin: number;
	image: string;
};

export const ANTE_OPTIONS: ShopOffer[] = [];
export const BUY_OPTIONS: ShopOffer[] = [];
