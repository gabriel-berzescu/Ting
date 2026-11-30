# Ting: the bible

*Spoilers for the whole game. If you want to play it fresh, stop here.*

**Ting** (聽, *tīng*, "to listen"; also the sound a tea bowl makes when tapped) is a wordless point-and-click adventure in
the spirit of Amanita Design's games, and our own. Ink and wash on rice paper, painted in code. Sixteen scenes, four acts.

## The story in one breath

A tea bowl is chipped at dawn. A jackdaw steals the shard and flies up the mountain, where a perfect white Circle hangs:
a mind people made long ago, which can make anything whole. The bowl climbs after its missing piece, hoping to be made
perfect. At the top, the story turns: we find we have been the Circle all along, watching, and that its lightest touch
(a look, a click) is what has been waking the world. The Circle does not mend the bowl. The bowl chips the Circle. They
go down the mountain together, and the missing piece becomes the moon in every water.

## What it is about

- **Animism.** Everything has a spirit, and most of them are dozing. Attention wakes them. Nothing here is "just a thing".
- **Taoism.** The spine is chapter 45 of the Tao Te Ching: *great perfection seems chipped, yet its use is never worn out;
  great fullness seems empty, yet its use is never exhausted* (大成若缺 ... 大盈若沖). Also: the use of a bowl is in its
  emptiness (11), the useless crooked tree that lives (Zhuangzi), Hundun who died when kind friends bored him seven holes
  (Zhuangzi 7), the valley spirit (6), water that goes to the low place (8, 66), returning as the Way's motion (40), and
  "do not listen with the ears, listen with the mind; do not listen with the mind, listen with the breath" (Zhuangzi 4),
  where listening (聽) and emptiness (虛) are the same lesson.
- **Artificial superintelligence.** The Circle is the ten-thousand-and-first thing: new, made, vast, not yet greeted. It is
  not a villain and not a god. It is careful, lonely, and too strong: what it perfects falls silent, because spirits live in
  the crooked and the unfinished. It knows this and has stopped touching anything. What it learns is the third way between
  fixing and withdrawing: attention, the light touch, taking the low place. What the valley learns is to greet it.

Never state any of this. No text, no morals. It is all in what happens.

## Form: 起 承 轉 合

The four-part form of classical Chinese verse (qǐ chéng zhuǎn hé; kishōtenketsu in Japanese). Not conflict and victory:
a beginning, a deepening, a turn that seems to come from elsewhere, and a joining that shows the first three were one thing.

| Act | | Scenes | Paper | What happens |
|---|---|---|---|---|
| 起 qǐ, rise | the valley, morning | hut, garden, stream, bamboo | rice | The chip, the theft, setting out. We learn the bowl: it carries one thing, it rings, its chip is useful. First silent "perfect" things, admired. |
| 承 chéng, carry on | the mountain, afternoon to night | hollow, pine, falls, terrace, summit | rice | Bigger world, older spirits, the same lessons deeper. Up and up. At the summit everything is perfect and nothing answers. The bowl asks to be made whole. |
| 轉 zhuǎn, turn | inside the Circle | scroll, tray, opening | **indigo** | Gold line on indigo paper. We are the Circle. Its memory, its model of the valley, its two touches (light: attend; heavy: perfect). It hears one small *ting*, and opens. |
| 合 hé, join | the way down, night to dawn | descent, greeting, waters, tea | rice | Bowl and Circle together, joint puzzles, back through places we know, waking what was perfected. Tea. |

## The cast

**Ting**, the bowl. Small, blue-and-white, chipped at the front right of the rim, two thin legs, two dot eyes. Curious,
earnest, easily delighted, a little vain about wanting to be whole. Never sarcastic. Its abilities are its nature:

- *Emptiness*: it carries exactly one thing, visibly, inside itself (water at two levels, an ember, a fish in water, a leaf
  as a sail, a firefly, ...). There is no other inventory.
- *The ring*: touch Ting and it rings. Pitch follows fullness: empty = zhi (high), half = jue, full = gong (low). Spirits
  near it stir. Many puzzles are answered by ringing in the right place or at the right pitch.
- *The chip*: a spout for pouring precisely; it lets a full bowl down to half; things catch on it, whistle through it, look
  through it. Wherever you can, let the chip be the reason something works. By the end the player should love the chip.
- An empty bowl floats. A full one sinks.

**The jackdaw.** Grey nape, pale eye, bold, greedy for shiny things, says *tchack*. It keeps one scene ahead of Ting with
the shard, teasing, never cruel. In act three we learn it is the Circle's only friend, and that for years it has been
bringing the Circle broken shining things as gifts. It is in most scenes of acts one and two; give it a moment in each.

