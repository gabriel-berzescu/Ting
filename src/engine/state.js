// What the game remembers between visits: the scene you reached, what the bowl holds, a few flags. Saved when a scene is entered.

const KEY = 'ting.save.1';

export function freshState() {
  return {
    scene: null, // id of the scene to continue from
    cup: null, // what Ting carries: null or { kind, ... }
    reached: [], // ids of scenes seen (for the chapter scroll)
    flags: {}, // things that matter across scenes
    sound: true,
    done: false, // the story has been finished once
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...freshState(), ...JSON.parse(raw) };
  } catch {
    /* private mode, or a broken save: start fresh */
  }
  return freshState();
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* nothing to be done */
  }
}
