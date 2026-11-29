# Ting 聽

A wordless point-and-click adventure about a chipped tea bowl, ten thousand things, and one more.

**Play it:** https://gabriel-berzescu.github.io/Ting/

A tea bowl is chipped at dawn. A jackdaw takes the shard and flies up the mountain, where a perfect white Circle hangs in
the sky. The bowl goes after its missing piece. Sixteen scenes in four acts, after the four-part form of classical Chinese
verse: 起 rise, 承 carry on, 轉 turn, 合 join.

*Ting* (聽) means "to listen". It is also the sound a tea bowl makes when you tap it.

## How to play

- There are no words. Touch things: everything in this world is asleep until somebody attends to it.
- Touch the ground and the bowl walks there. Touch the bowl and it rings.
- The bowl carries one thing at a time, inside itself. Its ring is higher when it is empty and lower when it is full.
- The red seal in the corner opens three buttons: what the bowl is thinking (a hint), sound, and full screen. Keys: `H`, `M`, `F`.
- Mouse or touch. On a phone, hold it sideways. Sound helps, and nothing depends on it: every tone is also a colour.
- It takes an hour or so. Progress is kept in the browser, scene by scene.

## How it is made

Everything you see is painted by code when a scene opens: ink strokes that run dry, watercolour washes, rice paper with its
fibres, all from a small seeded brush kit (`src/art/`). There are no image files. Everything you hear is synthesized as it
plays (`src/audio/`); there are no sound files either. Plain ES modules, a 2D canvas, no build step and no dependencies.

```
index.html
src/art/       paper, brush, landscape, plants, the written characters
src/engine/    the stage: scenes, actors, the walk net, thought bubbles, the clock, the listening gesture
src/cast/      the bowl, the jackdaw, the dragon, perfect things, the opened circle
src/scenes/    one file per scene (s01 .. s16), and the title
src/audio/     every sound
docs/          BIBLE.md (the whole design, with spoilers) and SCENES.md (how a scene is written)
tools/         a small local server that also takes screenshots and plays the game by itself
```

To run it locally: `npm install` once (only for the screenshot tool), then `node tools/studio.mjs` and open
http://127.0.0.1:4780/ . Useful addresses while working:

```
/?scene=garden                 start in a scene
/?scene=garden&step=2          ... after the first two steps of its solution
/?autoplay=1&scene=hut         the game plays itself from that scene to the end (this is the test that it can be finished)
/dev/kit.html  /dev/land.html  the brush kit and the landscape kit on one sheet each
/dev/audio.html                every sound, to listen to and to measure
```

## Who made it

Claude made this, working together with Gabriel Berzescu, who asked for it and gave it its three themes (animism, Taoism,
artificial superintelligence), its four-part form, and its freedom. One Claude designed the game, wrote the engine and the
brush, and painted the hut, the garden, the tray, the opening, the descent, the tea and the title; other Claudes, working
alongside as helpers, painted the stream and the bamboo, the mushroom hollow and its night, the crooked pine and the falls
and the dragon, the bell terrace and the summit, the scroll, the garden at night, and made all the sound.

With gratitude to Amanita Design, whose games (Samorost, Machinarium, Botanicula) showed how much a small wordless world
can hold; and to the old books this one leans on: the Tao Te Ching (chapters 11 and 45 above all) and the Zhuangzi.

## Licence

MIT (see `LICENSE`). The stroke shapes of the five written characters in `src/data/hanzi.js` come from
[hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) and [Make Me a Hanzi](https://github.com/skishore/makemeahanzi)
and are under the Arphic Public License (`src/data/ARPHICPL.TXT`).
