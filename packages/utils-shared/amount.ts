import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { stateBet } from 'state-shared';

// Engine currency formatting, copied from the live docs' "Supported currencies"
// table (https://stake-engine.com/docs/rgs, read 2026-12-08: 85 codes). Keep it
// in step with that page: reviewers test the game in several currencies. A code
// that is not here is shown after the amount ("10.00 XYZ"), as the docs ask.
// EGP is the letters "EGP" (it was the Arabic م.ج before 2026-12-08).
interface CurrencyInfo {
	symbol: string;
	decimals: number;
	symbolAfter?: boolean;
}

const CurrencyMeta: Record<string, CurrencyInfo> = {
	USD: { symbol: '$', decimals: 2 },
	CAD: { symbol: 'CA$', decimals: 2 },
	JPY: { symbol: '¥', decimals: 0 },
	EUR: { symbol: '€', decimals: 2 },
	RUB: { symbol: '₽', decimals: 2 },
	CNY: { symbol: 'CN¥', decimals: 2 },
	PHP: { symbol: '₱', decimals: 2 },
	INR: { symbol: '₹', decimals: 2 },
	IDR: { symbol: 'Rp', decimals: 0 },
	KRW: { symbol: '₩', decimals: 0 },
	BRL: { symbol: 'R$', decimals: 2 },
	MXN: { symbol: 'MX$', decimals: 2 },
	DKK: { symbol: 'kr', decimals: 2, symbolAfter: true },
	PLN: { symbol: 'zł', decimals: 2, symbolAfter: true },
	VND: { symbol: '₫', decimals: 0, symbolAfter: true },
	TRY: { symbol: '₺', decimals: 2 },
	CLP: { symbol: 'CLP', decimals: 0, symbolAfter: true },
	ARS: { symbol: 'ARS', decimals: 2, symbolAfter: true },
	PEN: { symbol: 'S/', decimals: 2 },
	NGN: { symbol: '₦', decimals: 2 },
	SAR: { symbol: 'SAR', decimals: 2, symbolAfter: true },
	ILS: { symbol: '₪', decimals: 2 },
	AED: { symbol: 'AED', decimals: 2, symbolAfter: true },
	TWD: { symbol: 'NT$', decimals: 2 },
	NOK: { symbol: 'kr', decimals: 2, symbolAfter: true },
	KWD: { symbol: 'KD', decimals: 3 },
	JOD: { symbol: 'JD', decimals: 3 },
	CRC: { symbol: '₡', decimals: 2 },
	TND: { symbol: 'TND', decimals: 3, symbolAfter: true },
	SGD: { symbol: 'SG$', decimals: 2 },
	MYR: { symbol: 'RM', decimals: 2 },
	OMR: { symbol: 'OMR', decimals: 3, symbolAfter: true },
	QAR: { symbol: 'QAR', decimals: 2, symbolAfter: true },
	BHD: { symbol: 'BD', decimals: 3 },
	PKR: { symbol: '₨', decimals: 2 },
	EGP: { symbol: 'EGP', decimals: 2, symbolAfter: true },
	NZD: { symbol: 'NZ$', decimals: 2 },
	BOB: { symbol: 'Bs', decimals: 2 },
	GHS: { symbol: 'GH₵', decimals: 2 },
	KES: { symbol: 'KSh', decimals: 2 },
	MAD: { symbol: 'MAD', decimals: 2, symbolAfter: true },
	BAM: { symbol: 'KM', decimals: 2 },
	ISK: { symbol: 'kr', decimals: 0, symbolAfter: true },
	TZS: { symbol: 'TSh', decimals: 2 },
	UGX: { symbol: 'USh', decimals: 0 },
	XOF: { symbol: 'CFA', decimals: 0, symbolAfter: true },
	AUD: { symbol: 'A$', decimals: 2 },
	BWP: { symbol: 'P', decimals: 2 },
	GEL: { symbol: '₾', decimals: 2 },
	HNL: { symbol: 'L', decimals: 2 },
	JMD: { symbol: 'J$', decimals: 2 },
	KGS: { symbol: 'KGS', decimals: 2, symbolAfter: true },
	MZN: { symbol: 'MZN', decimals: 2, symbolAfter: true },
	PGK: { symbol: 'K', decimals: 2 },
	TMT: { symbol: 'TMT', decimals: 2, symbolAfter: true },
	TTD: { symbol: 'TT$', decimals: 2 },
	UAH: { symbol: '₴', decimals: 2 },
	XCD: { symbol: 'EC$', decimals: 2 },
	APE: { symbol: 'APE', decimals: 4, symbolAfter: true },
	BCH: { symbol: 'BCH', decimals: 6, symbolAfter: true },
	BNB: { symbol: 'BNB', decimals: 6, symbolAfter: true },
	BTC: { symbol: 'BTC', decimals: 6, symbolAfter: true },
	BUSD: { symbol: 'BUSD', decimals: 2, symbolAfter: true },
	CRO: { symbol: 'CRO', decimals: 4, symbolAfter: true },
	DAI: { symbol: 'DAI', decimals: 2, symbolAfter: true },
	DOGE: { symbol: 'DOGE', decimals: 4, symbolAfter: true },
	EOS: { symbol: 'EOS', decimals: 4, symbolAfter: true },
	ETH: { symbol: 'ETH', decimals: 6, symbolAfter: true },
	LINK: { symbol: 'LINK', decimals: 4, symbolAfter: true },
	LTC: { symbol: 'LTC', decimals: 6, symbolAfter: true },
	POL: { symbol: 'POL', decimals: 4, symbolAfter: true },
	SAND: { symbol: 'SAND', decimals: 4, symbolAfter: true },
	SHIB: { symbol: 'SHIB', decimals: 0, symbolAfter: true },
	SOL: { symbol: 'SOL', decimals: 6, symbolAfter: true },
	TRUMP: { symbol: 'TRUMP', decimals: 4, symbolAfter: true },
	TRX: { symbol: 'TRX', decimals: 4, symbolAfter: true },
	UNI: { symbol: 'UNI', decimals: 4, symbolAfter: true },
	USDC: { symbol: 'USDC', decimals: 2, symbolAfter: true },
	USDT: { symbol: 'USDT', decimals: 2, symbolAfter: true },
	XRP: { symbol: 'XRP', decimals: 4, symbolAfter: true },
	XGC: { symbol: 'GC', decimals: 2, symbolAfter: true },
	XSC: { symbol: 'SC', decimals: 2, symbolAfter: true },
	XEC: { symbol: 'SC', decimals: 2, symbolAfter: true },
	XRC: { symbol: 'SC', decimals: 2, symbolAfter: true },
	WRW: { symbol: 'SC', decimals: 2, symbolAfter: true },
};

