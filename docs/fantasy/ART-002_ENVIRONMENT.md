# ART-002 · Environment art direction and modular source sheets
16.12.2026 · User approved the four new panoramic visual references as artistic direction. Three modular source sheets generated, awaiting separate asset and in-game acceptance. Do not treat this as approval to replace C07 hero, enemy models, or prior approved animations. TECH 0.6.0 unchanged.

Art direction: stylized hand-painted dimensional fantasy, natural green forests, warm stone, blue roofs, restrained saturated magical accents, strong coherent lighting, readable silhouettes. Reduce scattered purple flowers, high-frequency texture and visual clutter. Preserve broad calm playable surfaces; concentrate decoration in intentional clusters. Canvas 2D itself does not impose this noise; art composition, resolution, scaling and filtering matter. Match top-down three-quarter in-game camera and character scale, not panoramic perspective.

Actual source images permanently stored in [ART-002 Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). GitHub currently contains this manifest and plan, not PNG bytes. Transfer original PNGs (without recompression) when file-to-Git access is available. 
| File | Library ID | Status |
|---|---|---|
| capital-concept.png | libfile_029678d8c7888191b1592eed19f8527b | approved art direction |
| city-gate-concept.png | libfile_1aff81284bc08191b49d8bd7ca40ef0a | approved art direction |
| forest-concept.png | libfile_8aa9519524a88191b19e4b81c563d163 | approved art direction |
| world-concept.png | libfile_d67dc3b6014c81918dc3c9b385a43d80 | approved art direction |
| dungeon-and-landscape-sheet.png | libfile_2200ec1448488191a60aa2fb78729d63 | source draft |
| city-modules-sheet.png | libfile_2035c7c8521081919a4d8b67dfd21b9c | source draft |
| forest-and-farms-sheet.png | libfile_3ca2b169b1188191a7bf2b9934849f04 | source draft |
| world-user-sketch.webp | libfile_714bd056b38c8191b092c3908d32f321 | user world topology reference |

Next art pipeline: extract or independently render isolated RGBA modules, verify alpha/no dark background, common projection/light direction and ground-contact pivot; keep seamless ground surfaces separate from objects. Define metadata (asset id, rect, feet anchor, footprint, occlusion, layer, collision, allowed rotations, source). Prioritize 24 reusable modules: grass, earth path, cobbles, wheat; straight cliff, cliff corner, river, bank; stone bridge, timber bridge, staircase, city wall; wall tower, gate, house, forge, tavern, market; oak, fir, boulder, bush, lamp, dungeon entrance. Source sheets are not production-ready sprite atlases, do not insert entire illustrations as terrain or crop with visible backing. Use own original heraldry rather than copying Warcraft. Keep previous S01 intact and new set separate. Compare visual composition next to approved hero at actual game size, verify walkability/occlusion and performance. Prioritize a small functional city-to-region-to-dungeon vertical slice over an exhaustive asset library. Fields have wheat, hay, farms and eventually birds, boars and harvesting constructs; different regions can share mechanics but distinct art and enemy pools. World sketch depicts multiple physical entrances to dungeons; future additional capitals can reuse city systems with distinct art. Flight unlock via future progression quest. No new code or tests in this art documentation commit.


## ART-002.1 · 16.12.2026
Первая партия окружения: 113 PNG, три Phaser atlas pages, четыре 4-кадровые VFX последовательности, шесть проверенных повторяемых тайлов, исходники/preview/QA. Художественное направление утверждено; техническая интеграция и визуальная приёмка отдельных ассетов предстоят. [Инструкция и статус](../../migration/art/ART-002.1/README.md) · [Фактический ZIP в постоянной Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). PNG/ZIP ещё не в GitHub, скрипт и манифест сохранены; Work должен перенести байты. TECH 0.6.0, C07, S01 и исходный баланс неизменны. Следующий этап — городской/лесной вертикальный срез с ART-002.1, ручная коллизия/слои/масштаб, чистые основы огня и воды, проверка и закрытая публикация.