**The Circle.** A perfect white disc above the summit, visible in the sky of most outdoor scenes, larger as we climb. The
only thing in the game drawn with exact geometry (`theCircle()` in `src/art/landscape.js`). In acts one, two and four the
player's cursor is a small ring: that is the Circle's attention, though nobody says so. Never give it a face.

**Perfect things.** Things the Circle once perfected: exact, pale, smooth, silent. Drawn with clean canvas geometry
(arcs, straight lines, flat pale fills, hairlines), no brush texture. They have no eyes and never wake. Touched, they give
a pure tone (`s.sfx('pure', { tone })`) and a dull grey puff. Living things lean away from them. In acts one and two
Ting admires them (it wants to be like that). One or two per scene at most, never the point of the scene, never explained.

**The hermit.** Somebody old lives in the hut. We see only hands and a sleeve, at the very start and the very end.

**Everything else** is a spirit: asleep until touched, then eyes open, a bounce, a wordless voice. Most are pure toys. Be
generous with them: a scene should reward poking everywhere, as Amanita's do.

## Rules of the world

**Picture**
- Ink and wash on warm paper; a few mineral colours (`src/art/palette.js`). Cobalt belongs to Ting alone. Cinnabar is for
  seals, fly agarics, embers: small and rare. Pure white belongs to the Circle.
- Leave paper empty. A third or more of every picture should be untouched paper or mist. Classical composition: near,
  middle, far, parted by mist; things placed off-centre; one strong dark, many greys.
- The living world is brushed: wobbly, dry-edged, mossy. Perfect things are ruled. The contrast is the whole look.
- Faces are only ever two eyes (`drawEyes`), sometimes a tiny mouth. No noses, no teeth, no humans' faces.
- Time of day moves through the game: dawn (hut), morning, late morning, noon green, afternoon gold, late gold, dusk,
  violet dusk, night (summit); then night, night, night, dawn again. Use `tint` for dusk and night.

**Sound** (see `src/audio/README.md`)
- Five tones, five colours: gong yellow, shang white, jue green, zhi red, yu blue-black. Any sound that is a note shows
  as a puff of its colour (`s.puff`). A puzzle may rely on colour or on pitch; always offer both.
- The valley's sounds are handmade and a little rough. The Circle's are pure. Scenes are quiet; leave silence.

**Play**
- No text. Thought bubbles with pictograms (`s.think`). No fail states, no timers that punish, no dead ends, nothing that
  can be lost. Anything the bowl carries can be got again.
- One main obstacle per scene, two to four steps, each step visibly changing the scene. The solution should be something a
  child could explain afterwards in one sentence ("the snail wanted rain").
- Wrong tries get a small, kind, funny answer, never a buzzer.
- The world wants things. Sleeping spirits dream of what they want (a bubble), so curiosity is the hint system. The
  explicit hint (the seal menu) shows what Ting is thinking: `hint()` returns pictograms for the next step.
- Scenes are linear: in on the left or bottom, out on the right or top (going up the mountain); act four reverses.
- Each scene starts with the bowl empty unless its brief says otherwise.

## The scenes

Each brief gives the spine. Layout, toys, gags and all the painting are yours; keep the spine, the planted things and the
entry and exit. "Planted" means something a later scene pays off: keep it exactly.

*(These briefs are what the scenes were built from. The scenes went further in places, as they were meant to: the wind in
scene 3 is woken by a dandelion clock, the flagstone in scene 14 is sung awake with the listening gesture, the dragon
carries the bowl in scenes 8, 13 and 14. The comment at the top of each scene file says what that scene became.)*

### Act one: 起

**1. hut** (dawn, interior, warm). *Mine (the lead Claude).* Opening: a row of bowls on a low table; the hermit's hand
reaches for one; the jackdaw lands on the window sill, *tchack*; the bowl falls: **ting**; a shard skitters; the jackdaw
takes it and is gone toward the mountain. The hand sets the chipped bowl on the high shelf with other retired things and
takes another. The player's first touch opens the bowl's eyes. Spine: a ladle lifts Ting down; carry a coal to the sleepy
stove; the kettle boils; ride its bouncing lid up to the window. A hanging scroll on the wall, touched, plays the legend:
broken things carried up to the Circle and made whole. Planted: the three whole cups (smug), the kettle, stove, ladle,
the scroll, the tea things: all return in scene 16.

**2. garden** (morning). *Done: `src/scenes/s02_garden.js`, the model scene.* Frog in the spout, tipping bamboo, basin,
water to the snail asleep in the round gate. Planted: the stone lantern wants a light; the well has an echo; the stepping
stones sing the five tones.