/**
 * A game's own entry for one currency code, in place of the table's. Opt-in: no game that does not call it
 * changes. Amounts are plain strings, not reactive to this, so call it at module scope before anything is
 * drawn (3 Pot Heist: src/game/currency.ts, imported by its +layout.svelte).
 */
export const setCurrencyMeta = (code: string, info: CurrencyInfo) => {
	CurrencyMeta[code] = info;
};

// bookEventAmount: is the amount or win numbers in the events of books, e.g. the amount in setTotalWin bookEvent
// {
// 	"index": 3,
// 	"type": "setTotalWin",
// 	"amount": 100
// },
// if betting on $1,   100 bookEventAmount equals to $1.    betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $1,    50 bookEventAmount equals to $0.5.  betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5
// if betting on $0.5, 100 bookEventAmount equals to $0.5.  betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $0.5,  50 bookEventAmount equals to $0.25. betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5

export const bookEventAmountToBetAmountMultiplier = (bookEventAmount: number) =>
	bookEventAmount / BOOK_AMOUNT_MULTIPLIER;

export const bookEventAmountToNormalisedAmount = (bookEventAmount: number) => {
	const betAmountMultiplier = bookEventAmountToBetAmountMultiplier(bookEventAmount);
	return stateBet.wageredBetAmount * betAmountMultiplier;
};

