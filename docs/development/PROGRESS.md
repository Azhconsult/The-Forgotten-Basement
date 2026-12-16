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

## PROF-ART-001 · 16.12.2026
Пользователь подтвердил ANIM-001 (сбор добычи). Исходный PNG, атлас, 40 кадров в ZIP, JSON, manifest, build script сохранены в [migration/art/ANIM-001](../../migration/art/ANIM-001/). [План отрисовки](../fantasy/PROFESSION_ART_PLAN.md). Арт принят, интеграция не начата. Следующее ANIM-002 — ковка. Публикацию 0.6.2 пока отложить по указанию пользователя; игровой код не изменён.

---

## TECH 0.6.2 · CITY-POLISH-001 · 16.12.2026
Проверенный игровой SHA 4027ce122f847099c1383b241f069afea5fd6401. [CI 49744897591](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49744897591) — success: build, 20/20 unit, archive, browser, profile, hub route (including M toggle). [Готовый артефакт](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49744897591/artifacts/16974361752), 60 754 078 bytes; build.json SHA256 Forgotten.html 37da096b17f9129553543d5f76f7d7c53d455d436f42f29ce41435cc66d7897d. Постоянная копия ZIP: Library libfile_00116603e81881918341eca6f2227e61. Изменены масштаб города, относительный размер героя, стык лестницы, размеры монументов, вода/огонь, лошадь M. Оригинальные PNG лошади и атлас с проверенными blob SHA в Git. Проверены фактические скриншоты CI (город, лошадь, лестница, мост): [QA montage](../../migration/reports/0.6.2/qa.jpg); исходные скриншоты в артефакте. Старые боевые кадры 11/11 точны. Визуальный масштаб/циклы и трёхракурсный маунт требуют пользовательской приёмки. Новых кварталов нет, исходная логическая геометрия сохраняется; город в масштабе 1.25, пеший путь занимает в 1.25 раза больше времени, M 2.32×; отдельные диагональные кадры пока отсутствуют. Проверка полного живого движения воды/огня пользователем ещё нужна. **Не опубликовано**, сайт остаётся на последней подтверждённой 0.6.1. Следующий шаг Work — только закрытая публикация готовой сборки и проверка доступа; не пересобирать и не дорабатывать код.

---

## TECH 0.6.0 · HUB-CITY-001 · 16.12.2026

Игровой SHA 964167706f9a5a5607cad9875294ed8e2aebe03d. [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223). CI success. Build, unit and archived regression successful. Browser checks successful. Artifact https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223/artifacts/16967642949

Город 2400×1620, камера, мосты, лестница, семь зон, интерьер, маршрут через три лесных сектора и существующий Expedition. C07 и S01 переиспользованы; геометрия и оформление временные. Тюрьма и перелёты закрыты, алтарь информационный. Нет новых мобов в открытом мире, постоянного сохранения WorldState, высотной физики, полноценного босса или ручной визуальной приёмки. Следующая задача: завершить проверку и исправить дефекты, затем развить WorldState, реальные боевые участки и меню; не расширять объём релиза. См. [HUB-TECH](../../migration/HUB-TECH.md).

---

## RELEASE-001 v0.1 · 16.12.2026

Концептуальное направление подтверждено; R0–R4 PLANNED, код не менялся. TECH 0.5.0 — прежний проверенный игровой checkpoint. [Дорожная карта](RELEASE_ROADMAP.md).

---

## TECH 0.5.0 · контрольная точка 16.12.2026

Проверенный игровой SHA 82f0382a4b23fe2a5a1083a17eefecea3632987b; [Actions 49650316583](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583) — success; [артефакт](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49650316583/artifacts/16932125806). 15/15 тестов, 6012 карт, исходная регрессия, Chromium и профиль прошли. Подробный [аудит](../../migration/AUDIT.md).
MIG-07 — TECHNICALLY_VERIFIED в минимальном объёме. MIG-05 — TS генератор TECHNICALLY_VERIFIED, интеграция ограничена. MIG-08 — TESTING; миграция частичная, приёмки нет.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.5.0

