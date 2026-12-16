## TECH 0.9 · 08 · Регрессия двух маршрутов в Chromium · 16.12.2026

Проверены физический проход W в открытые ворота, E у зачищенного сада, повтор R после смерти, все десять переходов через E и возврат, E после смерти и запрет повторного входа. Для ускорения тест помещает героя у входов, переносит на арену и обнуляет HP босса. Визуально проверены ловушки, арены, лестница, дупло и порталы. Бой целиком вручную не проходили. Дальше баланс доходов и предметов, отличия комнат сада. [План](CAMPAIGN_09.md). База ff1fb518.

## TECH 0.9 · 07 · Общий пул и восемь стартовых классов · 16.12.2026

13 реликвий с эффектами IT-101–113, сброс резерва наград на новом этаже. Выбор класса в C, человек и тролль с разным стартом. Это боевые профили, отдельные деревья навыков и новые модели рас пока не готовы. TypeScript, 71 тест и контрольные комнаты в Chromium прошли. Дальше проверка кампаний через входы мира. [План](CAMPAIGN_09.md). База 418a493a.

## TECH 0.9 · 06 · ловушки и биомы · 16.12.2026

Плиты с предупреждением до удара, отключение после зачистки. Отдельная палитра каждого этажа. Деревянные ограды и листва сада. Пройдены 70 проверок и tsc. Далее предметы, классы и проверка в браузере. [План](CAMPAIGN_09.md). База 2f84a9a9.

## TECH 0.9 · 05 · десять боссов и чемпионские варианты · 16.12.2026

Веса 40/27/18/11/4. Проверены 20 000 выборов и по 30 сочетаний на регион. Финал кроны фиксирован. Новые боссы используют общие фазы, анимация пока упрощена. Добавлены лестница и дупло. 6 тестов прошли. Далее ловушки, интерьер, вещи. [План](CAMPAIGN_09.md). База 2684e6fc.

## TECH 0.9 · 04 · состав этажей, спавн и контакт · 16.12.2026

Гнездо делится на двух бегунов, мошки, птицы, крысы, надзиратели. Страж наносит урон касанием и вызывает преследователей. Темп в кампании 3,15 вместо 3,9. Исправлен повторный урон тому, кто появился при взрыве. 5 тестов кампании прошли. Далее боссы, ловушки и интерьер. [План](CAMPAIGN_09.md). База 7a6d9abd.

## TECH 0.9 · 03 · сад, пять этажей, экономика и воскрешение · 16.12.2026

Исправлен запрет !qa. В мире есть 2×5 карт, переход после победы, X у портала завершает раньше. Отдельная касса с нуля, вынос min(остаток, floor(доход/4)). R новый забег, E снаружи на 60 с. 4 теста прошли. Дальше тематические противники, ловушки и боссы. Старые одиночные стенды сохраняют свои стартовые условия. [План](CAMPAIGN_09.md). База 805c9fc1.

## TECH 0.9 · 02 · сундуки и редкая добыча · 16.12.2026

Замок, четыре кадра, один ключ, разлёт и 6% на отдельный пул. Если ключа нет, в комнате испытания доступны две волны. 16 тестов и tsc прошли. Далее вход в сад, экономика и смерть. [План](CAMPAIGN_09.md). База e556411b.

## TECH 0.9 · 01 · атласы, HUD, лавка и портал · 16.12.2026

Отсечены чужие фрагменты на спрайтах, декор отодвинут от стен. Цена и монета вместо плашек. Новые иконки экипировки и портал. tsc прошёл, атласы просмотрены. Дальше сундуки и вход в сад. [План](CAMPAIGN_09.md). База 907e338e.

## TECH 0.9 · 00 · WIP · план двух экспедиций · 16.12.2026

Изучены исследования. Вход сада блокирует условие !qa в main.ts. Далее 01–02 из PRISON_083. [План](CAMPAIGN_09.md). База 224a09b7.

## TECH 0.8.3 · 00 · WIP · замечания игрока · 16.12.2026

Зафиксированы девять снимков по содержанию. Приняты бомба и взрыв. Продолжить с 01. [Чек-лист](PRISON_083.md). База 6c3cda07.

## TECH 0.8.2 · Грибная тюрьма · AWAITING_USER_REVIEW · 16.12.2026

