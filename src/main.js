import { Game } from './engine/game.js';
import { MANIFEST } from './scenes/index.js';
import { createAudio } from './audio/index.js';

const canvas = document.getElementById('stage');
let audio = null;
try {
  audio = createAudio();
} catch (e) {
  console.warn('[ting] no sound:', e);
}
const game = new Game(canvas, MANIFEST, audio);
window.ting = game;
try {
  const { Cards } = await import('./engine/cards.js');
  game.cards = new Cards(game);
} catch (e) {
  console.warn('[ting] no act cards:', e);
}
game.start();
