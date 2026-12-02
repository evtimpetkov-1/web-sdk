// REAL rounds, verbatim from the server (round.state = the book's events). 101: the first base-game
// spin Evtim captured on 2026-12-01 (rgs_base_spin_2026-12-01.json): no win, one P2 pot symbol,
// potTrigger with triggered false. 102: a base-game spin with two Coins, a Collect (X) and a ways
// win of Q (rgs_base_collect_win_2026-12-01.json): collectCoins, then winInfo that repeats the collect.
// 103: a base-game spin with a Wild ({ name: 'W', wild: true }) in a 4-reel ways win of J (pasted by Evtim
// in the chat, 2026-12-01; typed in here from that paste). 104: the first real TRIGGER (rgs_bonus_trigger_2026-12-01.json):
// one P1 opens pot 1 (potTrigger features [1], openPots), freeSpinTrigger { features: [1], combo: 'P1', rows: 6,
// expand: true, roamingCollector: false, multiplierBar: false, bought: false }, 10 free spins on 6x6 boards
// (8 per reel with the padding), Collects in free spins, freeSpinEnd. It crashed the game: features are pot numbers.
// 105: pot 2 opens (rgs_pot2_roaming_collector_2026-12-01.json): the roaming Collector is a BOARD SYMBOL
// { name: 'R', wild: true, collect: true, roaming: true } in every free reveal; collectCoins follows EVERY free spin
// (collectors [{ roaming: true }], also with no coins and totalWin 0); winInfo repeats it as symbol R (meta.collect).
// 106: pot 3 opens (rgs_pot3_multiplier_bar_2026-12-01.json): `multiplierBar { reel: [7 values], centreIndex: 3,
// multiplier, anticipation, stopIndex }` follows every free reveal; collectCoins.multiplier and meta.globalMult carry it.
// Add every new real response here: these are the contract.
// A plain literal after the two keywords below (the review tools evaluate it as it stands):
//   node tools/stake-review/play.mjs 3-pots-heist --dev --booksfile <this file> --books 101 --spin-at 800 --spin-xy 919,622 --film   (Spin moved from 868 when the bar got its bonus button, 2026-12-01)
export default [
	{
		"id": 101,
		"payoutMultiplier": 0.0,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "P2",
							"pot": true
						},
						{
							"name": "H3"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					]
				],
				"paddingPositions": [
					2,
					74,
					8,
					41,
					50,
					79
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 2,
				"type": "potTrigger",
				"pots": [
					{
						"reel": 5,
						"row": 2,
						"potType": 2
					}
				],
				"potTypes": [
					2
				],
				"triggered": false,
				"features": [],
				"openPots": []
			},
			{
				"index": 3,
				"type": "finalWin",
				"amount": 0
			}
		]
	},
	{
		"id": 102,
		"payoutMultiplier": 7.4,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					13,
					38,
					3,
					53,
					11,
					4
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 5,
						"row": 2,
						"roaming": false,
						"amount": 200
					}
				],
				"coins": [
					{
						"reel": 2,
						"row": 3,
						"prize": 100
					},
					{
						"reel": 0,
						"row": 1,
						"prize": 100
					}
				],
				"coinSum": 200,
				"multiplier": 1,
				"totalWin": 200
			},
			{
				"index": 2,
				"type": "winInfo",
				"totalWin": 740,
				"wins": [
					{
						"symbol": "Q",
						"kind": 4,
						"win": 540,
						"positions": [
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 1
							},
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 1,
								"row": 3
							},
							{
								"reel": 2,
								"row": 1
							},
							{
								"reel": 2,
								"row": 2
							},
							{
								"reel": 2,
								"row": 4
							},
							{
								"reel": 3,
								"row": 1
							}
						],
						"meta": {
							"ways": 27,
							"globalMult": 1,
							"winWithoutMult": 540
						}
					},
					{
						"symbol": "X",
						"kind": 2,
						"win": 200,
						"positions": [
							{
								"reel": 2,
								"row": 3
							},
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 5,
								"row": 2
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 200,
							"collect": true
						}
					}
				]
			},
			{
				"index": 3,
				"type": "setWin",
				"amount": 740,
				"winLevel": 5
			},
			{
				"index": 4,
				"type": "setTotalWin",
				"amount": 740
			},
			{
				"index": 5,
				"type": "finalWin",
				"amount": 740
			}
		]
	},
	{
		"id": 103,
		"payoutMultiplier": 1.6,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					32,
					53,
					63,
					10,
					45,
					8
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "winInfo",
				"totalWin": 160,
				"wins": [
					{
						"symbol": "J",
						"kind": 4,
						"win": 160,
						"positions": [
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 1,
								"row": 3
							},
							{
								"reel": 2,
								"row": 4
							},
							{
								"reel": 3,
								"row": 1
							},
							{
								"reel": 3,
								"row": 2
							},
							{
								"reel": 3,
								"row": 3
							},
							{
								"reel": 3,
								"row": 4
							}
						],
						"meta": {
							"ways": 8,
							"globalMult": 1,
							"winWithoutMult": 160
						}
					}
				]
			},
			{
				"index": 2,
				"type": "setWin",
				"amount": 160,
				"winLevel": 3
			},
			{
				"index": 3,
				"type": "setTotalWin",
				"amount": 160
			},
			{
				"index": 4,
				"type": "finalWin",
				"amount": 160
			}
		]
	},
	{
		"id": 104,
		"payoutMultiplier": 30.2,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "P1",
							"pot": true
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					]
				],
				"paddingPositions": [
					7,
					33,
					49,
					69,
					61,
					59
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 2,
				"type": "potTrigger",
				"pots": [
					{
						"reel": 1,
						"row": 1,
						"potType": 1
					}
				],
				"potTypes": [
					1
				],
				"triggered": true,
				"features": [
					1
				],
				"openPots": [
					{
						"reel": 1,
						"row": 1,
						"potType": 1
					}
				]
			},
			{
				"index": 3,
				"type": "freeSpinTrigger",
				"totalFs": 10,
				"features": [
					1
				],
				"combo": "P1",
				"rows": 6,
				"expand": true,
				"roamingCollector": false,
				"multiplierBar": false,
				"bought": false
			},
			{
				"index": 4,
				"type": "updateFreeSpin",
				"amount": 0,
				"total": 10
			},
			{
				"index": 5,
				"type": "reveal",
				"board": [
					[
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					]
				],
				"paddingPositions": [
					80,
					68,
					63,
					4,
					75,
					48
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 6,
				"type": "winInfo",
				"totalWin": 20,
				"wins": [
					{
						"symbol": "A",
						"kind": 3,
						"win": 20,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 1,
								"row": 5
							},
							{
								"reel": 2,
								"row": 1
							}
						],
						"meta": {
							"ways": 2,
							"globalMult": 1,
							"winWithoutMult": 20
						}
					}
				]
			},
			{
				"index": 7,
				"type": "setWin",
				"amount": 20,
				"winLevel": 2
			},
			{
				"index": 8,
				"type": "setTotalWin",
				"amount": 20
			},
			{
				"index": 9,
				"type": "updateFreeSpin",
				"amount": 1,
				"total": 10
			},
			{
				"index": 10,
				"type": "reveal",
				"board": [
					[
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "C",
							"prize": 500
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H4"
						},
						{
							"name": "C",
							"prize": 200
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "C",
							"prize": 300
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "T"
						}
					]
				],
				"paddingPositions": [
					0,
					25,
					27,
					7,
					21,
					40
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 11,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 0,
						"row": 2,
						"roaming": false,
						"amount": 1500
					}
				],
				"coins": [
					{
						"reel": 1,
						"row": 2,
						"prize": 100
					},
					{
						"reel": 4,
						"row": 6,
						"prize": 200
					},
					{
						"reel": 2,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 0,
						"row": 3,
						"prize": 100
					},
					{
						"reel": 5,
						"row": 2,
						"prize": 300
					},
					{
						"reel": 3,
						"row": 3,
						"prize": 500
					},
					{
						"reel": 4,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 5,
						"row": 6,
						"prize": 100
					}
				],
				"coinSum": 1500,
				"multiplier": 1,
				"totalWin": 1500
			},
			{
				"index": 12,
				"type": "winInfo",
				"totalWin": 1540,
				"wins": [
					{
						"symbol": "H5",
						"kind": 3,
						"win": 40,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 1,
								"row": 3
							},
							{
								"reel": 1,
								"row": 5
							},
							{
								"reel": 2,
								"row": 3
							}
						],
						"meta": {
							"ways": 2,
							"globalMult": 1,
							"winWithoutMult": 40
						}
					},
					{
						"symbol": "X",
						"kind": 8,
						"win": 1500,
						"positions": [
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 4,
								"row": 6
							},
							{
								"reel": 2,
								"row": 4
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 5,
								"row": 2
							},
							{
								"reel": 3,
								"row": 3
							},
							{
								"reel": 4,
								"row": 4
							},
							{
								"reel": 5,
								"row": 6
							},
							{
								"reel": 0,
								"row": 2
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 1500,
							"collect": true
						}
					}
				]
			},
			{
				"index": 13,
				"type": "setWin",
				"amount": 1540,
				"winLevel": 6
			},
			{
				"index": 14,
				"type": "setTotalWin",
				"amount": 1560
			},
			{
				"index": 15,
				"type": "updateFreeSpin",
				"amount": 2,
				"total": 10
			},
			{
				"index": 16,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "J"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					78,
					51,
					58,
					17,
					27,
					74
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 17,
				"type": "winInfo",
				"totalWin": 30,
				"wins": [
					{
						"symbol": "A",
						"kind": 3,
						"win": 30,
						"positions": [
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 6
							},
							{
								"reel": 2,
								"row": 6
							}
						],
						"meta": {
							"ways": 3,
							"globalMult": 1,
							"winWithoutMult": 30
						}
					}
				]
			},
			{
				"index": 18,
				"type": "setWin",
				"amount": 30,
				"winLevel": 2
			},
			{
				"index": 19,
				"type": "setTotalWin",
				"amount": 1590
			},
			{
				"index": 20,
				"type": "updateFreeSpin",
				"amount": 3,
				"total": 10
			},
			{
				"index": 21,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "Q"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "K"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "A"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "H1"
						}
					]
				],
				"paddingPositions": [
					43,
					41,
					28,
					50,
					69,
					16
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 22,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 5,
						"row": 3,
						"roaming": false,
						"amount": 500
					}
				],
				"coins": [
					{
						"reel": 1,
						"row": 2,
						"prize": 100
					},
					{
						"reel": 2,
						"row": 2,
						"prize": 100
					},
					{
						"reel": 5,
						"row": 1,
						"prize": 100
					},
					{
						"reel": 3,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 0,
						"row": 2,
						"prize": 100
					}
				],
				"coinSum": 500,
				"multiplier": 1,
				"totalWin": 500
			},
			{
				"index": 23,
				"type": "winInfo",
				"totalWin": 560,
				"wins": [
					{
						"symbol": "H2",
						"kind": 3,
						"win": 60,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 1,
								"row": 6
							},
							{
								"reel": 2,
								"row": 6
							}
						],
						"meta": {
							"ways": 2,
							"globalMult": 1,
							"winWithoutMult": 60
						}
					},
					{
						"symbol": "X",
						"kind": 5,
						"win": 500,
						"positions": [
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 2,
								"row": 2
							},
							{
								"reel": 5,
								"row": 1
							},
							{
								"reel": 3,
								"row": 4
							},
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 5,
								"row": 3
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 500,
							"collect": true
						}
					}
				]
			},
			{
				"index": 24,
				"type": "setWin",
				"amount": 560,
				"winLevel": 5
			},
			{
				"index": 25,
				"type": "setTotalWin",
				"amount": 2150
			},
			{
				"index": 26,
				"type": "updateFreeSpin",
				"amount": 4,
				"total": 10
			},
			{
				"index": 27,
				"type": "reveal",
				"board": [
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "J"
						},
						{
							"name": "W",
							"wild": true
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "A"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						}
					]
				],
				"paddingPositions": [
					7,
					11,
					57,
					25,
					18,
					15
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 28,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 4,
						"row": 6,
						"roaming": false,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 3,
						"row": 5,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 29,
				"type": "winInfo",
				"totalWin": 260,
				"wins": [
					{
						"symbol": "H4",
						"kind": 3,
						"win": 160,
						"positions": [
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 3
							},
							{
								"reel": 2,
								"row": 2
							},
							{
								"reel": 2,
								"row": 3
							},
							{
								"reel": 2,
								"row": 4
							},
							{
								"reel": 2,
								"row": 5
							}
						],
						"meta": {
							"ways": 8,
							"globalMult": 1,
							"winWithoutMult": 160
						}
					},
					{
						"symbol": "X",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 3,
								"row": 5
							},
							{
								"reel": 4,
								"row": 6
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 30,
				"type": "setWin",
				"amount": 260,
				"winLevel": 4
			},
			{
				"index": 31,
				"type": "setTotalWin",
				"amount": 2410
			},
			{
				"index": 32,
				"type": "updateFreeSpin",
				"amount": 5,
				"total": 10
			},
			{
				"index": 33,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						}
					]
				],
				"paddingPositions": [
					1,
					33,
					42,
					72,
					38,
					54
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 34,
				"type": "setTotalWin",
				"amount": 2410
			},
			{
				"index": 35,
				"type": "updateFreeSpin",
				"amount": 6,
				"total": 10
			},
			{
				"index": 36,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					]
				],
				"paddingPositions": [
					51,
					53,
					18,
					31,
					26,
					20
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 37,
				"type": "setTotalWin",
				"amount": 2410
			},
			{
				"index": 38,
				"type": "updateFreeSpin",
				"amount": 7,
				"total": 10
			},
			{
				"index": 39,
				"type": "reveal",
				"board": [
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "W",
							"wild": true
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					8,
					38,
					8,
					74,
					13,
					56
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 40,
				"type": "setTotalWin",
				"amount": 2410
			},
			{
				"index": 41,
				"type": "updateFreeSpin",
				"amount": 8,
				"total": 10
			},
			{
				"index": 42,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H5"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						}
					]
				],
				"paddingPositions": [
					38,
					51,
					66,
					39,
					23,
					66
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 43,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 0,
						"row": 3,
						"roaming": false,
						"amount": 300
					}
				],
				"coins": [
					{
						"reel": 3,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 0,
						"row": 1,
						"prize": 100
					},
					{
						"reel": 3,
						"row": 1,
						"prize": 100
					}
				],
				"coinSum": 300,
				"multiplier": 1,
				"totalWin": 300
			},
			{
				"index": 44,
				"type": "winInfo",
				"totalWin": 610,
				"wins": [
					{
						"symbol": "Q",
						"kind": 6,
						"win": 300,
						"positions": [
							{
								"reel": 0,
								"row": 5
							},
							{
								"reel": 1,
								"row": 5
							},
							{
								"reel": 2,
								"row": 6
							},
							{
								"reel": 3,
								"row": 6
							},
							{
								"reel": 4,
								"row": 6
							},
							{
								"reel": 5,
								"row": 1
							},
							{
								"reel": 5,
								"row": 2
							},
							{
								"reel": 5,
								"row": 6
							}
						],
						"meta": {
							"ways": 3,
							"globalMult": 1,
							"winWithoutMult": 300
						}
					},
					{
						"symbol": "T",
						"kind": 3,
						"win": 10,
						"positions": [
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 1
							},
							{
								"reel": 2,
								"row": 5
							}
						],
						"meta": {
							"ways": 1,
							"globalMult": 1,
							"winWithoutMult": 10
						}
					},
					{
						"symbol": "X",
						"kind": 3,
						"win": 300,
						"positions": [
							{
								"reel": 3,
								"row": 4
							},
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 3,
								"row": 1
							},
							{
								"reel": 0,
								"row": 3
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 300,
							"collect": true
						}
					}
				]
			},
			{
				"index": 45,
				"type": "setWin",
				"amount": 610,
				"winLevel": 5
			},
			{
				"index": 46,
				"type": "setTotalWin",
				"amount": 3020
			},
			{
				"index": 47,
				"type": "updateFreeSpin",
				"amount": 9,
				"total": 10
			},
			{
				"index": 48,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					]
				],
				"paddingPositions": [
					1,
					72,
					23,
					75,
					73,
					25
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 49,
				"type": "setTotalWin",
				"amount": 3020
			},
			{
				"index": 50,
				"type": "freeSpinEnd",
				"amount": 3020,
				"winLevel": 5
			},
			{
				"index": 51,
				"type": "finalWin",
				"amount": 3020
			}
		]
	},
	{
		"id": 105,
		"payoutMultiplier": 32.7,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "P2",
							"pot": true
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "P2",
							"pot": true
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						}
					]
				],
				"paddingPositions": [
					37,
					4,
					14,
					56,
					40,
					56
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 2,
				"type": "potTrigger",
				"pots": [
					{
						"reel": 3,
						"row": 1,
						"potType": 2
					},
					{
						"reel": 5,
						"row": 2,
						"potType": 2
					}
				],
				"potTypes": [
					2
				],
				"triggered": true,
				"features": [
					2
				],
				"openPots": [
					{
						"reel": 3,
						"row": 1,
						"potType": 2
					},
					{
						"reel": 5,
						"row": 2,
						"potType": 2
					}
				]
			},
			{
				"index": 3,
				"type": "freeSpinTrigger",
				"totalFs": 10,
				"features": [
					2
				],
				"combo": "P2",
				"rows": 4,
				"expand": false,
				"roamingCollector": true,
				"multiplierBar": false,
				"bought": false
			},
			{
				"index": 4,
				"type": "updateFreeSpin",
				"amount": 0,
				"total": 10
			},
			{
				"index": 5,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					]
				],
				"paddingPositions": [
					14,
					51,
					25,
					26,
					25,
					28
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 6,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 1,
						"row": 3,
						"roaming": true,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 0,
						"row": 1,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 7,
				"type": "winInfo",
				"totalWin": 100,
				"wins": [
					{
						"symbol": "R",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 1,
								"row": 3
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 8,
				"type": "setWin",
				"amount": 100,
				"winLevel": 3
			},
			{
				"index": 9,
				"type": "setTotalWin",
				"amount": 100
			},
			{
				"index": 10,
				"type": "updateFreeSpin",
				"amount": 1,
				"total": 10
			},
			{
				"index": 11,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "J"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "W",
							"wild": true
						}
					]
				],
				"paddingPositions": [
					19,
					57,
					6,
					1,
					6,
					8
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 12,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 3,
						"row": 1,
						"roaming": true,
						"amount": 200
					}
				],
				"coins": [
					{
						"reel": 5,
						"row": 2,
						"prize": 100
					},
					{
						"reel": 4,
						"row": 3,
						"prize": 100
					}
				],
				"coinSum": 200,
				"multiplier": 1,
				"totalWin": 200
			},
			{
				"index": 13,
				"type": "winInfo",
				"totalWin": 200,
				"wins": [
					{
						"symbol": "R",
						"kind": 2,
						"win": 200,
						"positions": [
							{
								"reel": 5,
								"row": 2
							},
							{
								"reel": 4,
								"row": 3
							},
							{
								"reel": 3,
								"row": 1
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 200,
							"collect": true
						}
					}
				]
			},
			{
				"index": 14,
				"type": "setWin",
				"amount": 200,
				"winLevel": 4
			},
			{
				"index": 15,
				"type": "setTotalWin",
				"amount": 300
			},
			{
				"index": 16,
				"type": "updateFreeSpin",
				"amount": 2,
				"total": 10
			},
			{
				"index": 17,
				"type": "reveal",
				"board": [
					[
						{
							"name": "A"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "Q"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					]
				],
				"paddingPositions": [
					52,
					35,
					9,
					27,
					0,
					44
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 18,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 5,
						"row": 3,
						"roaming": true,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 0,
						"row": 1,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 19,
				"type": "winInfo",
				"totalWin": 580,
				"wins": [
					{
						"symbol": "H4",
						"kind": 4,
						"win": 480,
						"positions": [
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 1,
								"row": 3
							},
							{
								"reel": 1,
								"row": 4
							},
							{
								"reel": 2,
								"row": 1
							},
							{
								"reel": 2,
								"row": 2
							},
							{
								"reel": 3,
								"row": 1
							}
						],
						"meta": {
							"ways": 12,
							"globalMult": 1,
							"winWithoutMult": 480
						}
					},
					{
						"symbol": "R",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 5,
								"row": 3
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 20,
				"type": "setWin",
				"amount": 580,
				"winLevel": 5
			},
			{
				"index": 21,
				"type": "setTotalWin",
				"amount": 880
			},
			{
				"index": 22,
				"type": "updateFreeSpin",
				"amount": 3,
				"total": 10
			},
			{
				"index": 23,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "C",
							"prize": 1000
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					38,
					53,
					1,
					11,
					42,
					50
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 24,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 5,
						"row": 1,
						"roaming": true,
						"amount": 1200
					}
				],
				"coins": [
					{
						"reel": 4,
						"row": 3,
						"prize": 100
					},
					{
						"reel": 3,
						"row": 3,
						"prize": 100
					},
					{
						"reel": 2,
						"row": 3,
						"prize": 1000
					}
				],
				"coinSum": 1200,
				"multiplier": 1,
				"totalWin": 1200
			},
			{
				"index": 25,
				"type": "winInfo",
				"totalWin": 1200,
				"wins": [
					{
						"symbol": "R",
						"kind": 3,
						"win": 1200,
						"positions": [
							{
								"reel": 4,
								"row": 3
							},
							{
								"reel": 3,
								"row": 3
							},
							{
								"reel": 2,
								"row": 3
							},
							{
								"reel": 5,
								"row": 1
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 1200,
							"collect": true
						}
					}
				]
			},
			{
				"index": 26,
				"type": "setWin",
				"amount": 1200,
				"winLevel": 5
			},
			{
				"index": 27,
				"type": "setTotalWin",
				"amount": 2080
			},
			{
				"index": 28,
				"type": "updateFreeSpin",
				"amount": 4,
				"total": 10
			},
			{
				"index": 29,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "Q"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						}
					]
				],
				"paddingPositions": [
					25,
					0,
					2,
					6,
					3,
					17
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 30,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 2,
						"row": 2,
						"roaming": true,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 3,
						"row": 2,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 31,
				"type": "winInfo",
				"totalWin": 220,
				"wins": [
					{
						"symbol": "H2",
						"kind": 3,
						"win": 120,
						"positions": [
							{
								"reel": 0,
								"row": 1
							},
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 1,
								"row": 1
							},
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 2,
								"row": 2
							}
						],
						"meta": {
							"ways": 4,
							"globalMult": 1,
							"winWithoutMult": 120
						}
					},
					{
						"symbol": "R",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 3,
								"row": 2
							},
							{
								"reel": 2,
								"row": 2
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 32,
				"type": "setWin",
				"amount": 220,
				"winLevel": 4
			},
			{
				"index": 33,
				"type": "setTotalWin",
				"amount": 2300
			},
			{
				"index": 34,
				"type": "updateFreeSpin",
				"amount": 5,
				"total": 10
			},
			{
				"index": 35,
				"type": "reveal",
				"board": [
					[
						{
							"name": "K"
						},
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "J"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "W",
							"wild": true
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					18,
					48,
					50,
					8,
					5,
					40
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 36,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 1,
						"row": 2,
						"roaming": true,
						"amount": 0
					}
				],
				"coins": [],
				"coinSum": 0,
				"multiplier": 1,
				"totalWin": 0
			},
			{
				"index": 37,
				"type": "winInfo",
				"totalWin": 270,
				"wins": [
					{
						"symbol": "H3",
						"kind": 3,
						"win": 270,
						"positions": [
							{
								"reel": 0,
								"row": 2
							},
							{
								"reel": 0,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							},
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 2,
								"row": 1
							},
							{
								"reel": 2,
								"row": 2
							},
							{
								"reel": 2,
								"row": 3
							}
						],
						"meta": {
							"ways": 9,
							"globalMult": 1,
							"winWithoutMult": 270
						}
					}
				]
			},
			{
				"index": 38,
				"type": "setWin",
				"amount": 270,
				"winLevel": 4
			},
			{
				"index": 39,
				"type": "setTotalWin",
				"amount": 2570
			},
			{
				"index": 40,
				"type": "updateFreeSpin",
				"amount": 6,
				"total": 10
			},
			{
				"index": 41,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					26,
					53,
					48,
					45,
					44,
					47
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 42,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 3,
						"row": 4,
						"roaming": true,
						"amount": 300
					}
				],
				"coins": [
					{
						"reel": 3,
						"row": 3,
						"prize": 100
					},
					{
						"reel": 5,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 4,
						"row": 4,
						"prize": 100
					}
				],
				"coinSum": 300,
				"multiplier": 1,
				"totalWin": 300
			},
			{
				"index": 43,
				"type": "winInfo",
				"totalWin": 300,
				"wins": [
					{
						"symbol": "R",
						"kind": 3,
						"win": 300,
						"positions": [
							{
								"reel": 3,
								"row": 3
							},
							{
								"reel": 5,
								"row": 4
							},
							{
								"reel": 4,
								"row": 4
							},
							{
								"reel": 3,
								"row": 4
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 300,
							"collect": true
						}
					}
				]
			},
			{
				"index": 44,
				"type": "setWin",
				"amount": 300,
				"winLevel": 4
			},
			{
				"index": 45,
				"type": "setTotalWin",
				"amount": 2870
			},
			{
				"index": 46,
				"type": "updateFreeSpin",
				"amount": 7,
				"total": 10
			},
			{
				"index": 47,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "A"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "K"
						}
					]
				],
				"paddingPositions": [
					56,
					44,
					20,
					38,
					26,
					31
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 48,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 0,
						"row": 4,
						"roaming": true,
						"amount": 200
					}
				],
				"coins": [
					{
						"reel": 5,
						"row": 4,
						"prize": 100
					},
					{
						"reel": 5,
						"row": 3,
						"prize": 100
					}
				],
				"coinSum": 200,
				"multiplier": 1,
				"totalWin": 200
			},
			{
				"index": 49,
				"type": "winInfo",
				"totalWin": 200,
				"wins": [
					{
						"symbol": "R",
						"kind": 2,
						"win": 200,
						"positions": [
							{
								"reel": 5,
								"row": 4
							},
							{
								"reel": 5,
								"row": 3
							},
							{
								"reel": 0,
								"row": 4
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 200,
							"collect": true
						}
					}
				]
			},
			{
				"index": 50,
				"type": "setWin",
				"amount": 200,
				"winLevel": 4
			},
			{
				"index": 51,
				"type": "setTotalWin",
				"amount": 3070
			},
			{
				"index": 52,
				"type": "updateFreeSpin",
				"amount": 8,
				"total": 10
			},
			{
				"index": 53,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H1"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						},
						{
							"name": "T"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "W",
							"wild": true
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "K"
						}
					]
				],
				"paddingPositions": [
					12,
					35,
					5,
					14,
					37,
					30
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 54,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 4,
						"row": 4,
						"roaming": true,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 1,
						"row": 4,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 55,
				"type": "winInfo",
				"totalWin": 100,
				"wins": [
					{
						"symbol": "R",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 1,
								"row": 4
							},
							{
								"reel": 4,
								"row": 4
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 56,
				"type": "setWin",
				"amount": 100,
				"winLevel": 3
			},
			{
				"index": 57,
				"type": "setTotalWin",
				"amount": 3170
			},
			{
				"index": 58,
				"type": "updateFreeSpin",
				"amount": 9,
				"total": 10
			},
			{
				"index": 59,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "R",
							"wild": true,
							"collect": true,
							"roaming": true
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "T"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					24,
					12,
					8,
					48,
					20,
					22
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 60,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 2,
						"row": 1,
						"roaming": true,
						"amount": 100
					}
				],
				"coins": [
					{
						"reel": 1,
						"row": 2,
						"prize": 100
					}
				],
				"coinSum": 100,
				"multiplier": 1,
				"totalWin": 100
			},
			{
				"index": 61,
				"type": "winInfo",
				"totalWin": 100,
				"wins": [
					{
						"symbol": "R",
						"kind": 1,
						"win": 100,
						"positions": [
							{
								"reel": 1,
								"row": 2
							},
							{
								"reel": 2,
								"row": 1
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 100,
							"collect": true
						}
					}
				]
			},
			{
				"index": 62,
				"type": "setWin",
				"amount": 100,
				"winLevel": 3
			},
			{
				"index": 63,
				"type": "setTotalWin",
				"amount": 3270
			},
			{
				"index": 64,
				"type": "freeSpinEnd",
				"amount": 3270,
				"winLevel": 5
			},
			{
				"index": 65,
				"type": "finalWin",
				"amount": 3270
			}
		]
	},
	{
		"id": 106,
		"payoutMultiplier": 13.0,
		"events": [
			{
				"index": 0,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H2"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "P3",
							"pot": true
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					69,
					33,
					74,
					24,
					24,
					31
				],
				"gameType": "basegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 1,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 2,
				"type": "potTrigger",
				"pots": [
					{
						"reel": 2,
						"row": 1,
						"potType": 3
					}
				],
				"potTypes": [
					3
				],
				"triggered": true,
				"features": [
					3
				],
				"openPots": [
					{
						"reel": 2,
						"row": 1,
						"potType": 3
					}
				]
			},
			{
				"index": 3,
				"type": "freeSpinTrigger",
				"totalFs": 10,
				"features": [
					3
				],
				"combo": "P3",
				"rows": 4,
				"expand": false,
				"roamingCollector": false,
				"multiplierBar": true,
				"bought": false
			},
			{
				"index": 4,
				"type": "updateFreeSpin",
				"amount": 0,
				"total": 10
			},
			{
				"index": 5,
				"type": "reveal",
				"board": [
					[
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						},
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					64,
					16,
					8,
					48,
					17,
					49
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 6,
				"type": "multiplierBar",
				"reel": [
					5,
					1,
					2,
					1,
					2,
					3,
					1
				],
				"centreIndex": 3,
				"multiplier": 1,
				"anticipation": false,
				"stopIndex": 27
			},
			{
				"index": 7,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 8,
				"type": "updateFreeSpin",
				"amount": 1,
				"total": 10
			},
			{
				"index": 9,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H3"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					]
				],
				"paddingPositions": [
					47,
					6,
					5,
					41,
					10,
					14
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 10,
				"type": "multiplierBar",
				"reel": [
					1,
					5,
					1,
					2,
					1,
					2,
					3
				],
				"centreIndex": 3,
				"multiplier": 2,
				"anticipation": false,
				"stopIndex": 26
			},
			{
				"index": 11,
				"type": "setTotalWin",
				"amount": 0
			},
			{
				"index": 12,
				"type": "updateFreeSpin",
				"amount": 2,
				"total": 10
			},
			{
				"index": 13,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "T"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "C",
							"prize": 200
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "K"
						},
						{
							"name": "Q"
						}
					]
				],
				"paddingPositions": [
					44,
					46,
					46,
					14,
					16,
					21
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 14,
				"type": "multiplierBar",
				"reel": [
					2,
					3,
					1,
					5,
					3,
					5,
					25
				],
				"centreIndex": 3,
				"multiplier": 5,
				"anticipation": false,
				"stopIndex": 36
			},
			{
				"index": 15,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 1,
						"row": 4,
						"roaming": false,
						"amount": 1000
					}
				],
				"coins": [
					{
						"reel": 4,
						"row": 1,
						"prize": 200
					}
				],
				"coinSum": 200,
				"multiplier": 5,
				"totalWin": 1000
			},
			{
				"index": 16,
				"type": "winInfo",
				"totalWin": 1000,
				"wins": [
					{
						"symbol": "X",
						"kind": 1,
						"win": 1000,
						"positions": [
							{
								"reel": 4,
								"row": 1
							},
							{
								"reel": 1,
								"row": 4
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 5,
							"winWithoutMult": 200,
							"collect": true
						}
					}
				]
			},
			{
				"index": 17,
				"type": "setWin",
				"amount": 1000,
				"winLevel": 5
			},
			{
				"index": 18,
				"type": "setTotalWin",
				"amount": 1000
			},
			{
				"index": 19,
				"type": "updateFreeSpin",
				"amount": 3,
				"total": 10
			},
			{
				"index": 20,
				"type": "reveal",
				"board": [
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "X",
							"collect": true
						},
						{
							"name": "T"
						},
						{
							"name": "C",
							"prize": 200
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "C",
							"prize": 100
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					26,
					21,
					53,
					65,
					46,
					25
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 21,
				"type": "multiplierBar",
				"reel": [
					2,
					1,
					2,
					1,
					5,
					3,
					10
				],
				"centreIndex": 3,
				"multiplier": 1,
				"anticipation": false,
				"stopIndex": 8
			},
			{
				"index": 22,
				"type": "collectCoins",
				"collectors": [
					{
						"reel": 2,
						"row": 2,
						"roaming": false,
						"amount": 300
					}
				],
				"coins": [
					{
						"reel": 2,
						"row": 4,
						"prize": 200
					},
					{
						"reel": 3,
						"row": 1,
						"prize": 100
					}
				],
				"coinSum": 300,
				"multiplier": 1,
				"totalWin": 300
			},
			{
				"index": 23,
				"type": "winInfo",
				"totalWin": 300,
				"wins": [
					{
						"symbol": "X",
						"kind": 2,
						"win": 300,
						"positions": [
							{
								"reel": 2,
								"row": 4
							},
							{
								"reel": 3,
								"row": 1
							},
							{
								"reel": 2,
								"row": 2
							}
						],
						"meta": {
							"ways": 0,
							"globalMult": 1,
							"winWithoutMult": 300,
							"collect": true
						}
					}
				]
			},
			{
				"index": 24,
				"type": "setWin",
				"amount": 300,
				"winLevel": 4
			},
			{
				"index": 25,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 26,
				"type": "updateFreeSpin",
				"amount": 4,
				"total": 10
			},
			{
				"index": 27,
				"type": "reveal",
				"board": [
					[
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					]
				],
				"paddingPositions": [
					32,
					6,
					6,
					58,
					40,
					14
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 28,
				"type": "multiplierBar",
				"reel": [
					10,
					2,
					3,
					1,
					5,
					3,
					5
				],
				"centreIndex": 3,
				"multiplier": 1,
				"anticipation": false,
				"stopIndex": 35
			},
			{
				"index": 29,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 30,
				"type": "updateFreeSpin",
				"amount": 5,
				"total": 10
			},
			{
				"index": 31,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "C",
							"prize": 2500
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "K"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "H4"
						}
					]
				],
				"paddingPositions": [
					7,
					13,
					46,
					41,
					48,
					23
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 32,
				"type": "multiplierBar",
				"reel": [
					3,
					10,
					25,
					3,
					1,
					3,
					1
				],
				"centreIndex": 3,
				"multiplier": 3,
				"anticipation": true,
				"stopIndex": 13
			},
			{
				"index": 33,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 34,
				"type": "updateFreeSpin",
				"amount": 6,
				"total": 10
			},
			{
				"index": 35,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H3"
						},
						{
							"name": "Q"
						},
						{
							"name": "Q"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "K"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H1"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					]
				],
				"paddingPositions": [
					53,
					28,
					62,
					64,
					20,
					19
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 36,
				"type": "multiplierBar",
				"reel": [
					10,
					1,
					2,
					1,
					2,
					1,
					5
				],
				"centreIndex": 3,
				"multiplier": 1,
				"anticipation": false,
				"stopIndex": 6
			},
			{
				"index": 37,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 38,
				"type": "updateFreeSpin",
				"amount": 7,
				"total": 10
			},
			{
				"index": 39,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H3"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "H3"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						},
						{
							"name": "T"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H4"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					],
					[
						{
							"name": "T"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					]
				],
				"paddingPositions": [
					47,
					47,
					33,
					45,
					43,
					48
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 40,
				"type": "multiplierBar",
				"reel": [
					2,
					10,
					2,
					3,
					1,
					5,
					3
				],
				"centreIndex": 3,
				"multiplier": 3,
				"anticipation": false,
				"stopIndex": 34
			},
			{
				"index": 41,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 42,
				"type": "updateFreeSpin",
				"amount": 8,
				"total": 10
			},
			{
				"index": 43,
				"type": "reveal",
				"board": [
					[
						{
							"name": "H1"
						},
						{
							"name": "K"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "Q"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "Q"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						}
					],
					[
						{
							"name": "H2"
						},
						{
							"name": "A"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "A"
						},
						{
							"name": "H3"
						},
						{
							"name": "H3"
						}
					]
				],
				"paddingPositions": [
					36,
					5,
					21,
					63,
					2,
					40
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 44,
				"type": "multiplierBar",
				"reel": [
					1,
					2,
					5,
					2,
					10,
					100,
					3
				],
				"centreIndex": 3,
				"multiplier": 2,
				"anticipation": false,
				"stopIndex": 19
			},
			{
				"index": 45,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 46,
				"type": "updateFreeSpin",
				"amount": 9,
				"total": 10
			},
			{
				"index": 47,
				"type": "reveal",
				"board": [
					[
						{
							"name": "T"
						},
						{
							"name": "T"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "W",
							"wild": true
						},
						{
							"name": "Q"
						},
						{
							"name": "J"
						},
						{
							"name": "J"
						},
						{
							"name": "H2"
						},
						{
							"name": "H2"
						}
					],
					[
						{
							"name": "J"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "H4"
						},
						{
							"name": "K"
						}
					],
					[
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "K"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "A"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						},
						{
							"name": "T"
						},
						{
							"name": "H5"
						}
					],
					[
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "H5"
						},
						{
							"name": "Q"
						},
						{
							"name": "H1"
						},
						{
							"name": "H1"
						}
					]
				],
				"paddingPositions": [
					10,
					20,
					11,
					38,
					46,
					18
				],
				"gameType": "freegame",
				"anticipation": [
					0,
					0,
					0,
					0,
					0,
					0
				]
			},
			{
				"index": 48,
				"type": "multiplierBar",
				"reel": [
					25,
					5,
					10,
					1,
					2,
					1,
					2
				],
				"centreIndex": 3,
				"multiplier": 1,
				"anticipation": false,
				"stopIndex": 4
			},
			{
				"index": 49,
				"type": "setTotalWin",
				"amount": 1300
			},
			{
				"index": 50,
				"type": "freeSpinEnd",
				"amount": 1300,
				"winLevel": 4
			},
			{
				"index": 51,
				"type": "finalWin",
				"amount": 1300
			}
		]
	}
];
