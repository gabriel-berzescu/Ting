# Writing a scene

Read `docs/BIBLE.md` first (what the game is, and your scene's brief), then `src/scenes/s02_garden.js` from top to bottom:
it is the model, and everything below is in it. Then skim the files named here; their comments are the reference.

## The shape of a scene module

`src/scenes/sNN_name.js` exports one object. The engine (`src/engine/scene.js`) runs it.

```js
export default {
  id: 'garden',            // must match src/scenes/index.js
  act: 1,
  paper: 'rice',           // or 'indigo' (act three)
  tint: null,              // or { color: '#3b4a6b', alpha: 0.5 }: multiplied over everything (dusk, night)

  paint(P) {},             // once: paint the still picture into three layers with the brush kit
  setup(s) {},             // once: walk net, actors, sound; may be async
  async enter(s) {},       // opening beats, runs as a cut scene once the scene is on stage
  update(s, dt) {},        // every frame (optional)
  drawBack(ctx, s) {},     // every frame, between the far and mid layers (optional)
  drawFront(ctx, s) {},    // every frame, over everything but the cursor (optional)
  async onRing(s, tone) {},// the bowl was touched and has rung: tone is 'zhi' | 'jue' | 'gong' | null
  onGround(s, x, y) {},    // a touch that hit nothing; return true if you handled it (else Ting walks there)
  hint(s) {},              // pictograms for what Ting wants next, e.g. ['drop', 'arrow', 'cup']
  solve: [async (s) => {}],// the solution as steps of touches, for the autoplayer and for screenshots of later states
};
```

The stage is **1920 x 1080**. `P.far`, `P.mid`, `P.near` are 2D contexts in stage coordinates, each 48 px larger than the
stage on every side (paint a little past the edges). `far` and `near` drift slightly with the pointer (parallax); `mid` is
where the actors stand. Order on screen: paper, far, `drawBack`, mid, actors (by `z`, else by `y`), near, tint, actors with
`light: true`, `drawFront`, paper tooth, thought bubbles, cursor.

Paint what never changes. Anything that moves, glows, reacts or can be touched is an actor.

## The brush kit (`src/art/`)

| file | what |
|---|---|
| `brush.js` | `stroke` (ink stroke, can run dry), `line` (thin contour), `wash` (watercolour polygon, optional `fade`), `blot`, `dab`, `dots`, `splatter`, `glow`, `ellipsePoly`, `smoothLoop`, `sharp` (keeps corners: strokes are smoothed, which rounds a rectangle into a blob); for every-frame drawing `quickStroke`, `quickBlob`, `loopPath`, `curvePath` |
| `hanzi.js` | `drawHanzi` (a character written stroke by stroke), `seal` (the red seal) |
| `landscape.js` | `mountain`, `mist`, `rock`, `ground`, `water`, `puddle`, `birds`, `theCircle` |
| `plants.js` | `pine`, `bamboo`, `tree`, `grass`, `reeds`, `fern`, `mushroom`, `moss` |
| `palette.js` | `PAL` (use these colours), `TONES`, `rgba`, `mix` |
| `rng.js` | `rng(seed)`, `noise1`, `noise2`, `fbm1`, `clamp`, `lerp`, `TAU` |
| `paper.js` | the two papers (the engine handles them) |

Open `dev/kit.html` and `dev/land.html` through the studio to see every tool at once. Everything is seeded: the same
call paints the same marks. If a mark looks wrong, change its `seed` before changing anything else.

How the look is made, in practice:
- Distance is paleness. Far things: `PAL.indigoPale`, low alpha, then `mist` across their feet. Near things: ink.
- A wash covers only as much as its alpha. For a wall that must hide what is behind, fill a flat shape first and wash
  over it (see `solid` in the garden).
- Give every thing a dark side (left and below) and a ground it stands on. One `dots(... PAL.mossDeep)` of moss on top of
  anything stone or old makes it belong.
- Outline with a dry stroke (`dry: 0.3 .. 0.6`), heavier on the dark side. Never outline everything evenly.
- Sprites are painted in their own coordinates (0..w, 0..h). Build them from the same strokes and washes as the layers.
- Perfect things use `src/cast/perfect.js` and plain canvas geometry instead: no brush at all.
- If you need a new plant or prop, write the function in your scene file. If it would clearly serve other scenes too, say
  so in your report and I will move it into the kit. Do not edit the kit, the engine or other scenes yourself.

## Actors (`src/engine/actor.js`)

- `s.spirit({...})`: a `Spirit`, a painted sprite with eyes. Asleep until touched; `poke(s)` wakes, bounces and speaks.
  Options: `x, y, w, h, ax, ay, paint(g, w, h), eyes: { x, y, s, gap, color }, sleepy, stay, mood, voice, hit, z`.
  Methods: `wake(sec)`, `sleep()`, `bounce(k)`, `wobble(k)`, `lookAt(x, y)`.
- `s.sprite({...})`: the same without eyes. `drawOver(ctx)` / `drawUnder(ctx)` draw live things in the sprite's own
  coordinates (water in a basin, a flame in a lantern).
- `s.actor({...})`: a bare `Actor`: an invisible touchable area, or anything with its own `draw(ctx, s)` and `update(dt, s)`.
  For a character with moving parts, write a small class (see `Snail` in the garden, `Jackdaw` in `src/cast/`).
- Position is `x, y`; a sprite's anchor `ax, ay` (default 0.5, 1: the middle of its foot) is the point that sits there.
  `z` overrides drawing order (default: its `y`, so lower on screen is in front). `hit` is relative to `x, y`.
- `light: true` draws the actor after the tint, so it glows at night. `visible`, `enabled`, `alpha`, `rot`, `sx`, `sy`.
- `drawEyes(ctx, x, y, { s, gap, open, look, mood, color })` is the one face of the game. Use it for every face.
- `src/cast/`: `Ting` (the hero; `registerItem` teaches the bowl to show a new thing), `Jackdaw`, `Dragon`, `PerfectThing`,
  `Enso` (the Circle once it has opened).
- Night: `tint: { color: '#22365e', alpha: 0.78 }` reads as night (the three night scenes of act four use it). Ting is drawn
  before the tint, so what glows in the bowl has to be drawn again as light (see `s15_waters.js`, `s12_opening.js`).

## Ting and the walk net

`s.setWalk({ nodes: { name: [x, y, scale] }, edges: [['a', 'b'], ['b', 'c', { id: 'bridge', open: false }]] })`, then
`s.placeTing('a', { item: null })`. Ting can stand anywhere along open edges; a touch on empty ground walks it to the
nearest reachable point. `s.walk.setOpen('bridge', true)` opens a way. `scale` is Ting's size there (1 is about 116 px
wide and 105 tall; 0.7 looks a good way off). Keep the net simple: five to nine nodes.