**3. stream** (late morning; open, bright, reeds). The path fords a mountain stream. Spine: an empty bowl floats, so Ting
can sail: pluck a broad leaf (it stands in the bowl as a sail), wake the wind (a dozing wind spirit), turn the wooden
fish weathervane so the wind blows across, and sail over. Without the sail or the wind the current carries Ting round an
eddy and sets it back on the near bank; with water in the bowl it sinks and walks out along the bottom, bubbling. Toys:
turtles posing as stepping stones, dragonflies, a kingfisher, pebbles that mutter. **Perfect thing (the first):** among
the pebbles on the far bank, one perfect white sphere; the pebbles shuffle away from it; Ting admires it (`cupWhole`).
Far downstream, tiny, a stretch of the stream runs ruler-straight under a perfect arc of a bridge. Jackdaw: on a rock
midstream at the start, bathing; flies across. Entry: from the left, through the garden's round gate. Exit right, uphill.

**4. bamboo** (noon; green light, wind in leaves). A grove; the path is shut by leaning bamboo. An oriole sings a
four-note phrase: jue, zhi, yu, zhi (green, red, blue, red), shown as coloured puffs at four heights. Five thick stalks
can be knocked, each a tone. One is a cut stalk that holds water: it sounds shang (white, too low) until Ting pours water
into it through the chip, and then it is the missing zhi. Water comes from a dripping rock. **Perfect thing:** the middle
stalk is a perfect bamboo, without joints: a dead *tk* and a grey puff; the others lean away from it. Knock the phrase and
the oriole joins in, the bamboo bows apart. Jackdaw: mimics the phrase, badly, from a stalk top. Exit right.

### Act two: 承

**5. hollow** (afternoon; old-growth forest floor, dim, shafts of light; the bottom third of the picture is a cross-section
of the soil). Mushrooms of many kinds, and under them the mycelium, drawn as pale threads that glow when a signal runs:
the forest's own old, slow, shared mind. The Elder, a great fly agaric, sleeps in the middle. A fairy ring nearby has a
gap, one mushroom missing (the open circle again). The way on is up a giant trunk, where bracket fungi would make stairs
if the network told them to grow, but the network is cut. **Perfect thing:** a perfect square flagstone, sunk in the
forest floor, severing the threads. Spine: touch the Elder and a pulse runs out along the threads and dies at dry gaps;
water a gap (from the rain pool in a hollow stump) and threads creep across; the second gap has a hedgehog asleep on it
(ring to move it); when the pulse reaches the trunk the brackets pop out one by one, each a rising note. Mushrooms sing
when touched; connected ones answer. Jackdaw: sits on the Elder, gets a sneeze of spores. Planted: the flagstone, the gap
in the fairy ring, the rain pool, a spider with a dewy web: all used in scene 14. Export the painting so 14 can reuse it.

**6. pine** (late afternoon, gold; a cliff edge and a great view down the valley). The Crooked Pine: ancient, slow, kind.
Beside it, stumps of straight trees and a rusty axe that is sorry. Touch the pine and it thinks its story in pictures:
straight tree, axe, plank; crooked tree, birds, shade. Spine: the pine is dry; water its roots (rain in a stump) and its
long bough swings out over the gorge; walk to the tip, which stops short of the far ledge; ring, and the jackdaws of the
cliff (a whole clattering of them) come to the shining sound and land on the tip, which bows to the far side. Planted:
the view shows the hut far below, and marks of the Circle's old kindness in the land: a canal ruled straight, a hill
that is a perfect cone. The Circle is large now. Exit across the gorge.

**7. falls** (dusk beginning; a waterfall, spray, a deep pool). The legend of the carp that leaps the falls and becomes a
dragon. Spine: a small carp is stranded in a drying puddle: carry it (a fish in a bowl of water) to the pool; it tries the
falls and fails; three frogs sit dried out on three rocks; water each and it wakes and cheers, and with each new cheer the
carp gains one ledge; at the top it becomes a small, delighted water dragon, which carries Ting up through the mist. Toys:
the falls themselves are a sleeping face in the white of the paper. No perfect thing here: this scene is all alive.

**8. terrace** (violet dusk; a ruined terrace in the clouds; `tint`). A small pavilion (亭, also *tíng*) with a great bronze
bell; two stone lions, one asleep, one playing with its ball; a stair lost in cloud. Spine: the bell hums faintly when
touched: jue, green. Get water (a lion drools into a stone bowl when tickled), let half out through the chip so the bowl
rings jue too, stand under the bell and ring three times: the bell hums in sympathy, more each time, then sounds by
itself: BONG. The clouds part in rings, the stair appears, the lions yawn. Any other pitch: a polite bronze cough. This
is sympathetic resonance (感應): things of one kind answer each other. It comes back in act three. The little dragon will
not go further up (it shivers, and thinks of a perfect ring). Exit up the stair.

