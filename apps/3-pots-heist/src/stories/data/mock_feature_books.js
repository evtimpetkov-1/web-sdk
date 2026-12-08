// @ts-nocheck (plain JavaScript on purpose, see below)
// MADE UP BY THE FRONT END (2026-11-30), NOT MATH. There is no math for 3 Pot Heist yet:
// these rounds only let the features be built and seen (tools/stake-review/play.mjs
// --booksfile <this file> --books 10). Everything the SDK's standard ways book does not
// have is INVENTED here and will be renamed to whatever the math sends:
// 2026-12-01: the rounds now use the MEASURED shapes of the real responses (rgs_books.js 101-106):
// potTrigger, freeSpinTrigger with pot numbers and flags, the roaming Collector as the board symbol R,
// multiplierBar after each free reveal. What is still made up here: the boards, the values and the
// pays (config.ts's), and rounds with more than one pot open (no real one has been seen).
// Rows index the PADDED reel (row 1 = the top visible row), as in every book.
// The boards are built by the code below (quiet filler + the symbols each round puts on
// it), the ways wins are counted off them with config.ts's placeholder pays.
// Plain JavaScript on purpose: the review tools evaluate what follows the default-export
// keyword as one expression (tools/stake-review/lib/support.mjs loadFixture).
export default (() => {
	const mulberry = (seed) => () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const LOWS = ['A', 'K', 'Q', 'J', 'T'];
	const HIGHS = ['H1', 'H2', 'H3', 'H4', 'H5'];
	// x base bet per way for 3 / 4 / 5 / 6 of a kind (config.ts: the spec's table)
	const PAYS = {
		H1: [0.5, 1, 1.5, 2.5], H2: [0.3, 0.5, 0.8, 2], H3: [0.3, 0.5, 0.8, 2], H4: [0.2, 0.4, 0.7, 1.5], H5: [0.2, 0.4, 0.7, 1.5],
		A: [0.1, 0.2, 0.5, 1], K: [0.1, 0.2, 0.5, 1], Q: [0.1, 0.2, 0.5, 1], J: [0.1, 0.2, 0.5, 1], T: [0.1, 0.2, 0.5, 1],
	};
	// a Coin's value is given here in x bet; the book carries it as `prize` in book units (measured)
	const sym = (name, multiplier) => (multiplier === undefined ? (name === 'X' ? { name, collect: true } : { name }) : { name, prize: multiplier * 100 });
	const key = (reel, row) => `${reel}-${row}`;

	// A quiet board: reel 1 never repeats a symbol of reel 0, so nothing pays unless a
	// round puts it there. `put`: { 'reel-row': symbol }.
	const board = (random, rows, put = {}) =>
		Array.from({ length: 6 }, (_, reel) => {
			const pool = reel === 0 ? LOWS : reel === 1 ? HIGHS : [...LOWS, ...HIGHS];
			let last = '';
			return Array.from({ length: rows + 2 }, (_, row) => {
				if (put[key(reel, row)]) return put[key(reel, row)];
				let name = pool[Math.floor(random() * pool.length)];
				if (name === last) name = pool[(pool.indexOf(name) + 1) % pool.length];
				last = name;
				return sym(name);
			});
		});

	// ways wins, left to right, 3+ reels; `wildAt` = the roaming Collect's cell (it is Wild)
	const ways = (cells, rows, wildAt, mult) => {
		const wins = [];
		for (const name of Object.keys(PAYS)) {
			const perReel = cells.map((reel, reelIndex) =>
				reel
					.map((cell, row) => ({ cell, row }))
					.filter(({ cell, row }) => row >= 1 && row <= rows && (cell.name === name || cell.name === 'W' || (wildAt && wildAt.reel === reelIndex && wildAt.row === row)))
					.map(({ row }) => ({ reel: reelIndex, row })),
			);
			let kind = 0;
			while (kind < 6 && perReel[kind].length) kind += 1;
			if (kind < 3) continue;
			const count = perReel.slice(0, kind).reduce((total, positions) => total * positions.length, 1);
			const winWithoutMult = Math.round(PAYS[name][kind - 3] * count * 100);
			wins.push({ symbol: name, kind, win: winWithoutMult * mult, positions: perReel.slice(0, kind).flat(), meta: { ways: count, globalMult: mult, winWithoutMult, symbolMult: 0 } });
		}
		return wins;
	};

	const cellsOf = (cells, rows, name) =>
		cells.flatMap((reel, reelIndex) => reel.map((cell, row) => ({ reel: reelIndex, row, cell })).filter(({ cell, row }) => row >= 1 && row <= rows && cell.name === name));

	// one spin's events after its reveal: pots, coin collect, ways wins. Returns what it paid.
	const settle = ({ events, cells, rows, collector, mult = 1, opens }) => {
		let paid = 0;
		const pots = ['P1', 'P2', 'P3'].flatMap((pot) => cellsOf(cells, rows, pot).map(({ reel, row }) => ({ reel, row, pot })));
		const coins = cellsOf(cells, rows, 'C').map(({ reel, row, cell }) => ({ reel, row, prize: cell.prize }));
		const collectors = [...cellsOf(cells, rows, 'X').map(({ reel, row }) => ({ reel, row, roaming: false })), ...(collector ? [{ ...collector, roaming: true }] : [])];
		// measured: with the roaming Collector the event comes on every spin, also with no Coin in view
		if (collectors.length && (coins.length || collector)) {
			const coinSum = coins.reduce((total, coin) => total + coin.prize, 0);
			const amount = Math.round(coinSum * collectors.length * mult);
			// the real event's shape (measured in the base game; `roaming` and a multiplier above 1 are this file's guess)
			events.push({ type: 'collectCoins', collectors: collectors.map((c) => ({ ...c, amount: coinSum * mult })), coins, coinSum, multiplier: mult, totalWin: amount });
			paid += amount;
		}
		const wins = ways(cells, rows, collector, mult);
		if (wins.length) {
			const totalWin = wins.reduce((total, win) => total + win.win, 0);
			events.push({ type: 'winInfo', totalWin, wins });
			paid += totalWin;
		}
		// measured: potTrigger follows the spin's wins and totals (here: its wins), with the pots in view
		if (pots.length) {
			const potTypes = [...new Set(pots.map(({ pot }) => Number(pot[1])))].sort();
			const entries = pots.map(({ reel, row, pot }) => ({ reel, row, potType: Number(pot[1]) }));
			const open = opens ?? [];
			events.push({ type: 'potTrigger', pots: entries, potTypes, triggered: open.length > 0, features: open, openPots: entries.filter((entry) => open.includes(entry.potType)) });
		}
		return { paid, pots };
	};

	const level = (amount) => (amount <= 0 ? 1 : amount < 100 ? 2 : amount < 500 ? 3 : amount < 1000 ? 4 : amount < 2000 ? 5 : amount < 5000 ? 6 : amount < 10000 ? 8 : 9);
	const index = (events) => events.map((event, at) => ({ index: at, ...event }));
	const book = (id, events) => {
		const total = [...events].reverse().find((event) => event.type === 'finalWin').amount;
		return { id, payoutMultiplier: total / 100, events: index(events) };
	};
	const reveal = (cells, gameType, extra = {}) => ({ type: 'reveal', board: cells, paddingPositions: [3, 11, 20, 7, 31, 14], gameType, anticipation: [0, 0, 0, 0, 0, 0], ...extra });

	// ---- a base-game round ----
	const baseRound = (id, seed, put) => {
		const events = [];
		const cells = board(mulberry(seed), 4, put);
		events.push(reveal(cells, 'basegame'));
		const { paid } = settle({ events, cells, rows: 4 });
		if (paid) events.push({ type: 'setWin', amount: paid, winLevel: level(paid) });
		events.push({ type: 'setTotalWin', amount: paid }, { type: 'finalWin', amount: paid });
		return book(id, events);
	};

	// ---- a round that opens free spins ----
	// `spins`: per free spin { put, collector, multiplier }
	const freeSpinsRound = (id, seed, { put, features, spins }) => {
		const random = mulberry(seed);
		const events = [];
		const cells = board(random, 4, put);
		events.push(reveal(cells, 'basegame'));
		// the measured trigger (rgs_books.js 104-106): pot numbers, one flag per feature, no positions
		const NUMBER = { expand: 1, collector: 2, multiplier: 3 };
		const opens = features.map((feature) => NUMBER[feature]).sort();
		const { paid: basePaid } = settle({ events, cells, rows: 4, opens });
		let total = basePaid;
		events.splice(events.length - 1, 0, { type: 'setTotalWin', amount: total });
		const rows = features.includes('expand') ? 6 : 4;
		events.push({
			type: 'freeSpinTrigger', totalFs: spins.length, features: opens, combo: opens.map((n) => `P${n}`).join('+'), rows,
			expand: features.includes('expand'), roamingCollector: features.includes('collector'), multiplierBar: features.includes('multiplier'), bought: false,
		});
		spins.forEach((spin, played) => {
			events.push({ type: 'updateFreeSpin', amount: played, total: spins.length });
			const collector = features.includes('collector') ? spin.collector : undefined;
			const mult = features.includes('multiplier') ? spin.multiplier : 1;
			// measured: the roaming Collector is a symbol of the board; the bar's stop is its own event after the reveal
			const spinCells = board(random, rows, { ...spin.put, ...(collector ? { [key(collector.reel, collector.row)]: { name: 'R', wild: true, collect: true, roaming: true } } : {}) });
			events.push(reveal(spinCells, 'freegame'));
			if (features.includes('multiplier')) {
				const BAR = [1, 2, 3, 5, 10, 25, 100];
				const around = Array.from({ length: 7 }, (_, at) => (at === 3 ? mult : BAR[Math.floor(random() * random() * BAR.length)]));
				events.push({ type: 'multiplierBar', reel: around, centreIndex: 3, multiplier: mult, anticipation: around[2] >= 25, stopIndex: 0 });
			}
			total += settle({ events, cells: spinCells, rows, collector, mult }).paid;
			events.push({ type: 'setTotalWin', amount: total });
		});
		events.push({ type: 'freeSpinEnd', amount: total, winLevel: level(total) }, { type: 'finalWin', amount: total });
		return book(id, events);
	};

	const C = (value) => sym('C', value);
	// a run of one symbol over the first `reels` reels, on the given rows
	const run = (name, rows) => Object.fromEntries(rows.map((row, reel) => [key(reel, row), sym(name)]));

	return [
		// 10: Coins + a Collect (pays the coins' sum) and a cash pot symbol for its bag
		baseRound(10, 101, { [key(1, 2)]: C(2), [key(3, 1)]: C(5), [key(4, 3)]: C(1), [key(2, 2)]: sym('X'), [key(5, 4)]: sym('P1') }),
		// 11: all three pots open: 10 free spins on the 6x6 board with the roaming Collect and the multiplier reel
		freeSpinsRound(11, 211, {
			put: { [key(0, 2)]: sym('P1'), [key(2, 3)]: sym('P2'), [key(4, 1)]: sym('P3') },
			features: ['expand', 'collector', 'multiplier'],
			spins: [
				{ collector: { reel: 2, row: 3 }, multiplier: 2, put: { [key(0, 2)]: C(1), [key(4, 5)]: C(3) } },
				{ collector: { reel: 4, row: 5 }, multiplier: 1, put: { ...run('H2', [2, 4, 1]) } },
				{ collector: { reel: 1, row: 2 }, multiplier: 3, put: { ...run('A', [1, 0, 3, 4]), [key(0, 2)]: sym('A') } },
				{ collector: { reel: 3, row: 6 }, multiplier: 2, put: {} },
				{ collector: { reel: 2, row: 1 }, multiplier: 5, put: { [key(5, 2)]: C(4), [key(0, 6)]: C(2), ...run('H1', [3, 3]) } },
				{ collector: { reel: 0, row: 4 }, multiplier: 1, put: {} },
				{ collector: { reel: 5, row: 2 }, multiplier: 2, put: { ...run('H4', [5, 2, 6]), [key(3, 3)]: sym('W') } },
				{ collector: { reel: 1, row: 5 }, multiplier: 10, put: { ...run('Q', [2, 0, 4]) } },
				{ collector: { reel: 3, row: 3 }, multiplier: 3, put: { [key(1, 1)]: C(10) } },
				{ collector: { reel: 2, row: 4 }, multiplier: 5, put: { ...run('H3', [1, 6, 0, 2]), [key(0, 3)]: sym('H3') } },
			],
		}),
		// 12: the cash pot alone: 3 free spins on the 6x6 board
		freeSpinsRound(12, 312, {
			put: { [key(1, 3)]: sym('P1') },
			features: ['expand'],
			spins: [{ put: run('H2', [1, 5, 3]) }, { put: {} }, { put: { ...run('K', [6, 2, 4, 1]), [key(1, 4)]: sym('K') } }],
		}),
		// 13: the gem pot alone: 3 free spins with the roaming Collect (it is Wild)
		freeSpinsRound(13, 413, {
			put: { [key(3, 2)]: sym('P2') },
			features: ['collector'],
			spins: [
				{ collector: { reel: 1, row: 2 }, put: { [key(0, 1)]: C(2), [key(4, 4)]: C(5), [key(2, 3)]: C(1) } },
				{ collector: { reel: 2, row: 4 }, put: run('H1', [4, 3]) },
				{ collector: { reel: 4, row: 1 }, put: { [key(3, 3)]: C(8) } },
			],
		}),
		// 14: the gold pot alone: 3 free spins with the multiplier reel
		freeSpinsRound(14, 514, {
			put: { [key(5, 1)]: sym('P3') },
			features: ['multiplier'],
			spins: [{ multiplier: 2, put: run('H2', [1, 2, 3]) }, { multiplier: 1, put: {} }, { multiplier: 5, put: run('A', [2, 2, 1, 4]) }],
		}),
		// 15: a base-game win big enough for all three titles (BIG, MEGA, EPIC WIN)
		(() => {
			const events = [];
			const cells = board(mulberry(615), 4, { ...run('H1', [1, 2, 1, 3, 2, 4]), [key(0, 3)]: sym('H1'), [key(1, 4)]: sym('W'), [key(2, 3)]: sym('H1') });
			events.push(reveal(cells, 'basegame'));
			const { paid } = settle({ events, cells, rows: 4 });
			const amount = paid * 4;
			events[events.length - 1].totalWin = amount;
			events.push({ type: 'setWin', amount, winLevel: 9 }, { type: 'setTotalWin', amount }, { type: 'finalWin', amount });
			return book(15, events);
		})(),
		// 16: all three pots, two free spins. Spin 1: a LANDED Collect and the roaming one take the same two Coins under
		// a x3 bar (each Collect shows, multiplies and pays its own amount); spin 2: the two Collects with no multiplier
		freeSpinsRound(16, 716, {
			put: { [key(0, 2)]: sym('P1'), [key(2, 3)]: sym('P2'), [key(4, 1)]: sym('P3') },
			features: ['expand', 'collector', 'multiplier'],
			spins: [
				{ collector: { reel: 3, row: 5 }, multiplier: 3, put: { [key(3, 1)]: sym('X'), [key(1, 2)]: C(1), [key(4, 4)]: C(2) } },
				{ collector: { reel: 1, row: 3 }, multiplier: 1, put: { [key(5, 2)]: sym('X'), [key(2, 5)]: C(5) } },
			],
		}),
		// 17: all three pots, two free spins. Spin 1: the roaming Collect (Wild) on reel 1 and a Wild on reels 2 and 3
		// make EVERY symbol win at once under a x2 bar: ten ways whose amounts must not lie on each other
		// (Evtim, 2026-12-03); spin 2: two ways under x5
		freeSpinsRound(17, 817, {
			put: { [key(0, 2)]: sym('P1'), [key(2, 3)]: sym('P2'), [key(4, 1)]: sym('P3') },
			features: ['expand', 'collector', 'multiplier'],
			spins: [
				{ collector: { reel: 0, row: 1 }, multiplier: 2, put: { [key(1, 3)]: sym('W'), [key(2, 4)]: sym('W') } },
				{ collector: { reel: 4, row: 6 }, multiplier: 5, put: { ...run('H2', [2, 2, 3]), ...run('A', [5, 1, 6, 4]) } },
			],
		}),
		// 18: two ways wins AND the three pot symbols in view: the pots wait (their rigs' `pending` loop) while the
		// ways are shown, then fly to their bags (Evtim, 2026-12-03)
		baseRound(18, 918, { ...run('H2', [2, 3, 2]), ...run('A', [4, 1, 3, 2]), [key(3, 4)]: sym('P1'), [key(4, 1)]: sym('P2'), [key(5, 3)]: sym('P3') }),
		// 19: a base-game win of 8x that is no big win: the banknote spray (Evtim, 2026-12-03)
		baseRound(19, 1019, { ...run('H1', [2, 3, 2, 1]), [key(0, 4)]: sym('H1'), [key(1, 1)]: sym('H1'), [key(2, 4)]: sym('W') }),
	];
})();