export const numberToFloat = (value: number) => Number.parseFloat(`${value}`);

const getCurrencyMeta = (): CurrencyInfo =>
	CurrencyMeta[stateBet.currency] ?? {
		symbol: stateBet.currency,
		decimals: 2,
		symbolAfter: true,
	};

export const getCurrencyDecimals = () => getCurrencyMeta().decimals;

const withCurrencySymbol = (formatted: string) => {
	const meta = getCurrencyMeta();

	return meta.symbolAfter ? `${formatted} ${meta.symbol}` : `${meta.symbol}${formatted}`;
};

export const numberToCurrencyString = (value: number) =>
	withCurrencySymbol(numberToFloat(value).toFixed(getCurrencyDecimals()));

/**
 * RGS precision: every amount is an integer with six decimal places, so nothing
 * we derive from a book event is meaningful past 1e-6. Rounding there first is
 * what stops float noise (0.01 * 20.6 = 0.20600000000000002) from reading as a
 * value that needs more decimals than it actually has.
 */
const RGS_DECIMALS = 6;

/**
 * The ceiling on win precision. Stake's small-denomination rule asks for three
 * points when a game's minimum win is >= 0.1x and four when it is below that;
 * four covers both.
 */
const MAX_WIN_DECIMALS = 4;

/**
 * How many decimals a win needs at the CURRENT bet, from Stake's own yardstick:
 * a game's smallest win is a 0.1x, so a $0.01 bet pays down to $0.001 and needs
 * three points where a $0.10 bet pays whole cents and needs two.
 *
 * Deliberately derived from the bet and not from the value being formatted. The
 * count-up tween runs through arbitrary reals on its way to the total, so
 * per-value precision would have the box flickering between two, three and four
 * decimals mid-animation. The bet does not move during a round, so this does
 * not either — and it is what the platform recommends: extra precision shown
 * when the base bet is under $0.10, not when a particular number happens to
 * want it. The cost is a trailing zero on the round ones ($0.50 reads "$0.500"
 * at a $0.01 bet), which is exact and stable.
 */
const getWinDecimals = () => {
	const smallestWin = Number((numberToFloat(stateBet.betAmount) / 10).toFixed(RGS_DECIMALS));
	let decimals = getCurrencyDecimals();

	while (decimals < MAX_WIN_DECIMALS && Number(smallestWin.toFixed(decimals)) !== smallestWin) {
		decimals += 1;
	}

	return decimals;
};

/**
 * Wins must show EXACT amounts, which two decimals cannot do once the platform
 * hands out sub-$0.10 bet levels: payouts are multiples of 0.1x, so a $0.01 bet
 * pays in thousandths — a 0.2x line win is $0.002 and a 20.6x win is $0.206,
 * not $0.21. Two decimals rendered the small ones as $0.00, which Stake raised
 * against the shipped build.
 *
 * Balance and bet displays stay on `numberToCurrencyString` on purpose: the
 * rule covers wins only, and a bankroll never needs more than two points.
 */
export const numberToWinCurrencyString = (value: number) =>
	withCurrencySymbol(Number(numberToFloat(value).toFixed(RGS_DECIMALS)).toFixed(getWinDecimals()));

export const bookEventAmountToCurrencyString = (bookEventAmount: number) => {
	const normalisedAmount = bookEventAmountToNormalisedAmount(bookEventAmount);
	return numberToCurrencyString(normalisedAmount);
};

export const bookEventAmountToWinCurrencyString = (bookEventAmount: number) => {
	const normalisedAmount = bookEventAmountToNormalisedAmount(bookEventAmount);
	return numberToWinCurrencyString(normalisedAmount);
};