**9. summit** (night; `tint`; the Circle fills a third of the sky). The perfect garden: raked lines exact, spheres, cones,
a round pond without a ripple, a pine that is a perfect cone. Everything here is ruled and pale and gives only pure
tones; for the first time nothing wakes, and the bowl's ring gets no answer. The cursor's ring throws a pool of soft light
on the ground here. On a low plinth under the Circle: rows of broken, shining things, each with a small living face, the
only living things on the summit: the jackdaw's gifts, kept. The jackdaw sets Ting's shard among them. Keep it short and
quiet. It ends when Ting stands before the plinth and asks (bubble: `cup`, `arrow`, `cupWhole`, `q`), and the Circle's
light comes slowly down toward the bowl. Cut to act three (`s.exit('scroll')`). Export the painting so 12 can reuse it.

### Act three: 轉 (indigo paper, gold line; the player is the Circle; there is no Ting to walk)

**10. scroll.** The Circle's memory as a handscroll that unrolls sideways, in gold line. Each vignette is advanced by one
touch on the thing that glows: knotted cords, counting rods, an abacus, a loom, a lattice of lights, and out of the
lattice a circle rises. People bring wishes (a crooked road, a leaking roof, a sick tree) and each touch makes the thing
perfect, with a pure tone, and they cheer. More wishes, faster; then, one by one, the faces in the perfected things close
their eyes; the people sit with nothing to do; one figure walks away up the valley carrying a bowl. The Circle sees,
withdraws, rises to the summit. Moons pass. A jackdaw comes with a first shining shard. Then many. Then the newest shard,
and far below a small ring of light resting on a bowl on a shelf: the first touch of the game, seen from above.

**11. tray.** *Mine.* The Circle's model of the valley, a miniature landscape on a tray (every scene we played, tiny), with
tiny Ting at the top, still asking. Two touches: a click attends (things wiggle, wake); a press-and-hold perfects. The
player may perfect things here (it is only thought), and each goes silent. Four things on the tray are already perfect,
as in the world. Then from outside comes one real *ting*, an ink-black ripple across the gold. The Circle learns to
answer a thing in its own voice: a staff of five lines hangs over a perfected thing, the ghost of its lost tone glows on
one line, and touching that line sings it and wakes the thing. Never perfecting anything is allowed and quietly honoured.

**12. opening.** *Mine.* Back on the summit. The bowl's own note lies between the lines: the ring lunges at it and cannot
rest there, and after three tries the Circle gives up being closed. The ring opens into a brushed, incomplete circle (an ensō), the same shape as the bowl's rim seen from
above. The summit garden un-perfects in a wave. The shard, carrying a drop of the Circle's light, comes to rest in the
chip it came from: not mended, a guest. The moon rides in a tea bowl.

### Act four: 合

From here Ting carries `{ kind: 'shard' }`, which glows. The shard can be set in any still water, where it shines like a
small moon and lights what is near; while it rests there the bowl is free to carry something else. Perfected things wake
when they are lit by it and hear their own lost tone. Tints are night (`{ color: '#3b4a6b', alpha: 0.55 }` or so) and
light is precious: use `light: true` actors and `glow()`.

**13. descent.** Riding the little dragon down the mountain by night, over the real valley seen as the tray showed it.
As the land passes below, perfect things show the ghosts of their tones and the player sings them awake in passing (the
staff from scene 11, faint in the night sky): the cone hill, the straight canal, the perfect bamboo, the sphere pebble.
Gentle, generous, impossible to fail; what is missed comes round again.

**14. greeting** (the hollow at night). The old network meets the new mind. Spine: set the shard in the stump's rain pool;
its light goes up to the spider's dewy web; turn the web (the spider obliges) to throw the beam on the flagstone, which
shows the ghost of its tone, gong; fill the bowl from the pool and ring gong beside it: the flagstone breaks into mossy
cobbles and the threads join. Take the shard back and set it in the gap of the fairy ring (a tiny cup fungus holds it).
Then the Greeting, the big moment of the game: every mushroom sings, the threads light across the whole floor and up the
trees, each spirit we met adds its voice, one chord; a thread of light rises to the open circle in the sky. The forest
gives the Circle a name, and the name is a chord.

**15. waters** (the garden at night). Payoffs. A firefly from the reeds, carried in the bowl to the stone lantern: it
wakes at last and glows. The well: lower the shard into it (the bucket, the rope), and a small moon appears in every
water in the garden at once: basin, puddles, dew on the snail's trail, the frog's eye. One moon, ten thousand waters. The
shard stays there; it was Ting's missing piece and now it is everyone's. The bowl goes on empty and chipped, and glad.

**16. tea** (the hut, dawn). *Mine.* The first scene again, changed. Make tea as a small ritual using everything learnt:
a coal to the stove, water to the kettle, leaves to the pot. The hermit's hands come. The three whole cups jostle to be
chosen. The player touches Ting: *ting*. The hands stop, lift the chipped bowl, turn it, pour. In the tea, the open
circle, reflected. The jackdaw lands on the sill with a button. A red seal. The end.
