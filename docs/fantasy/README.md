# The Forgotten Basement — Fantasy Research

Исследовательский реестр действующей рабочей ветки; сведения о проектировании, а не поручения на реализацию. [Тематический индекс](KNOWLEDGE_INDEX.md). Техническое имя сохраняется. Русскоязычная документация. Дата начала 2026-12-14.

- [R-001 — фундамент: Warcraft Classic и Isaac](research/R-001-foundations.md) — выполнен первичный обзор, гипотезы и ссылки.
- [R-002 — World Atlas](research/R-002-world-atlas.md) — 25 регионов, шесть маршрутов, условия открытия, 12 требований ATL.
- [R-003 — Character Codex](research/R-003-character-codex.md) — восемь классов, восемь рас-кандидатов, стартовые профили, формулы, 15 требований CHR.
- [R-004 — Weapon & Equipment System](research/R-004-weapon-equipment.md) — десять типов оружия, смена профиля, зачарования, визуальные слои, 16 требований WPN/EQV.
- [R-005 — Item Database & Economy](research/R-005-items-economy.md) — пулы, редкость, бюджет наград, 15 требований ITM/ECO.
- [Каталог предметов JSON](data/items-draft.json) — исторические 66 кандидатов, 16 для среза; сохранён для R-011.
- [R-005A — Item Expansion, Trinkets & Consumables](research/R-005A-item-expansion-trinkets-consumables.md) — 150 постоянных предметов, 40 тринкетов, 24 зелья, 24 одноразовые руны; 14 требований.
- [Манифест 238 типов](data/catalog-manifest.json), [84 дополнительных постоянных](data/items-expansion-draft.json), [тринкеты и расходники](data/trinkets-consumables-draft.json) — проектные данные, не runtime.
- [R-006 — Magic & Elemental System](research/R-006-magic-elemental.md) — шесть стихий, четыре школы, девять статусов, восемь реакций, мана и 18 требований MAG/MAN.
- [Реестр магии JSON](data/magic-draft.json) — проектные параметры статусов, реакций, маны и связи предметов; не runtime.
- [R-007 — Synergy Bible](research/R-007-synergy-bible.md) — конвейер атак, области действия эффектов, ограничения каскадов, 18 требований SYN.
- [Сценарии синергий JSON](data/synergy-cases.json) — 32 декларативных тест-вектора (22 среза, 10 расширения), не исполнены.
- [R-008 — Sets & Transformations](research/R-008-sets-transformations.md) — девять комплектов, пороги 2/3, визуал, экономика и 15 требований SET.
- [Реестр комплектов JSON](data/sets-draft.json) — девять форм, 43 членства, один комплект среза; проектные данные.
- [R-009 — Bestiary & Enemy AI](research/R-009-bestiary-enemy-ai.md) — первый маршрут, 10 паттернов, бюджеты комнат, 16 требований ENM.
- [R-009A — Bestiary Expansion](research/R-009A-bestiary-expansion.md) — все 25 регионов, вариативность повторных забегов, 10 дополнительных требований ENM.
- [Бестиарий JSON](data/bestiary-draft.json) — 212 местных типов, 15 паттернов, 268 составов, 10 связей гостей; проектные данные.
- [R-010 — Boss Codex](research/R-010-boss-codex.md) — региональные пулы, фазы, финалы, мини-боссы и 16 требований BST.
- [Каталог боссов JSON](data/bosses-draft.json) — 69 основных боссов, 10 мини-боссов, 16 паттернов, 25 паспортов арен; проектные данные.
- [R-011 — Mathematical Balance](research/R-011-mathematical-balance.md) — 80 000 условных забегов, 9000 последовательностей комнат, выводы и 10 требований BAL.
- [Симулятор JS](research/R-011-simulate.cjs) и [результаты JSON](data/balance-results.json) — воспроизводимая абстрактная модель с SHA входов, не playtest.
- [R-011A — Expanded Balance](research/R-011A-expanded-balance.md) — 120 000 условных забегов после расширения до 238 типов; 18/18 и 28/28 проверок модели, рекомендации комплектов.
- [Модель](research/R-011A-simulate.cjs), [результаты](data/balance-expansion-results.json), [чувствительность комплектов](research/R-011A-set-sensitivity.cjs), [результаты чувствительности](data/balance-set-sensitivity.json) — исходные SHA, воспроизводимые расчёты; не playtest.
- [R-012 — Art Bible](research/R-012-art-bible.md) — визуальная система, 25 палитр, производство и 16 требований ART.
- [Реестр графики JSON](data/art-direction-draft.json) — 563 плановых assetId, палитры и параметры; без готовых ассетов.
- [R-013 — Engine Audit](research/R-013-engine-audit.md) — аудит актуального dev/v0.2, карта кода, физический DPS, 16 требований ARC, M0…M6.
- [Пробы движка](research/R-013-engine-probes.cjs) и [результаты](data/engine-audit-results.json) — 11 фактических JS-проверок, 6006 карт и исторический seed; не полный suite/браузер.
- [R-014 — Regression & Vertical Slice](research/R-014-regression-vertical-slice.md) — 11/11 legacy suites через JS adapter, 60000 физических симуляций, 62 сценария приёмки.
- [Регрессия](data/legacy-regression-isolate.json), [физическая модель](research/R-014-physical-balance.cjs), [результаты](data/physical-balance-results.json), [матрица тестов](data/vertical-slice-tests.json) — fantasy runtime и native Node/browser ещё не проверены.
- [R-005B — Room Loot & Quality](research/R-005B-room-loot-quality.md) — 238 типов по источникам и Q, 39 rank rows, 50 trial guardians, 50 000 условных забегов, 14 LUT требований.
- [Матрицы и классификация](data/room-loot-quality-draft.json), [испытания](data/trial-encounters-draft.json), [план расширения до 378](data/room-pool-expansion-plan.json), [симулятор](research/R-005B-simulate.cjs), [результаты](data/room-loot-simulation-results.json) — проектные данные, новые 140 вещей ещё не созданы.
- [R-005C — Room Pool Expansion](research/R-005C-room-pool-expansion.md) — 100 новых permanent,40 TR; 378 типов, 80000 условных забегов, set sensitivity.
- [Новые записи](data/room-pool-expansion-items.json), [полный overlay](data/room-loot-quality-expanded.json), [симулятор](research/R-005C-simulate.cjs), [результаты](data/room-loot-expanded-results.json), [set simulator](research/R-005C-set-sensitivity.cjs), [set results](data/room-loot-expanded-set-sensitivity.json).
- [IDEA-001 — Открываемые находки](research/IDEA-001-item-unlocks.md) — отложенная идея пользователя, без утверждения вероятностей/ID.
- [R-015 — IP & Release](research/R-015-ip-release.md) — предварительный скрининг названий, права, лицензии, площадки и 8 release gates.
- [Реестр готовности к публикации](data/release-readiness-draft.json) — проектные решения и открытые проверки; все gates pending.
- [ADR-001 — Многофайловая архитектура и 2D art pipeline](research/ADR-001-multifile-art-pipeline.md) — решение пользователя об отказе от одного HTML, предлагаемый процесс разработки графики.
- [GDD / ТЗ 0.15.1](GDD-TZ-draft.md) — завершённый исследовательский черновик, не консолидированное ТЗ 1.0.

