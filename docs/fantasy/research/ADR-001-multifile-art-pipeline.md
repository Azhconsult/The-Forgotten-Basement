# ADR-001 — Многофайловая архитектура и производство 2D-графики
Дата: 2026-12-15. Статус: пользователь одобрил отказ от обязательного единственного HTML-файла и раздельное хранение логики/графики. Конкретный инструментарий, структура ниже и размеры — проектные предложения, подлежащие проверке на срезе. Игровая реализация не начата.

## Решение
Требование legacy и прежних R-013/014/015 об одном автономном index.html больше не является ограничением будущей версии. HTML — точка входа веб-клиента, а не контейнер всех исходников и изображений. Исходный legacy артефакт dev/v0.2 сохраняется неизменным. Не менять main или dev/v0.2; внедрять в будущей отдельной ветке. Обновить AGENTS и критерии ARC-13, VT21, TST-05, REL-05 при консолидации ТЗ, не переписывать исторические отчёты. Скачиваемая версия — каталог/ZIP или desktop package, офлайн-режим остаётся целью без обязательства двойного щелчка по raw HTML; проверять локальный запуск и отсутствие обращения к внешней сети. ES modules/fetch через file:// не гарантированы; для development рекомендован локальный HTTP сервер, для скачиваемой версии локально упакованные ресурсы или desktop launcher после проверки. Не навязывать установку npm/сборщика или переход на новый движок до spike.

## Предлагаемая структура
```
index.html
src/
  core/           # fixed step, RNG, events, IDs
  world/          # topology, rooms, routes
  combat/         # AttackSpec, projectiles, damage, statuses
  inventory/      # items, equipment, trinkets, consumables, loot
  encounters/     # AI, waves, bosses
  persistence/    # run and meta saves
  render/         # renderer interface, camera, animation, lighting
  ui/             # HUD, menus, input
data/             # typed supported content, separate from research drafts
assets/
  source/         # editable art, layered files, master palettes
  export/
    characters/
    equipment/
    items/
    enemies/
    bosses/
    projectiles/
    effects/
    regions/
    ui/
  manifest.json   # IDs, atlas rects, anchors, timings, hashes and readiness
tools/            # atlas export, validation, build, preview
tests/
dist/             # generated distributable, not source of truth
docs/
```
Art source and runtime PNG+JSON atlas exports separated. Do not copy all source files to distribution. Store binary assets with appropriate versioning/large-file strategy when measured; no mandatory Git LFS yet. Renderer interface isolates simulation from Canvas 2D / future WebGL. Use Canvas initially; move only if real rendering benchmark or needed effect justifies change. No physics/AI dependent on rendering frames.

## Draw vs code
Draw manually or with approved assisted workflow: hero body/head and poses, enemy/boss identity and key frames, visible equipment layers, weapon profiles, item icons and ground appearance where useful, tiles/props, portals and unique spell silhouettes, authored hit/impact/particle sprites. Code selects frames and directions; positions, movement, collision, sorting, animation timing, procedural room generation, tracks trajectories and emission, composites layers and elemental VFX, lights/shadows/particles, applies damage/status. Static icons can be reused on ground with pedestal/shadow; no mandatory three independent paintings for every one of 378 items. Rings and invisible passives may need icon only. Boss signature animations, legendary effects and explicit synergy overrides can have bespoke assets. 
Standard reusable layer pipeline: rig anchors per direction/frame (head, hands, feet, muzzle, cape); base body/head → appropriate equipment → weapon → form overlay; Y-sort by feet. Animation state idle/move/attack/windup/hurt/death; simulation event release/hit authoritative. Build attack visuals from shape + emission + motion + trail + element + impact, explicit compatibility and overrides for signature attacks. Do not render every possible item combination manually; no extra gameplay events created by rendering. 
Tiles: grid-based room layout uses reusable floors, walls, corners, door frames, obstacles, props, layered decorations, light. Authored regional landmark scenes and room variants add visual identity without changing topology. Collision/telegraph boundaries remain explicit.
 
## Art pipeline
1. Define style key, fixed world coordinates, palette, silhouette, scale and reference room.
2. Create layered editable master and transparent pixel-art frames (e.g. Aseprite or compatible editor); original and exported assets keep provenance.
3. Export PNG sprite sheet/texture atlas and metadata JSON with stable asset IDs, frame rectangles, duration, direction, pivots, anchors, animation names. No manually hard-coded image path per effect.
4. Validate missing IDs, duplicate IDs, size/rect bounds, compatible anchors, transparency, animation completeness, source hashes and rights; optional development placeholders, mandatory release readiness.
5. Preview character in 4 directions with representative crown, armor, bow/staff, flame/frost/projectile and impact, then stress test mixed attacks in representative room. 
6. Load assets by manifest; preload common/UI/current region, lazy-load next region before transition, release unnecessary decoded atlases when safe; no external CDN. Benchmark cold load, frame time, peak decoded memory and stutter before committing final sizes. 2048x2048 RGBA atlas decoded ~16 MiB regardless PNG size; actual memory may be higher with renderer copies. 
Candidate art tiers: R-012 640x360 output reference / tile16 / hero frame48 / icon24; experiment higher-resolution 1280x720 art render with tile32 and equivalent physical proportions, plus candidate hero frame64/96, icon32, boss128/192/256 as appropriate. 960x540 alternative only if pixel scaling/proportions verified. Keep gameplay coordinates independent: doubling tile pixels does not halve room capacity or change collision/speeds. Compare same scene and actual visible silhouette, not blank frame canvas. Prefer nearest-neighbor and controlled pixel grid; no automatic upscaling presented as extra drawn detail. Do not approve final resolution or art tool until comparison. 
Initial slice scope unchanged: S01, 2 heroes, 16 permanent, 2 base resources, 4 mobs, BS001, SET01, portal. Create one representative art-ready scene and asset preview first; full planned registry later 753 top-level entries (563 existing +140 item icons +50 trial guardians), excluding hero/gear/VFX/UI layers, not a count of individual art files.

## Acceptance addenda
ADR-01: legacy stays intact; source logic/content/art separated and downloadable build is reproducible.
ADR-02: new icon/skin can be registered by manifest without modifying combat engine.
ADR-03: visual composition for crown/weapon/shape+element, no hitbox or attack cadence change.
ADR-04: animation tracks and attack event sync verified in four directions.
ADR-05: same playable room compared at two art densities, readability and performance recorded; final art scale approved separately.
ADR-06: actual offline distributable (local resources only) and local dev launch documented; browser compatibility and save isolation verified.
ADR-07: missing required assets/provenance fail validation, no unreviewed content automatically enabled.
ADR-08: no obligation to produce all 378/129 assets before slice; staged art and gameplay readiness.
No actual folders of runtime source, art, or builds created by this decision. No tool purchase or engine migration authorized. Consolidate this ADR into TZ 1.0, update superseded single-file requirements explicitly.