[Замечания и результаты](PRISON_082.md). Первая реализация по обратной связи к 028c66e. Ровные стены, решётки, проломы, интерьер трёх комнат, атласы, Страж грибницы, два новых противника, инерция и C07 в городе. Демо dist/Prison.html с клавишами 1–6 при GUARDIAN_DEMO=1 npm run build. Следом приёмка вида, баланс спор и движения, адаптация городских слоёв на C07, дополнительные фазы босса. Закрытая публикация не обновлялась.

## TECH 0.8.1 · Корневой Страж · AWAITING_USER_REVIEW · 16.12.2026

База 50b4179e. Пробный баланс 46 → 138 HP. На seed 9979 со стартовыми параметрами неподвижный огонь с запада давал победу за 15 с, теперь герой проигрывает. С уклонениями в тесте на 60 Гц переход на 30,4 с, победа на 67,4 с. Время живого боя зависит от движения и предметов. Попадания не сбивают позу замаха, полоса показывает подготовку, разметка рывка учитывает границы. Эталонные атласы сохранены.

56 проверок прошли локально с подготовленными ресурсами. Для повтора после npm ci выполнить GUARDIAN_DEMO=1 npm run build, node --test migration/tests/*.test.mjs migration/art/dungeon-003/guardian/*.test.mjs и BROWSER_PATH=/path/to/chromium node migration/tests/guardian-demo.mjs. dist/Guardian.html открывает арену, R повторяет бой. dist/Forgotten.html открывает город. В Chromium проверены перезапуск, три предупреждения и 100 переходов (13 объектов, 99 текстур). Сайт остаётся на 0.8.0. Далее ручная проверка баланса с разной экипировкой, плавности смерти и читаемости ворот.

## DUNGEON-003 v2 · TECH 0.8.0 · публикация и проверка маршрута · AWAITING_USER_REVIEW · 16.12.2026

На закрытом сайте активна версия 4, игра 0.8.0 (5e876b83), откат 0.7.0 сохранён. CI 49836716505 прошёл. Маршрут 9979 завершён у тюрьмы. Протокол и кадры в migration/reports/prison-080. Далее приёмка пользователем, проверка короткого боя при стрельбе по прямой и плавности циклов Стража.

## TECH 0.8.0 — интеграция тюрьмы и регрессионные проверки · WIP · 16.12.2026

База 53a31491 CI 49835772625 success. Локально tsc и 55 тестов, 96 переходов без роста числа объектов и текстур, кеш портов до изменения геометрии, сброс подтверждения при уходе. Браузерный маршрут seed 9979 в работе. Человек и тролль в городе, в бою C07. Не считать принятой или опубликованной до завершения проверок.

## DUNGEON-003.29–36 — арена, Страж, награда и добровольный выход · WIP · 16.12.2026

64 кадра в двух атласах, дополнительные шаги, рывок и hurt. Арена с печатью и двумя огнями, 46 HP, 2 фазы, 4 атаки. 55 тестов локально включая бой обычными снарядами, 90 тиков гибели, возврат, одну награду, подтверждение выхода. Canvas: атаки, портал. Короткие циклы и длительность боя требуют доработки и приёмки. Далее сквозной QA и производительность.

## DUNGEON-003.28 — исходники Корневого Стража и правила арены · WIP · 16.12.2026

Восстановлены материалы BOSS-001 из исходного архива. Проверены SHA, 11/11 чистых тестов. Страж охраняет тюремную печать, две фазы и четыре атаки. 32 позы, циклы не завершены. Далее 29–36.

## DUNGEON-003.27 — карта составных помещений · WIP · 16.12.2026

Tab масштаб, F8 только в replay без записи в кошелёк. Контрольный seed, Canvas увеличенной карты и 14 локальных тестов. Далее Страж.

## DUNGEON-003.26 — добровольное испытание · WIP · 16.12.2026

Волны 4/6 с паузой 90 тиков. Проверен сундук, отмена и повторный вход. 14 локальных тестов, визуально пьедестал, гибель мобов в unit fixture. Далее миникарта.

## DUNGEON-003.23–25 — тайники и Алый ключ · WIP · 16.12.2026

Проверены оба вида стен до и после 69 тиков, взаимные связи, расход ключа только на via и сохранение тупика босса. 9 тестов Expedition, визуальная проверка трёх комнат. Далее испытание и карта.

## DUNGEON-003.21–22 — сокровищница, лавка и святилище · WIP · 16.12.2026

Сохранён исходный пул сокровищницы. 3 предложения с фиксированными ценами, временный выбор одного из двух пассивных даров (можно уйти). tsc и 12 тестов, проверены изображения лавки и постамента. Далее 23–25.

## DUNGEON-003.20a — скрытый вход в Старом городе · WIP · 16.12.2026

Мирон, 3 монеты, до трёх бомб. Ворота 2015/1369, проход только физически. Обычный лес закрыт для тюрьмы, replay сохранён. Уточнён запас пути у препятствий. CI 49816211343 и 49816692499 требовали открытия всех дверей после боя. travel теперь проверяет закрытую сокровищницу и открытие всех остальных. 40 локальных тестов, tsc, Vite offline и browser: 96 переходов, профиль, лес, город. Отдельно prison-browser: с нуля через карту к Мирону и воротам, E, Q, W, reload, второй вход, без телепорта. Пройдены. Далее 21–27.

## DUNGEON-003.20 — общая сумка и журнал выдачи · 16.12.2026 · WIP

Городской guild v1 — источник монет, уникальных реликвий и квитанций активного забега. В коллекцию IndexedDB идёт копия по событию. Победа, уход, смерть и reload сохраняют уже подобранное, сбрасывают временный билд, ключи, заряды и остатки. Проверены 34 теста, tsc, браузерный fixture с повторной квитанцией и reload: 23 монеты, одно Око. При загрузке Vite отмечены ошибки blob URL в headless, сверить production. Далее вход.

## DUNGEON-003.19 — разрушаемые препятствия и исправление проверки дверей · 16.12.2026 · WIP

CI 49815754989 обнаружил отсутствие layout у двух старых тестов doorStates. Исправлен адаптер без изменений тестов. 33/33 локально, tsc, визуально Chromium до/после ключа и Canvas после разрушения. Подключены попадания снарядов в пни/корни, взрыв, удаление коллизии и остатки. Далее 20.

## DUNGEON-003.18 — замок сокровищницы на обеих сторонах · 16.12.2026 · WIP

Физическая решётка и E у порта. 10 локальных тестов, tsc, проверены изображения до и после отпирания на 2093922135. 15 и 16 CI jobs success. Далее разрушаемые объекты.

## DUNGEON-003.17 — фитиль, взрыв и реальные тайники · 16.12.2026 · WIP

Q в подземелье, Shift для рывка. Убраны B/V. 69 тиков, 88 px, 8 зарядов. До взрыва смена комнаты задерживается. TypeScript и 9 локальных проверок на коде симуляции без загрузки PNG, три фазы Canvas. Разрушение окружения в 19.

## DUNGEON-003.16 — сундуки и расход ключа · 16.12.2026 · WIP

500 seed, проверка 24 тиков открытия, отказа без ключа, единственного списания, выдачи и повторного E. Canvas — четыре фазы. Далее Q и взрыв. Полное прохождение не проведено.

## DUNGEON-003.15 — однократные награды за зачистку · 16.12.2026 · WIP

База b1c6b299 CI 49813530320 success. Проверены 6012 карт, 100 билетов, 1000 серий, радиус и остатки, визуально иконки в Canvas. IT-901 как тринкет. Сундуки далее в 16, монеты пока в забеге до 20. Полный CI ожидается.

## DUNGEON-003.10–14 · Боевые составы и здоровье · CODE / CI_PENDING · 16.12.2026

[Бой](dungeon-003/STEP-10-14-COMBAT.md). Локально 1000 карт / 4492 моба, 0 нарушений ограничений. Подключены динамические формации, задержка 0.65 с, HP/щит из открытого мира, без авто-лечения и повторных боёв. Промежуточный CI биома обнаружил конфликт rnd, исправлен областью видимости (747a1e98). Полный CI текущего состояния ожидается. Следующее: награды, сундуки, бомбы, ключи, разрушаемые объекты и инвентарь (15–20).

## DUNGEON-003.06–09 · Биом и препятствия · CODE / CI_PENDING · 16.12.2026

[Биом](dungeon-003/STEP-06-07-BIOME.md) · [Геометрия](dungeon-003/STEP-04-05-GEOMETRY.md). Шаги 03–05 прошли полный CI 49806139317 и 49808629319. 16 оригинальных PNG, атлас, пол, сборщик и манифест сохранены; подключён отдельный подземный рендер, вариативный декор и детерминированные препятствия (локально 1000 карт/13735 объектов, BFS). Целевая художественная оценка в конце. Следующая задача 10–14: составы врагов, безопасный спавн, блокировка, отсутствие авто-лечения, состояние комнаты. Не публиковать промежуточный клиент.

## DUNGEON-003.04–05 · Составные комнаты · CODE / CI_PENDING · 16.12.2026

[Геометрия](dungeon-003/STEP-04-05-GEOMETRY.md): 1000 карт, 987 составных и 719 2×2, локальные тесты ядра 3/3. Шаг 03 подтверждён CI 49806139317. Геометрия подключена к основной Expedition, боевым границам, рендеру и камере; полная проверка ожидается. Не считать шаги завершёнными до CI. Следующее: художественная среда и препятствия (06–09), без промежуточного HTML.

## DUNGEON-003.03 · Появление у входа · CODE / CI_PENDING · 16.12.2026

[Шаг 03](dungeon-003/STEP-03-ARRIVAL.md). Шаг 02: CI success 49804370086. Пользователь разрешил последовательное выполнение всего перечня без промежуточных HTML и согласований. Промежуточные этапы фиксировать в Git, визуальную приёмку всей сборки провести в конце. Следующая задача 04–05: геометрия составных комнат и генерация. TECH 0.7.0 пока последний опубликованный клиент.

## DUNGEON-003.02 · Переход через проём · AWAITING_USER_REVIEW · 16.12.2026

[Шаг 02](dungeon-003/STEP-02-TRAVEL.md). Пользователь разрешил задачу 02 после задачи 01. Ход через открытый проём без E; позиция появления в центре и сброс ввода пока прежние. Задачи 03+ не выполнять до явного разрешения. TECH 0.7.0 остаётся последней опубликованной версией.

## DUNGEON-003.01 · Стены и двери · AWAITING_USER_REVIEW · 16.12.2026

[Шаг 01, изменения и ограничения](dungeon-003/STEP-01-DOORS.md). Пользователь подтвердил план, потребовал строго одну задачу на итерацию. Работа остановлена после реализации визуальных состояний двери и проверки; переходы по E оставлены. Следующий шаг 02 только после явного разрешения. TECH 0.7.0 остаётся последней опубликованной версией; не публиковать промежуточную без приёмки.

## WORLD-INTEGRATION-002 · TECH 0.7.0 · 16.12.2026 · PUBLISHED / AWAITING_USER_REVIEW

[Основной клиент](https://forgotten-basement-lab-7b3a18.glossykumquat9.chatgpt.site) · [Коммит](https://github.com/Azhconsult/The-Forgotten-Basement/commit/9aafc60879f954bd2e931f0ebebb4398b859ef4c) · [CI успешно](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49784584738) · [Журнал, сборка и ограничения](world-002/README.md)

В Оплоте доступны «Медная печать», торговля, экипировка PAPERDOLL, добыча и ковка. В городе P открывает профессии. Лошадь отключена. Браузерный маршрут пройден за обе модели с сохранением. Следующий этап после художественной оценки — согласовать перенос облика в боевую сцену и расширить рецепты. Старые записи ниже отражают историю.

## CITY-006 · Квесты, инвентарь, профессии · 16.12.2026 · PARTIALLY_TESTED / NOT_APPROVED

[Исходники и тесты](../../migration/city-route/README.md) · [TFB-City-006.html](https://chatgpt.com/library?file_id=libfile_0190adc5a38481918263ea98059ce119&account_id=personal)

По замечаниям пользователя заменена автоматическая последовательность 005: окна NPC, принять/отклонить, сумка, рука, наставники, торговец, рецепт и сдача через золотой ?. 26 доменных проверок и изолированные DOM-окна прошли, полный браузерный маршрут не подтверждён (file:// блокируется; внедрение 24 МБ HTML в Chromium не уложилось в лимит). Полная esbuild сборка не проверена. Сборка в Library получена из точного 005 с обновлённым модулем, SHA-256 0b47fde2a497d92f8a055f6ab44b967d78cfc25301c027dc884b9d2877510712. Следующий шаг: запустить новый test.cjs в доступном окружении, исправить обнаруженные дефекты, подключить визуальные инструменты/анимации и уникальные NPC. Старые TECH, сайт и эталонные ассеты неизменны. Выход за ворота отложен до проверки квеста 006.

---

## PAPERDOLL-005 · Медная печать · 16.12.2026 · AWAITING_USER_REVIEW

[Сборка и проверки](../../migration/city-route/README.md) · [TFB-City-005.html](https://chatgpt.com/library?file_id=libfile_b98384eb0c708191b97260941a166a19&account_id=personal)

Пользователь принял PAPERDOLL-004 (d491b21405a017855f0e05c41b2f2973bfa1346a). Замеры FPS отложены по его указанию. В отдельной сцене 005 доступны прогулка по Оплоту, заказ гонца, чеканка у кузнеца, сдача в зале и сохранение награды. Два прохождения в Chromium успешны. TECH и сайт без изменений. Далее — выход за ворота на Вересковую опушку.

## PAPERDOLL-004 · Примерочная 0.4 · 16.12.2026 · USER_APPROVED

[Пакет, тесты и ограничения](../../experiments/paperdoll-004/README.md) · [Демо](https://chatgpt.com/library?file_id=libfile_3e13309d5bc88191a3a83245ffa46780&account_id=personal)

Сменный низ туники, 9 деталей и 64 привязки. Загрузка по направлениям с отменой устаревших запросов. Автозамер на устройстве. Стартовый кэш двух образов 0,38 вместо 3,06 МиБ. Шесть образов на одном направлении 1,15 МиБ. Проверены Canvas и WebGL, в итоговом прогоне на 600 героях 57,3 и 60 FPS. После возврата повторно 60 у обеих версий 0.3 и 0.4. Точная причина ранней просадки не установлена. Далее проверить задержку при поворотах, посадку и перекрытие рук в движении. Клиент TECH 0.6.2, эталоны и сайт не изменены.

---

## PAPERDOLL-003 · Примерочная 0.3 · 16.12.2026 · AWAITING_USER_REVIEW

[Пакет](../../experiments/paperdoll-003/README.md) · [HTML](https://chatgpt.com/library?file_id=libfile_1a08d0cf27908191a7fcc4521ab907e8&account_id=personal)

Страж, Следопыт, Звездочёт. Девять деталей, 64 маски рук и 64 набора креплений на прежних шагах. Плечи и плащ снимаются независимо, базовый крой туники прежний. Проверены SHA, Canvas и WebGL в Chromium 138. С 2 до 600 актёров двух типов — 0 дополнительных сборок текстур. При возврате подтверждено удаление 598 объектов, краткий замер остаётся низким (7/5 FPS в программной среде). Далее профилировать восстановление и смену разных образов. Требуется приёмка силуэтов, перекрытий рук и шага. TECH 0.6.2/C07 и сайт не изменены.

---

## PAPERDOLL-002 · Примерочная 0.2 · 16.12.2026 · AWAITING_USER_REVIEW

[Исходники, ограничения и воспроизведение](../../experiments/paperdoll-002/README.md) · [HTML](https://chatgpt.com/library?file_id=libfile_573a7a788cb88191962ae264cb90d025&account_id=personal)

Два разных цикла шага, 8 направлений, 64 позы, 64 слоя, один ID одежды и четыре цвета. При снятии сохраняется силуэт ткани. Оба режима Phaser 3.90 прошли Chromium 138. От 2 до 600 актёров с двумя образами кэш не создавал новых текстур. Максимум 6,125 МиБ RGBA для готовых страниц. Короткий замер сразу после возврата с 600 на 2 даёт 5–6 FPS в программном рендере. Повторить с прогревом, проверить освобождение пула и нагрузку при разнообразии образов. Далее испытать смену кроя с передней рукой и масками. Массовое производство, принятие эталонов и публикация не выполнялись.

Дополнительно повторён пропущенный браузерный тест Мастерской 0.1 через file://. Успешны 192 положения, управление, переключение окружения, 390 px, без ошибок страницы и сетевых запросов. Это закрывает прежнее ограничение теста браузера.

---

## PROF-ART-001 · Мастерская 0.1 · 16.12.2026 · AWAITING_USER_REVIEW

[Пакет и тесты](../../migration/art/review/README.md) · [Автономный просмотр](https://chatgpt.com/library?file_id=libfile_291d3a07c9e8819189ecc4b2c1b8b3eb&account_id=personal)

ANIM-002–005. Ковка 48, добыча руды 32, снятие шкур 32, еда сидя 40. Отдельно 9 объектов и эффектов. 161 новый PNG проверен по SHA и RGBA в атласах. Canvas с моделью DOM прошёл 192 положения с эталоном. Браузерный прогон не завершён. Оригиналы, отдельные кадры, атласы, JSON и сборщик в Git. SHA-256 HTML 6ddc0dfcf11aa421b583421dd1f25481fe0f41ac52e7bb11cca118b24f15cfeb.

Партия подготовлена параллельно с PAPERDOLL-001. Инструменты в руках пока входят в кадры. Проверить ракурсы, посадку и удар. Нового утверждения нет. Не менять TECH 0.6.2/C07/ANIM-001 и не публиковать. Приоритет PAPERDOLL-001 сохранён. До решения по нему не запускать массовую отрисовку, PAPERDOLL-002 после приёмки. Следующий резерв профессий ANIM-006–009.

---

## PAPERDOLL-001 · POC 0.1 · 16.12.2026
User rejected prior demo as not solving asset production; prioritize weak PCs, zero paid services, user only accepts. Proposed solution: [modular equipment, anatomy-specific gait, offline baking and bounded cache](../../experiments/paperdoll-poc/README.md). Canvas proof using existing unapproved atlas: same crown and dye mask, original and synthetic wide-test fit, 16 frames; true distinct race/garment fitting NOT proven. Test: exact composite equality, cache identity, fit/dye/hat changes, no JS errors; software Canvas2D medians 100 actors 4.4/1.9ms, 300 12.2/3.9ms, 600 34.9/8.7ms (layers/baked), not Phaser/full-game FPS. All files including QA PNG and manifest in Git; [standalone and source archive](https://chatgpt.com/library?file_id=libfile_33a1a0655f448191b6b7aa95450e227f). TECH 0.6.2/C07/ANIM-001 untouched, no deployment. Next after acceptance: PAPERDOLL-002 genuine two distinct anatomies/gaits, torso garment fit variants, shared item, actual Phaser 3.90 bounded cache + stress scene. Do not start bulk production or 3D migration. 
---
## DIABLO-SPRITE-001 · POC 0.1 · 16.12.2026
User explicitly chose 2D Diablo-style sprite approach; no 3D models/paid fal or Blender requirement. [Playable isolated experiment](../../experiments/diablo-sprite-poc/README.md): 16 transparent frames, eight directions, 768px atlas, source PNG, independent files, code, tests and QA screenshot in Git (exact byte hashes). Standalone HTML and full original archive including rejected UI concept in [Library](https://chatgpt.com/library?file_id=libfile_c36f3fa445a081918913013034fc379f), ZIP SHA256 03da2214cda4ffe18e40932c88a954f997a187845041ab11aec01508aa3e34e2. Chromium set_content regression: WASD, diagonals, eight directions, roll start/finish, five hits and one kill; zero page errors. File navigation blocked by managed browser policy. Status PLAYABLE_POC / NOT_ART_APPROVED. Walk only two drawn phases; idle reuses frame 0, roll/throw procedural, environment placeholder. Rejected concept image is not game asset. TECH 0.6.2, C07, ANIM-001 untouched; no publication. Next: user plays and accepts/rejects art; then true dedicated idle/walk/run/roll/throw frames and asset production, not 3D migration.

---

## CHAR-SYSTEM-001 · POC-0.1 · 16.12.2026
User requested a 3D experiment and comparison with prerendered 2D; visual target original stylized fantasy comparable to WoW 3.3.5. [Experiment source and instructions](../../experiments/char-system-001/README.md). TECHNICAL_POC / NOT_ART_APPROVED. Browser test passed, 64 frames, independent camera elevation; no skinning/Blender/game engine performance test. Actual technical atlas PNG, preview PNG, source/test and offline HTML preserved in [permanent Library ZIP](https://chatgpt.com/library?file_id=libfile_3cbfb67cf39c81919cb3a852d8fcd84f), archive SHA256 948cd19fc24bc5295274bc60f39556ecd1205129079ae39bd4b73301c39b909b. Source and manifest in Git; binary PNGs/ZIP not in Git due to text-only upload bridge, retrieve from Library if needed. No original character/assets/game logic modified, no publication. Blender/bpy unavailable in current environment; fal connection pending. Next experimental step: original C07-inspired rigged textured humanoid GLB and fair 2D/3D visual + performance comparison. No engine switch or acceptance yet. Keep existing ANIM-001 and ANIM-002 status.

---

## ANIM-002 · 16.12.2026
Три концептуальных листа ковки сохранены в GitHub; статус CONCEPT_ONLY, ещё не готовые кадры и не приёмка. Продолжить ANIM-002 чистыми спрайтами, затем ANIM-003. TECH 0.6.2 не менять/не публиковать пока идёт отрисовка. [Требования](../../migration/art/ANIM-002/README.md).

---

## PROF-ART-001 · 16.12.2026
Пользователь подтвердил ANIM-001 (сбор добычи). Исходный PNG, атлас, 40 кадров в ZIP, JSON, manifest, build script сохранены в [migration/art/ANIM-001](../../migration/art/ANIM-001/). [План отрисовки](../fantasy/PROFESSION_ART_PLAN.md). Арт принят, интеграция не начата. Следующее ANIM-002 — ковка. Публикацию 0.6.2 пока отложить по указанию пользователя; игровой код не изменён.

---

## TECH 0.6.2 · CITY-POLISH-001 · 16.12.2026
Проверенный игровой SHA 4027ce122f847099c1383b241f069afea5fd6401. [CI 49744897591](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49744897591) — success: build, 20/20 unit, archive, browser, profile, hub route (including M toggle). [Готовый артефакт](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49744897591/artifacts/16974361752), 60 754 078 bytes; build.json SHA256 Forgotten.html 37da096b17f9129553543d5f76f7d7c53d455d436f42f29ce41435cc66d7897d. Постоянная копия ZIP: Library libfile_00116603e81881918341eca6f2227e61. Изменены масштаб города, относительный размер героя, стык лестницы, размеры монументов, вода/огонь, лошадь M. Оригинальные PNG лошади и атлас с проверенными blob SHA в Git. Проверены фактические скриншоты CI (город, лошадь, лестница, мост): [QA montage](../../migration/reports/0.6.2/qa.jpg); исходные скриншоты в артефакте. Старые боевые кадры 11/11 точны. Визуальный масштаб/циклы и трёхракурсный маунт требуют пользовательской приёмки. Новых кварталов нет, исходная логическая геометрия сохраняется; город в масштабе 1.25, пеший путь занимает в 1.25 раза больше времени, M 2.32×; отдельные диагональные кадры пока отсутствуют. Проверка полного живого движения воды/огня пользователем ещё нужна. **Не опубликовано**, сайт остаётся на последней подтверждённой 0.6.1. Следующий шаг Work — только закрытая публикация готовой сборки и проверка доступа; не пересобирать и не дорабатывать код.

---

## TECH 0.6.1 · PLAYABLE-WORLD-001 · 16.12.2026 · TESTING

[Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/d07b2be2209ce9430e2d69e09a07655dfef05b76) · [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49738655299) · [Сборка](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49738655299/artifacts/16971875704) · [Сайт](https://forgotten-basement-lab-7b3a18.glossykumquat9.chatgpt.site)

Игровой SHA d07b2be2209ce9430e2d69e09a07655dfef05b76. Оплот → опушка → тракт → руины → E у пещеры → Expedition → В город. Обычный вход в город, лаборатория через кнопку, ?replay для прежнего QA. Проверка маршрута с клавиатуры — BROWSER_PATH=/path/to/chrome node migration/tests/playable-world.mjs после сборки. [Снимки и журнал](../../migration/reports/0.6.1/). Следующий шаг — пользовательская приёмка масштаба, проходов и боя. MIG-08 отдельно.

---

## TECH 0.6.0 · HUB-CITY-001 · 16.12.2026

Игровой SHA 964167706f9a5a5607cad9875294ed8e2aebe03d. [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223). CI success. Build, unit and archived regression successful. Browser checks successful. Artifact https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223/artifacts/16967642949

Город 2400×1620, камера, мосты, лестница, семь зон, интерьер, маршрут через три лесных сектора и существующий Expedition. C07 и S01 переиспользованы; геометрия и оформление временные. Тюрьма и перелёты закрыты, алтарь информационный. Нет новых мобов в открытом мире, постоянного сохранения WorldState, высотной физики, полноценного босса или ручной визуальной приёмки. Следующая задача: завершить проверку и исправить дефекты, затем развить WorldState, реальные боевые участки и меню; не расширять объём релиза. См. [HUB-TECH](../../migration/HUB-TECH.md).

---

## RELEASE-001 v0.1 · 16.12.2026

Стратегия и актуальная концепция: [RELEASE_ROADMAP](RELEASE_ROADMAP.md), [HUB-001](../fantasy/HUB-001_CONCEPT.md), [WORLD-001](../fantasy/WORLD-001_CONCEPT.md). Проверенная игровая версия остаётся TECH 0.5.0. Следующий Work должен закрыть/изолировать MIG-08 и реализовать первый связный маршрут хаб → регион → подземелье → возврат по отдельному заданию. Концепты PNG в Library, ссылки в roadmap; перенести фактические PNG в Git при наличии доступа.

---

## TECH 0.5.0 · контрольная точка 16.12.2026

Проверенный игровой SHA 82f0382a4b23fe2a5a1083a17eefecea3632987b; [Actions 49650316583](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583) — success; [артефакт](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583/artifacts/16932125806). 15/15 тестов, 6012 карт, исходная регрессия, Chromium и профиль прошли. Подробный [аудит](../../migration/AUDIT.md).
Продолжать с HEAD dev/phaser-migration; документационный checkpoint не меняет игровой код. npm ci; npm run build; npm test; python3 migration/tools/check-archive.py; BROWSER_PATH=/path/to/chrome node migration/tests/browser.mjs, equivalence.mjs, travel.mjs (последний включает profile-browser). Следующий шаг — MIG-08: декомпозиция временного адаптера, расширение проверки и закрытая доставка. H–K не начинать.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.5.0

MIG-07 · TECH 0.5.0 · TESTING: versioned ProfileState/HubLoadout/RunState, IndexedDB transaction with explicit laboratory loadout save/restore and JSON import/export, memory fallback for file://, idempotent reward ledger infrastructure (no automatic rewards), technical room checkpoint (not a resumable combat save). Laboratory tuning reset on new expedition. Added profile and browser tests; CI result pending for this commit. No graphics, balance values, or source branches changed. Next: verify CI, MIG-08 audit, complete remaining adapter/coverage and private delivery.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.3.0

Продолжать с HEAD dev/phaser-migration. Прочитать MIGRATION_PROMPT.md, migration/MATRIX.md, DELIVERY.md. Node из .nvmrc, Python 3.12, npm ci, npm run build, npm test. С BROWSER_PATH на Chrome выполнить node migration/tests/browser.mjs и node migration/tests/equivalence.mjs. Следующий шаг MIG-05, проверять журнал ниже только в части без конфликтов с v2.

---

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

2026-12-15 · **ART-QUALITY-001 — обязательный художественный стандарт:** перед созданием новой графики прочитать раздел 5 SESSION.md. Целевой уровень качества локаций, предметов, персонажей и прочей графики — UnderMine 2 или выше; не копировать чужие ассеты, сохранять утверждённые эталоны. Проверять результат в игровой сцене. Правило зафиксировано коммитом e520c2358a7ee01fda55d486eed9a509df6df1f2. Это постоянное требование пользователя, а не отложенная идея.


## ART-002 · 16.12.2026
New environment art direction approved; three source sheets stored in permanent Library, see [ART-002](../fantasy/ART-002_ENVIRONMENT.md). Asset extraction/alpha/pivots and integration pending. Do not replace approved hero/enemies. PNGs not yet transferred to Git. Keep release scope and TECH 0.6.0 baseline.


## ART-002.1 · 16.12.2026
Первая партия окружения: 113 PNG, три Phaser atlas pages, четыре 4-кадровые VFX последовательности, шесть проверенных повторяемых тайлов, исходники/preview/QA. Художественное направление утверждено; техническая интеграция и визуальная приёмка отдельных ассетов предстоят. [Инструкция и статус](../../migration/art/ART-002.1/README.md) · [Фактический ZIP в постоянной Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). PNG/ZIP ещё не в GitHub, скрипт и манифест сохранены; Work должен перенести байты. TECH 0.6.0, C07, S01 и исходный баланс неизменны. Следующий этап — городской/лесной вертикальный срез с ART-002.1, ручная коллизия/слои/масштаб, чистые основы огня и воды, проверка и закрытая публикация.