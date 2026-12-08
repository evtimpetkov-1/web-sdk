import type { EmitterEventBoard } from '../components/Board.svelte';
import type { EmitterEventBags } from '../components/Bags.svelte';
import type { EmitterEventBoardFx } from '../components/BoardFx.svelte';
import type { EmitterEventCollector } from '../components/Collector.svelte';
import type { EmitterEventMultiplierReel } from '../components/MultiplierReel.svelte';
import type { EmitterEventWinCounter } from '../components/WinCounter.svelte';
import type { EmitterEventFreeSpinIntro } from '../components/FreeSpinIntro.svelte';
import type { EmitterEventFreeSpinCounter } from '../components/FreeSpinCounter.svelte';
import type { EmitterEventNoteSpray } from '../components/NoteSpray.svelte';
import type { EmitterEventFreeSpinOutro } from '../components/FreeSpinOutro.svelte';
import type { EmitterEventWin } from '../components/Win.svelte';
import type { EmitterEventSound } from '../components/Sound.svelte';
import type { EmitterEventTransition } from '../components/Transition.svelte';
import type { EmitterEventSceneShake } from '../components/SceneShake.svelte';
import type { EmitterEventWinMarks } from '../components/WinMarks.svelte';
import type { EmitterEventAnticipation } from '../components/Anticipation.svelte';
import type { EmitterEventFrameFx } from '../components/FrameFx.svelte';

export type EmitterEventGame =
	| EmitterEventBoard
	| EmitterEventBags
	| EmitterEventBoardFx
	| EmitterEventCollector
	| EmitterEventMultiplierReel
	| EmitterEventWinCounter
	| EmitterEventWin
	| EmitterEventFreeSpinIntro
	| EmitterEventFreeSpinCounter
	| EmitterEventNoteSpray
	| EmitterEventFreeSpinOutro
	| EmitterEventSound
	| EmitterEventTransition
	| EmitterEventSceneShake
	| EmitterEventWinMarks
	| EmitterEventAnticipation
	| EmitterEventFrameFx;