## Реестр исследования
| ID | Направление | Статус |
|---|---|---|
| R-001 | Общий сравнительный обзор двух референсов | Первый цикл выполнен |
| R-002 | Атлас мира: зоны, сюжет, маршруты и финалы | Исследовательский цикл выполнен |
| R-003 | Классы, расы, специализации | Исследовательский цикл выполнен |
| R-004 | Оружие, формы атак, визуальные слои | Исследовательский цикл выполнен |
| R-005 | Предметы и пулы, редкость, экономика | R-005A/B/C: 378 типов, ранги/комнаты, симуляция |
| R-006 | Стихии, мана, активы и статусы | Исследовательский цикл выполнен |
| R-007 | Синергии, порядок, конфликты, рекурсивные события | Исследовательский цикл выполнен |
| R-008 | Комплекты и трансформации | Исследовательский цикл выполнен |
| R-009 | Бестиарий и паттерны поведения | Выполнен, расширен R-009A до 25 регионов |
| R-010 | Боссы и фазы боя | Исследовательский цикл выполнен |
| R-011 | Математический баланс и симуляция | Расширен R-011A: 120 000 условных забегов, playtest впереди |
| R-012 | Арт-библия, ассеты, анимация | Проектный стандарт выполнен, производство впереди |
| R-013 | Аудит движка и техническая архитектура | Статический аудит и JS-пробы выполнены |
| R-014 | Регрессионные тесты и вертикальный срез | Legacy JS-регрессия и модель выполнены; критерии среза готовы |
| R-015 | Название, лицензии, IP и подготовка к публикации | Исследование выполнено, юридическая и релизная приёмка впереди |

Каждый цикл: источники с версией/датой, наблюдения, собственные выводы, требования с ID и критериями приёмки, открытые вопросы, обновление GDD. Числа и имена без утверждения остаются гипотезами. Не менять main и игровую реализацию в рамках исследования. Не копировать чужие ассеты или каталоги. Не считать текущий код проверенным до аудита.

**Следующий этап:** консолидация всех 15 циклов и дополнений R-005A/B/C, R-009A, R-011A, IDEA-001 в единое ТЗ 1.0 draft и план реализации. Исследовательский статус 15/15 не означает готовность игры.