In a handler: `if (!(await s.approach('well'))) return;` walks there and gives up quietly if the player touched
something else meanwhile. Then `await s.cut(async () => { ... })` for the part that must not be interrupted.

Ting (`src/cast/ting.js`): `item` (null or `{ kind, level }`), `empty`, `has(kind)`, `tone()`, `ring()`, `take(kind, extra)`,
`scoop(level)`, `pourAt(x, y, { all })`, `clear()`, `hopTo(x, y, { h, dur, node })`, `face(x)`, `lookAt(x, y)`,
`emote('yes' | 'no' | 'joy' | 'sad' | 'startle' | 'think')`, `mood`, `rim`, `chipPoint`. A touch on Ting rings it and then
calls your `onRing(s, tone)`: that is where things that listen answer.

## Scripting (all on the scene's clock; never `setTimeout`)

`await s.wait(sec)` · `await s.tween(obj, { x: 100 }, sec, ease.out)` · `await s.run(sec, (k) => { ... }, ease.io)` ·
`await s.until(() => cond)` · `s.every((dt) => { ... })` · `ease` is exported from `src/engine/tween.js`.

`s.f` is a plain object for your scene's own state. Scenes are not saved mid-way: on reload a scene starts again, so
there is nothing to restore.

`await s.think(who, ['cup', 'arrow', 'circle'], { dur, up, side })` shows a thought bubble. Icons are in
`src/engine/icons.js`; `registerIcon(name, (ctx, t) => { ... })` adds yours (draw within -32..32). Grammar tokens:
`'arrow'`, `'plus'`, `'eq'`, `'q'`, `'no'` (crosses out the icon before it), `'tone:zhi'` and the other tones.

Effects: `s.ripple(x, y, {...})`, `s.puff(x, y, tone)` (a tone you can see; `{ dull: true }` for a dead one),
`s.burst(kind, x, y, { n, spread, dir, scale })` with kinds steam, smoke, spark, drop, dust, ink, glint, gold, spore, leaf,
petal (`registerBurst` adds more), `s.shake(px, sec)`.

