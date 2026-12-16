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

## WORLD-INTEGRATION-002 · TECH 0.7.0 · 16.12.2026 · PUBLISHED / AWAITING_USER_REVIEW

[Основной клиент](https://forgotten-basement-lab-7b3a18.glossykumquat9.chatgpt.site) · [Коммит](https://github.com/Azhconsult/The-Forgotten-Basement/commit/9aafc60879f954bd2e931f0ebebb4398b859ef4c) · [CI успешно](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49784584738) · [Журнал, сборка и ограничения](world-002/README.md)

В Оплоте доступны «Медная печать», торговля, экипировка PAPERDOLL, добыча и ковка. В городе P открывает профессии. Лошадь отключена. Браузерный маршрут пройден за обе модели с сохранением. Следующий этап после художественной оценки — согласовать перенос облика в боевую сцену и расширить рецепты. Старые записи ниже отражают историю.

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

AWAITING_USER_REVIEW. Проверить [площадь, мост, зал, вход и бой](../../migration/reports/0.6.1/), ощущение масштаба C07 и читаемость направления на восток. Ранее принятые эталоны не менялись.

---

## TECH 0.6.0 · HUB-CITY-001 · 16.12.2026

Игровой SHA 964167706f9a5a5607cad9875294ed8e2aebe03d. [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223). CI success. Build, unit and archived regression successful. Browser checks successful. Artifact https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223/artifacts/16967642949

Город 2400×1620, камера, мосты, лестница, семь зон, интерьер, маршрут через три лесных сектора и существующий Expedition. C07 и S01 переиспользованы; геометрия и оформление временные. Тюрьма и перелёты закрыты, алтарь информационный. Нет новых мобов в открытом мире, постоянного сохранения WorldState, высотной физики, полноценного босса или ручной визуальной приёмки. Следующая задача: завершить проверку и исправить дефекты, затем развить WorldState, реальные боевые участки и меню; не расширять объём релиза. См. [HUB-TECH](../../migration/HUB-TECH.md).

---

## RELEASE-001 v0.1 · 16.12.2026

HUB-001 concept v2: художественное направление одобрено пользователем, масштаб увеличить; игровой хаб/город не реализован и технически не принят. Оригинальные PNG в Library; ссылки и статус переноса в [RELEASE_ROADMAP](RELEASE_ROADMAP.md). Предлагаемый минимальный объём первого релиза подлежит согласованию.

---

## TECH 0.5.0 · контрольная точка 16.12.2026

Проверенный игровой SHA 82f0382a4b23fe2a5a1083a17eefecea3632987b; [Actions 49650316583](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583) — success; [артефакт](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583/artifacts/16932125806). 15/15 тестов, 6012 карт, исходная регрессия, Chromium и профиль прошли. Подробный [аудит](../../migration/AUDIT.md).
AWAITING_USER_REVIEW только для демонстрации технической 0.5.0, не приёмка полной миграции. Проверить знакомую дуэль, галерею, подземелье, сохранение лабораторной одежды/атаки и отсутствие переноса в забег. Утверждённые старые эталоны не переоценивать автоматически.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.5.0

MIG-07 · TECH 0.5.0 · TESTING: versioned ProfileState/HubLoadout/RunState, IndexedDB transaction with explicit laboratory loadout save/restore and JSON import/export, memory fallback for file://, idempotent reward ledger infrastructure (no automatic rewards), technical room checkpoint (not a resumable combat save). Laboratory tuning reset on new expedition. Added profile and browser tests; CI result pending for this commit. No graphics, balance values, or source branches changed. Next: verify CI, MIG-08 audit, complete remaining adapter/coverage and private delivery.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.3.0

TECH 0.3.0 TESTING. Очередь визуальной проверки включает C07, порядок слоёв в лесу, контакт EN02, галерею и награду. Нового принятия нет.

---

# Приёмка
EN02 V5.6.3 — AWAITING_USER_REVIEW, анимации и касание. Решение принимает Андрей. Приоритет новой сборке после проверки.
A01–A14 · V5.6.4 · AWAITING_USER_REVIEW. Проверить паузу, выбор фазы и смену поз при попадании в движении. Бег использует цикл шага. [Демо](https://chatgpt.com/library?file_id=libfile_639b4f6b83588191a8e2e447996622c7&account_id=personal).
V5.7.0 — [Стая](https://chatgpt.com/library?file_id=libfile_8cbd5222c1108191b50f2e10800ba948&account_id=personal). AWAITING_USER_REVIEW. Выбрать RC01, проверить перекрытия и общий интервал неуязвимости.
V5.8.0 — [EN04](https://chatgpt.com/library?file_id=libfile_452540b27a5081918d8d7d520cd941ac&account_id=personal) и [смешанный бой](https://chatgpt.com/library?file_id=libfile_698881d3db1c8191acadc43eb68f99ce&account_id=personal). AWAITING_USER_REVIEW. Оценить читаемость ног, оранжевой границы и паутины.
V5.9.0 · [RC02](https://chatgpt.com/library?file_id=libfile_d3d1e6a0561881918f906dc3e64f7204&account_id=personal). AWAITING_USER_REVIEW. Проверить направление и читаемость предупреждения.
V5.9.1 · [RC03 и EN03](https://chatgpt.com/library?file_id=libfile_cc626dc699d081919d5593a493cf6030&account_id=personal). AWAITING_USER_REVIEW. Оценить читаемость наведения и стрелы при нескольких противниках.
V5.10.0 · [S01](https://chatgpt.com/library?file_id=libfile_4c4288da4b08819180b2e6e153dbe184&account_id=personal). AWAITING_USER_REVIEW. Оценить обзор и преграды на Опушке, Старом тракте и в Руинах.
V5.10.1 · [3 комнаты](https://chatgpt.com/library?file_id=libfile_d8d49e48fff48191aca9578081688e05&account_id=personal) · AWAITING_USER_REVIEW. Начать кнопкой «Пройти 3 комнаты», E у северного выхода. Проверить темп и читаемость.
V5.11.0 · [Предметы](https://chatgpt.com/library?file_id=libfile_f73d36339b908191b849a7ea2e6b930b&account_id=personal). AWAITING_USER_REVIEW. Проверить подбор, смену профиля, читаемость реакций, силу питомца. Для переноса используйте «Маршрут со сборкой».
V5.11.1 · [Награда после стаи](https://chatgpt.com/library?file_id=libfile_96f4c25acc7081919ec383ec34756bff&account_id=personal) · AWAITING_USER_REVIEW. E на постаменте или X для зачарования.


## ART-002 · 16.12.2026
New environment art direction approved; three source sheets stored in permanent Library, see [ART-002](../fantasy/ART-002_ENVIRONMENT.md). Asset extraction/alpha/pivots and integration pending. Do not replace approved hero/enemies. PNGs not yet transferred to Git. Keep release scope and TECH 0.6.0 baseline.


## ART-002.1 · 16.12.2026
Первая партия окружения: 113 PNG, три Phaser atlas pages, четыре 4-кадровые VFX последовательности, шесть проверенных повторяемых тайлов, исходники/preview/QA. Художественное направление утверждено; техническая интеграция и визуальная приёмка отдельных ассетов предстоят. [Инструкция и статус](../../migration/art/ART-002.1/README.md) · [Фактический ZIP в постоянной Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). PNG/ZIP ещё не в GitHub, скрипт и манифест сохранены; Work должен перенести байты. TECH 0.6.0, C07, S01 и исходный баланс неизменны. Следующий этап — городской/лесной вертикальный срез с ART-002.1, ручная коллизия/слои/масштаб, чистые основы огня и воды, проверка и закрытая публикация.