MIG-07 · TECH 0.5.0 · TESTING: versioned ProfileState/HubLoadout/RunState, IndexedDB transaction with explicit laboratory loadout save/restore and JSON import/export, memory fallback for file://, idempotent reward ledger infrastructure (no automatic rewards), technical room checkpoint (not a resumable combat save). Laboratory tuning reset on new expedition. Added profile and browser tests; CI result pending for this commit. No graphics, balance values, or source branches changed. Next: verify CI, MIG-08 audit, complete remaining adapter/coverage and private delivery.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.3.0

MIG-00–02 выполнены до частных проверок доставки и CI. MIG-03–04 TESTING. Результаты по кадрам и действиям см. migration/MATRIX.md и migration/reports/group.

---

# Состояние · dev/fantasy-slice
- APPROVED — C07 V5.5.6, бой EN02 V5.6.1 и композиция ART-001 v3.
- AWAITING_USER_REVIEW — графика EN02 V5.6.3.
- BASE · TESTING — извлечена библиотечная копия, сверены 66 PNG и выполнена побайтная сборка. Идёт перенос исходников.
- M0 · TESTING — тестирование legacy на aaca9ef, без правок игровой ветки.

BASE · TECHNICALLY_VERIFIED для воспроизводимости. V5.6.3 восстановлена, SHA256 автономного HTML ec3bb0a7edb9daea47dba581ce635becef67ced88724135190628531fadac562. M0 · BLOCKED по браузеру. 13 исходных объектов совпали с R-014, 6006 карт, 2093922135, оба забега и повторный game.cjs в одной VM прошли. Сырой отказ game.cjs сохранён в fantasy/results/legacy.log.
TEST-01 · TECHNICALLY_VERIFIED в Node + Skia. Браузер остаётся в очереди.
A01–A14 · V5.6.4 · AWAITING_USER_REVIEW, автоматизация Skia 171 + 180. Анимации бега и переходы на север оставлены для визуальной оценки. Далее B.
B01–08, B10–12, B14 · V5.7.0 · TECHNICALLY_VERIFIED для EN02 в Skia. B09/B13 и F14/17/18 · IN_PROGRESS. Следующий потребитель — P05.
B13 · TECHNICALLY_VERIFIED для атласов EN02/04. C01–18 · V5.8.0 · AWAITING_USER_REVIEW. C19 · TESTING, остаток — браузер. C15 ограничен P05. Дальше EN01.
V5.9.0 · EN01 и F15 · AWAITING_USER_REVIEW в пустой лаборатории. EN01-08 · TESTING для видимых препятствий. Следующий — EN03.
V5.9.1 · EN03, F16 · AWAITING_USER_REVIEW. Все четыре противника в лаборатории. Следом S01. Браузер и прохождение среза ещё не подтверждены.
V5.10.0 · E01–12,14,16–21 и F01–09 · TESTING. Три сцены на проверке, E13/15 частично, E22–26 впереди. Далее F10–20.
V5.10.1 · F10–12,14–17 · AWAITING_USER_REVIEW. F13 и F18–20 · TESTING. Только в памяти маршрута, без возврата и без произвольного размещения. C07, 3 планировки. Далее G.
V5.11.0 · IT-001–004,011–013,016,021–025,031,041,051 и G01–08,12 · TESTING. Оставить в очереди визуал профилей и SET01, экономику и матрицу SC. G09–11 следом.
V5.11.1 · G09–11 · TESTING. Три источника S01 в модели, один на маршруте. Следом H.


## ART-002.1 · 16.12.2026
Первая партия окружения: 113 PNG, три Phaser atlas pages, четыре 4-кадровые VFX последовательности, шесть проверенных повторяемых тайлов, исходники/preview/QA. Художественное направление утверждено; техническая интеграция и визуальная приёмка отдельных ассетов предстоят. [Инструкция и статус](../../migration/art/ART-002.1/README.md) · [Фактический ZIP в постоянной Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). PNG/ZIP ещё не в GitHub, скрипт и манифест сохранены; Work должен перенести байты. TECH 0.6.0, C07, S01 и исходный баланс неизменны. Следующий этап — городской/лесной вертикальный срез с ART-002.1, ручная коллизия/слои/масштаб, чистые основы огня и воды, проверка и закрытая публикация.