Sound: `s.sfx(name, { x })`, `s.voice(kind, mood, { x })`, `s.note(instr, tone, { x })`, `s.ambience({ wind: 0.3 })`,
`s.music({ mode, mood, density })`, `s.stinger('solve' | 'step' | 'wonder')`. Names: `src/audio/README.md`. Sound is being
built in parallel; call what the brief suggests, unknown names are harmless. Give every spirit a `voice`.

`s.space('room' | 'open' | 'forest' | 'cave' | 'heights' | 'void' | 'dry')` sets the room everything sounds in.

Leaving: `s.exit('nextId')`. Bigger repaints: `s.paintOn('mid', (g) => { ... })`, `s.repaint('far', (g) => { ... })`.

A scene wider than one screen moves the camera: `s.cam.x`, `s.cam.y` (see `s13_descent.js`). Actors, bubbles, effects and
touches are then in the scene's own coordinates; `drawBack` and `drawFront` stay in screen coordinates; `s.pointer` is the
pointer in the scene's coordinates.

The Circle's gesture of acts three and four (a staff of five lines hangs over a perfected thing with its lost tone glowing
on one line; touch that line and the thing wakes) is `Tuner` in `src/engine/tune.js`; its header shows the wiring.
`onPress(s, x, y)` on the scene object sees every touch first, in screen coordinates, and may claim it by returning true;
`onHoldStart(s, x, y)`, `onHoldEnd`, `onDrag`, `onDragEnd` receive presses that are held or dragged. A lesson from the
first people who played: do not ask for a gesture that cannot be seen. The first Tuner wanted a press on the thing and a
blind slide, and nobody found it; now everything that can be touched is drawn, pulses, and is shown by a ghost when left alone.

## The solver

`solve` is a list of steps, each doing what a player would: `await s.click('name')` (touch an actor by name and wait for
what follows), `await s.ring()`, `await s.walkTo('node')`, `await s.until(() => ...)`. The last step must leave the scene.
It is the test that the scene can be finished, and it is how screenshots reach later states. Keep it honest: only touches.

## Looking at your work

The studio is a local server that is already running on port 4780, with one headless Chrome kept open.
**Never launch a browser yourself on this laptop** (a fresh browser profile costs a failed Windows sign-in and can lock
the owner's account). Always:

```
node tools/shot.mjs "/?scene=garden&t=7" .shots/garden.png                       the scene 7 s after entering
node tools/shot.mjs "/?scene=garden&step=2&t=1" .shots/garden-2.png              after the first 2 solve steps, 1 s later
node tools/shot.mjs "/?scene=garden&t=7&at=600,500" .shots/g.png --clip 100,500,900,560     pointer placed, a crop
node tools/shot.mjs "/?scene=garden&t=7&freeze=0" .shots/g.png --eval "ting.scene.hint(); 1" --wait 1900   live, after running code
node tools/shot.mjs "/?autoplay=1&scene=garden&to=garden" --eval "window.__result" --timeout 120000   play it by its solution
```

Then open the PNG with the Read tool and look at it. `window.ting` is the game; `ting.scene` the scene. The command
prints page errors and fails on them. Work in a loop: paint, shoot, look, fix. Look at the whole picture and at crops.
Look for the accidental picture (two dots that read as eyes, a wash that reads as a hole).

If port 4780 does not answer, tell the lead; do not start browsers. In Git Bash an argument that begins with `/dev/` is
rewritten into a Windows path: use PowerShell for those, or prefix the command with `MSYS_NO_PATHCONV=1`.

## Before you say it is done

- The autoplay command above reports your scenes solved, with no page errors.
- You have looked at screenshots of the start, every step, and the end, and at crops of every actor awake.
- A third of the picture is quiet paper or mist. There is a near, a middle and a far.
- Everything that looks touchable answers a touch. There are at least six toys besides the puzzle.
- `hint()` is right in every state. Wrong tries get a kind answer.
- Painting takes under about 1.5 s (`console.time` it once) and there are fewer than about 70 actors.
- No text anywhere. No colour outside the palette without a reason. Cobalt only on Ting, pure white only on the Circle.
- It works by touch alone: no hover needed, targets at least 60 px.

## Working together

Several Claudes work in this checkout at once. Own only your files; never `git add -A`. Commit early and often:
`git add <your files>` then `git commit -m "..."`, ending the message with
`Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`. If `.git/index.lock` is busy, wait a moment and retry. Do
not push. This laptop has no Python (use node), and long shell heredocs break (write a script file and run it).
