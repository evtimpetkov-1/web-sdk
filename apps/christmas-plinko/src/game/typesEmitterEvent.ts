import type { EmitterEventPlinko } from '../components/PlinkoBoard.svelte';
import type { EmitterEventSound } from '../components/Sound.svelte';

export type EmitterEventGame = EmitterEventPlinko | EmitterEventSound;
