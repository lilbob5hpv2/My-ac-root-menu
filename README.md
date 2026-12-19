# AC Root Menu

`ac.ts` is the whole thing: the N5o root menu for Animal Company with every
mod it shipped plus the new spawn / soundboard / movement / ESP work.

The imgui merge (`fridaimgui-1.ts`) is gone — everything lives in `ac.ts`
and runs on the menu that actually works in game.

## What was added

- **Spawn Mods (new category)** — random or fixed hue + saturation + scale
  applied to **every** spawn the menu makes (items, mobs, prefabs, guns,
  stash spawns). Random is on by default; fixed mode has hue / sat / scale
  cyclers. Plus hold-grip "spawn selected item / mob / prefab at hand"
  buttons that use whatever you picked in the ID pages.
- **Spawn fix** — `spawnItem` no longer drops the look values, and a hook on
  `GrabbableObject` dresses every item the menu spawns a few frames after it
  exists (the old async spawn returned nothing, so colors were lost).
- **Platforms fix** — `createSolidPlatform` used to be a stub that threw
  "Function not implemented" every frame; it is a real solid cube now.
- **Soundboard (new category)** — server sided, supports `.wav`. It creates
  `/sdcard/Android/data/woosterGames.animalCompany/files/sounds` on your
  Quest if it is missing: drop `.wav` files in there, hit **Scan .WAV
  Files**, cycle with **Next .WAV**, and **Play .WAV (Server Sided)** routes
  the clip through your own mic recorder so the whole room hears it. PCM
  8/16/24/32-bit and float32, mono or stereo. There is also a repeat mode
  and a Stop / Fix Mic button. Clips are cached after the first play.
- **Movement (new buttons)** — *Joystick Fly* (left stick moves where your
  head points, right stick up/down, hovers when you let go), *Don't Fall
  While Flying* (velocity frozen every frame so Fly / Trigger Fly /
  Joystick Fly never drop you), *Free Cam* (noclip fly, collisions off).
- **Visual (new buttons)** — *ESP* (glowing marker on every other player,
  works through walls) and *Name Tag ESP* (floating name above each player).
  Both clean up after themselves when switched off.
- **Guns** — *Crash Gun* (kick + void teleport, the targeted version of
  CRASH ALL) next to the Fling / Ground / Kick guns.
- **Lag fixes (Settings)** — *Lag Fix* destroys leftover menu objects, lines
  and pointers, flushes the pending spawn queue and runs the IL2CPP GC;
  *Despawn All Spawned Items* despawns everything you have authority over.

## Everything else from before

All original categories stay: Settings, Movement, Fun, Advantage, Rig,
Misc, Visual, Overpowered, Item, Prefab, Beta, Whitelist, Hand spam, RPC,
Mob, Name Changers, Room Mods, Raid, VFX testing, the ID hub, and the
existing soundboard buttons (mp3 asset-bundle sounds) and mic fix.

## Verification

- `npm run check` type checks `ac.ts` (noEmit). GitHub Actions runs it on
  every push (`.github/workflows/typecheck.yml`).
- Nothing here is verified in game from this side — class/method names are
  the ones `ac.ts` already uses, and every new block is inside try/catch so
  a miss logs instead of crashing.
