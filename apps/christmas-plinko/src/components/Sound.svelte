<script lang="ts" module>
	import { sound, SOUNDS_OFF_FOR_NOW, type SoundEffectName, type SoundName } from '../game/sound';

	export type EmitterEventSound =
		| { type: 'soundOnce'; name: SoundEffectName; forcePlay?: boolean; rate?: number }
		| { type: 'soundLoop'; name: SoundEffectName; rate?: number }
		| { type: 'soundStop'; name: SoundName }
		| { type: 'soundFade'; name: SoundName; from: number; to: number; duration: number };
</script>

<script lang="ts">
	import { getContext } from '../game/context';

	/**
	 * The game's sound player: mounted on the intro's press (the gesture browsers want before audio). Everything the
	 * game plays goes through the events above, so `?sounds=log` shows every cue as it is asked for, with the time
	 * since the page loaded (test browsers are muted: tools/stake-review/play.mjs --sounds prints these lines).
	 */
	const context = getContext();
	// a sound that is waiting for Evtim's pick is not in the sprite: its triggers are dropped here (sound.ts)
	const on = (name: SoundName) => !SOUNDS_OFF_FOR_NOW.has(name);
	const logging = new URLSearchParams(window.location.search).get('sounds') === 'log';
	const log = (kind: string, name: string, more = '') => {
		if (logging) console.log(`[sound] ${(performance.now() / 1000).toFixed(2)} ${kind} ${name}${on(name as SoundName) ? '' : ' (off for now)'}${more}`);
	};
	const once = (name: SoundEffectName, rate?: number, forcePlay = true) => {
		log('once', name, rate !== undefined && rate !== 1 ? ` x${rate}` : '');
		if (!on(name)) return;
		sound.players?.once.play({ name, forcePlay });
		// play() registers the new sound id synchronously, so rating it straight after is safe
		if (rate !== undefined && rate !== 1) sound.rate({ name, rate });
	};

	context.eventEmitter.subscribeOnMount({
		// the bar (shared GenericUI): any of its buttons, and DROP / STOP
		soundBetMode: () => undefined,
		soundPressGeneral: () => once('sfx_cp_ui'),
		soundPressBet: () => once('sfx_cp_ui'),
		// the game
		soundLoop: ({ name, rate }) => {
			log('loop', name, rate !== undefined && rate !== 1 ? ` x${rate}` : '');
			if (!on(name)) return;
			sound.players?.loop.play({ name });
			if (rate !== undefined && rate !== 1) sound.rate({ name, rate });
		},
		soundOnce: ({ name, forcePlay, rate }) => once(name, rate, forcePlay ?? true),
		soundStop: ({ name }) => { log('stop', name); if (on(name) && sound.players) sound.stop({ name }); },
		soundFade: async ({ name, duration, from, to }) => { log('fade', name, ` ${from} -> ${to} in ${duration} ms`); if (on(name) && sound.players) await sound.fade({ name, duration, from, to }); },
	});

</script>
