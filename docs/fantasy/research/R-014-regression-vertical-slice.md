# R-014 — Regression, physical-time balance & vertical slice acceptance
Дата 2026-12-15. Статус: исследовательские тесты выполнены, критерии нового среза сформированы; новая игра не реализована.
## 1. Legacy regression
Источник: dev/v0.2 commit aaca9ef16d6a5ab0a1fd97b63d6c28ac0a2f5df3, blob e8a5e0a8a72d601876b82f828567f241e669f9dd. [Исходные результаты](../data/legacy-regression-isolate.json), [адаптер](R-014-isolate-adapter.js). Выполнены оригинальные тела 11 CJS suites с реальным makeGame и mock UI/Canvas, через адаптер require/fs/vm/assert в JS isolate. core.cjs helper, не отдельный тест. Все 11 прошли, 425805 вызовов assertion-адаптера (не столько независимых тест-кейсов). Не native Node.js, не браузер, не проверка фактического рендера. Первые два прогона sprites.cjs упали из-за отсутствия script-level function binding в адаптере (env.itemSprite); исправлена обработка отступов и весь suite повторно запущен. Игровые исходники и тесты не изменены. Ограничения deepEqual адаптера (plain objects/arrays/sets), vm эмулируется через eval и не является security boundary. Адаптер используется только для доверенного pinned source, не для пользовательских данных. Для M0 повторить в native Node >=18 каждый tests/*.cjs кроме helper, проверить offline file:// в реальном браузере. 
- balance.cjs: pass, 24914 assertion calls
- content.cjs: pass, 568 assertion calls
- dungeon.cjs: pass, 380228 assertion calls
- game.cjs: pass, 8061 assertion calls
- health.cjs: pass, 3075 assertion calls
- rooms.cjs: pass, 204 assertion calls
- run.cjs: pass, 4 assertion calls
- save.cjs: pass, 53 assertion calls
- secrets.cjs: pass, 17 assertion calls
- sprites.cjs: pass, 8557 assertion calls
- ui.cjs: pass, 124 assertion calls
Оба legacy маршрута выиграны существующим автоматическим агентом при seed1 (route1: 4 этажа, 1 HP, 34 kills, 158s; route2: 4 этажа, 3 HP, 36 kills, 146s). Это не win rate и не проверка нового контента. 6006 карт, 40 layouts, 2000 первых этажей в balance.cjs, 500 shops в health.cjs. Отдельно R-013 11 probes, их не смешивать с suite count.
## 2. Physical-time calibration
D0=1.08; nominal F0=.9/.23=3.913043/s, DPS0=4.226087. Дополнительная фактическая проба: 3600 ticks со стрельбой в стартовой комнате seed42, 235 событий reset cooldown, интервалы 15/16 ticks, state playing. Это соответствует nominal F0, не замер числа попаданий.
[Симулятор](R-014-physical-balance.cjs), [результаты](../data/physical-balance-results.json). Исполнены 6 конфигураций ×10000 seeds =60000 условных забегов, 21 проверка модели, четыре класса, 150 permanent, ресурсы TR/PT/RU, +2 кандидата в каждый комплект, вес1, cap2 attacking pets. Та же общая экономика R-011A. Предыдущие 200000 условных забегов сохраняются исторически; 60000 новых не реальные бои. 
Модель считает DPS в D0/сек, а HP в D0. Primary и pet rate умножены на F0; contact rate скорректирован; fixed DoT/ICD/echo/реакции остаются в физических секундах; area proxy scale скорректирован; RU-021 duration8s учитывает F0 и hit .75. Accuracy .50/.75/.90 героя, pet .75. Урон выбранных зелий ограничен временем, burst rune фиксирован в D0. Не полная физика: нет смертности, HP/маны, реального AI/коллизий, movement, полной очереди событий, всех эффектов и активов; ICD/uptime приближены. Результаты TTK не измерены в fantasy runtime. Числа для старой модели нельзя просто умножить/разделить на F0 из-за fixed time effects. Исторический R-011A скрипт не изменён. Standalone CLI сохранён, сама функция исполнена в JS isolate; CLI отдельно не запускался.
HP исходные 24/44/68/95/140 D0; кандидат 90/140/200/260/320 D0 (=97.2/151.2/216/280.8/345.6 actual HP), рассчитан для порядка 30/45/60/75/90s при 75% попаданий. Сравнение baseline vs tuned (IT016/031 +15%, IT032 +12%, IT025 2×.70). Все параметры экспериментальны.
| Scenario | TTK I p50 | II | III | IV | V | V p90 |
|---|---:|---:|---:|---:|---:|---:|
| hit50_base | 44.25 | 67.57 | 92.93 | 115.61 | 137.09 | 152.62 |
| hit50_tuned | 44.23 | 65.56 | 87.37 | 107.61 | 125.40 | 149.06 |
| hit75_base | 29.50 | 44.97 | 61.81 | 77.22 | 91.96 | 101.90 |
| hit75_tuned | 29.49 | 43.48 | 58.71 | 72.44 | 84.55 | 99.47 |
| hit90_base | 24.58 | 37.46 | 51.55 | 64.40 | 76.76 | 85.02 |
| hit90_tuned | 24.57 | 36.23 | 49.14 | 60.54 | 70.67 | 83.01 |
При 75% baseline прежние HP дают 7.83/14.04/20.93/28.10/40.04s; новые HP 29.50/44.97/61.81/77.22/91.96s. Tuned 29.49/43.48/58.71/72.44/84.55s. Hit50 финал 137.09s baseline /125.40 tuned, hit90 76.76/70.67s. Не вводить динамический HP scaling по точности или билду. Прототип тестирует rank1 20–45s typical, далее цель финал60–110s typical; при слабой точности дольше допустимо, сильный билд вправе пропускать фазы. Candidate HP90D0 первого босса является первым A/B для проверки, не автоматически утверждённая замена 24D0. Обычные враги также требуют пересчёта физического TTK; не умножать их HP вслепую. 
Среднее permanent 12.8024 и формы 24.85% во всех шести конфигурациях; сравнение с R-011A +2 (24.82%) не точное равенство из-за нового score выбора TR/PT/RU. Не использовать как фактический win rate. Area p99 на финале .75 baseline 10.2952 D0/s (2.63 DPS0), tuned 11.4728 (2.93 DPS0); не реальный AoE. Сравнить отдельные сильные билды, частоту фазовых skip, фактическое распределение HP loss.
## 3. Vertical slice scope
[Матрица](../data/vertical-slice-tests.json): 32 старых SC и 30 новых VT, всего 62 декларативных runtime сценария, 44 для среза и 18 later. Проверены 10 структурных условий (каталог ID, slice refs, set membership, counts), но сами fantasy runtime tests пока не выполнены. Не считать декларативные контракты исполняемыми тестами.
Срез: S01, C01/C02 (тролль-охотник/человек-маг), 16 постоянных (IT-001, IT-002, IT-003, IT-004, IT-011, IT-012, IT-013, IT-016, IT-021, IT-022, IT-023, IT-024, IT-025, IT-031, IT-041, IT-051), базовые PT001/002, EN01–04, RC01–03, BS001, SET01, один портал в тестовую область. 25 planned art registry entries плюс hero rigs, HUD/VFX. 150/238, 212/69, все регионы и тринкеты/переносимые зелья/руны — будущие стадии, не gate среза. 40 legacy layouts — кандидаты, нельзя объявлять геометрию будущего encounter безопасной без отдельных тестов.
## 4. Acceptance gates
M0: exact baseline available, native Node tests and real browser offline file://.
M1: отдельная ветка dev/fantasy-slice от pinned dev/v0.2 (не создана), legacy save preserved, versioned stable IDs and map adapter. VT01–04,18.
M2: core + combat + HP/mana, 60Hz, frozen AttackSpec, pet independent, no second nerf, source budgets; VT07–12, SC01–22 по мере реализации.
M3: 16 items, unique offers/reservations, cap3 first region, set, fire/cold, resource/loot; VT05–09,17, all applicable SC.
M4: actual S01 four enemies/3 compositions/boss/portal; VT03,13–16,22. No immunity/culling/mandatory item. 
M5: art/HUD, offline file://, actual browser visual snapshots, accessibility; VT19–21, all 44 slice tests executed, native regression and no unexplained failures. Required data & assets runtime-ready. Record engine commit, content version, seed, inputs, logs, TTK, HP lost, FPS, failure reproduction. Test both classes and multiple ordinary runs, minimum candidate 30 seeds/class with actual AI test agent; manual playtest remains separate. No fake win rate, do not tune based on a single seed. 
M6: only after M5 enable first full route (44 ordinary,15 bosses), then expanded TR/PT/RU, 150 permanent and remaining regions; all 18 later scenarios plus new content-specific fixtures and calibration. 
Release-blockers: broken graph/secret/boss dead end, crash or corrupted save, duplicate reward, infinite proc, cap bypass, invisible hazard, inaccessible base attack, broken input, missing required assets, offline dependency, unreviewed IP. Failed P0 blocks acceptance; P1 later content disabled until validated. Timing target miss requires documented tuning, not hidden scaling. Manual review required before main merge.
## 5. Requirements
TST-01 native legacy regression at pinned commit; TST-02 reproducible model and cadence; TST-03 structured 44 slice +18 later acceptance vectors; TST-04 actual geometry and safety; TST-05 real browser/offline and visual regression; TST-06 no silent failures, immutable release evidence; TST-07 measure actual TTK/HP and resource survival; TST-08 staged release and rollback. 
## 6. Decisions and blockers
HP candidate, new set membership +2, accuracy bands and minimum 30 seeds/class are proposals. Existing catalogs and game unchanged; fantasy test vectors not executed. Native Node and browser not available in this audit, must run before M0/M5 gates; adapter pass alone insufficient. No new code branch created. Next R-015: name, licensing, IP and publication readiness, then implementation only when authorized.
