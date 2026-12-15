# Продолжение
Ветка dev/fantasy-slice. Начать с PROGRESS, BLOCKERS, BACKLOG и SESSION. Восстановление V5.6.3 из [архива](https://chatgpt.com/library?file_id=libfile_382a6df42a188191bcd0c43432ef5fb9&account_id=personal), SHA256 5271dd695c9addf9a750a29ed4dff3d23882514364571350989961a842063aec. После BASE собирать из GitHub. Базовые ветки не менять. Далее A01–A14.
Сборка V5.6.3 — python3 fantasy/tools/build.py → fantasy/dist/preview.html. Запускать тесты из dist. Для test_actions_v560.py задать ROGUE_BASELINE_DIR на распакованную V5.5.6. Состояние M0 см. BLOCKERS.
Повтор тестов без браузера — fantasy/tests/offline.py и canvas.cjs копируются сборщиком в dist, запускать оттуда.
V5.6.4 — node fantasy/tools/pack.cjs при переэкспорте, python3 fantasy/tools/build.py и node fantasy/dist/en02.cjs. Далее общая система противников B и EN04.
V5.7.0. Добавлять тип через Encounters.define и register, UI через arena.html. Проверить group.cjs после каждой смены FX. Следом C01–C19.
V5.8.0. Сборка также выдаёт spider и mixed. Следующий шаг D — P02 с фиксацией направления, остановкой у стены и одним токеном по R-009. Проверить C19 в браузере при его доступности.
V5.9.0. Добавлены tools/pack-actors.cjs, tests/en01.cjs и автономные boar, trail. Дальше EN03, линии видимости и RC03.
V5.9.1. Добавлены tools/arrow.cjs, tests/en03.cjs, archer и ambush. Дальше E и F по ART-001 v3. Преграды передаются через room.blocks.
V5.10.0. Для экспорта S01 — node fantasy/tools/terrain.cjs. После сборки запускать node fantasy/dist/heath.cjs. Следом F10–20, тестовый маршрут из трёх комнат. Это лаборатория C07, не K.
V5.10.1 · python3 fantasy/tools/regress.py. Повтор по seed 2093922135. Дальше G, список scope.itemIds. Восстановление по GitHub, теги приёмки не ставить.
V5.11.0 · node fantasy/tools/items.cjs для экспорта. Далее R-005C по источникам, затем BS001, не менять V5.5.6.
V5.11.1 · Далее H01–21. Для награды использовать Spoils.open и источник boss только после очистки. Урона от исчезнувшего босса не оставлять.

2026-12-15 · META-001 — пользовательская концепция постоянного хаба, открытий, крафта, профессий, визуальной коллекции и меню героя записана в BACKLOG.md (коммит 14216e5e86941869fb42f139c1a9cb19eecf2401). Только идеи для последующего обсуждения, не менять текущий порядок H–K и не реализовывать без поручения.
