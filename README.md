# AC Root Menu — merged into fridaimgui-1.ts

`fridaimgui-1.ts` is now the single Frida script: the imgui menu framework
(Crimson theme, tabs, wrist/floating anchoring, plugins) plus the Animal
Company mod suite from `ac.ts`, rewritten on top of it.

`ac.ts` is left untouched — it is still the reference for the game's class
and method names, since the 26 MB `QuestDump.cs` could not be pulled from
gofile (API returns `error-notPremium`; the page preview only shows the
first 1 MB).

## What's in fridaimgui-1.ts

- AC core: `AnimalCompany` assembly, `PrefabGenerator`, `NetPlayer`,
  `GrabbableObject`, `GorillaLocomotion`, `PlayerController`, input via
  `UnityEngine.XR.InputDevices` with an OVR fallback.
- Spawning (fixed, one path): `spawnItem` resolves the item prefab name in
  every form the game accepts, uses the typed 5-arg `SpawnItem` overload,
  the 4-arg fallback and both string overloads; `netSpawn` spawns world
  prefabs through the Fusion prefab table; `spawnMobAt` spawns `MobID` +
  `SpawnMob` with the validator bypassed; `platform` is now implemented
  (the old one threw "Function not implemented"); hue/sat/scale look is
  queued and applied a frame or two later when the GBO exists; a per-frame
  spawn budget stops floods.
- Random or fixed hue / saturation / scale (Looks tab) applied to every
  spawn.
- Tabs: Spawn, Mobs, Clones, Guns, RPC, Player, Movement, Looks, Visual,
  Soundboard, Info + the framework's Settings and Plugins.
- Flying: gravity off, constraints off, velocity driven and zeroed every
  frame (so you don't fall), trigger/left-trigger vertical hold, joystick
  fly. Free cam. Invisible (body collider parked, camera kept on your head,
  exact pose restored). Platforms, size changer, checkpoints, noclip,
  teleports.
- Guns: kill, fling, void, tp-to-me, grab, jelly, stinky, poor, rich,
  colour, lag, crash; whitelist, ESP / name tags (world-space text, names
  + distance + max distance), clones (ring / line / orbit / follow /
  clear).
- RPC tab: guard that blocks other players' teleports / buffs / colour /
  jelly via a self-call window (`selfRpc`).
- Soundboard (Soundboard tab): opens the folder
  `/sdcard/Android/data/woosterGames.animalCompany/files/sounds`,
  lists `*.wav`, decodes RIFF/WAVE (PCM 8/16/24/32 and float32, any
  channel count) to an AudioClip with `AudioClip.Create` + `SetData`, and
  plays it through the local Photon Voice recorder so everyone in the
  room hears it (server sided). The mic is restored when the clip ends or
  on Stop. A local 2D listener monitors it for you.

## Not verified

There is no terminal in the app, so the file has **not** been type-checked
or run. `package.json`, `tsconfig.check.json` and
`.github/workflows/typecheck.yml` are there so a push runs `tsc --noEmit`
on GitHub Actions.

Some game-side names are guessed with try/catch fallbacks (`_playerRigidBody`,
`get_attachedRigidbody`, `set_useGravity`/`get_constraints`, the recorder's
`set_SourceType`). If a toggle does nothing in game, that is the first thing
to check against a fresh dump.

Not ported from ac.ts: the name-changer list (all but two presets) and a few
one-off room/dupe buttons.
