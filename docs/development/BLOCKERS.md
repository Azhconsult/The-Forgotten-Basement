## TECH 0.6.1 · PLAYABLE-WORLD-001 · 16.12.2026 · TESTING

Перенос ART-002.1 и закрытая публикация выполнены. Алтарь остаётся информационным, перелёты и тюрьма закрыты, у ворот босса технический конец. Бои не сохраняются. MIG-08 остаётся в работе. Сессии владельца в браузере не было, проверка после авторизации не выполнена.

---

## TECH 0.6.0 · HUB-CITY-001 · 16.12.2026

Игровой SHA 964167706f9a5a5607cad9875294ed8e2aebe03d. [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223). CI success. Build, unit and archived regression successful. Browser checks successful. Artifact https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49730007223/artifacts/16967642949

Город 2400×1620, камера, мосты, лестница, семь зон, интерьер, маршрут через три лесных сектора и существующий Expedition. C07 и S01 переиспользованы; геометрия и оформление временные. Тюрьма и перелёты закрыты, алтарь информационный. Нет новых мобов в открытом мире, постоянного сохранения WorldState, высотной физики, полноценного босса или ручной визуальной приёмки. Следующая задача: завершить проверку и исправить дефекты, затем развить WorldState, реальные боевые участки и меню; не расширять объём релиза. См. [HUB-TECH](../../migration/HUB-TECH.md).

---

## TECH 0.5.0 · контрольная точка 16.12.2026

Текущая 0.5.0 CI прошла. Закрытая публикация 0.5.0 и вход владельца не подтверждены (нет инструмента обновления). Сохраняются исходный M0 XFAIL, исторические несовместимые тесты, неполное покрытие визуала/SC/SET01, техническое наполнение спецкомнат. RunState не восстановление боя; file:// профиль в памяти. Не заявлять MIG-08 завершённым.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.5.0

MIG-07 · TECH 0.5.0 · TESTING: versioned ProfileState/HubLoadout/RunState, IndexedDB transaction with explicit laboratory loadout save/restore and JSON import/export, memory fallback for file://, idempotent reward ledger infrastructure (no automatic rewards), technical room checkpoint (not a resumable combat save). Laboratory tuning reset on new expedition. Added profile and browser tests; CI result pending for this commit. No graphics, balance values, or source branches changed. Next: verify CI, MIG-08 audit, complete remaining adapter/coverage and private delivery.

---

## MIGRATION-001 v2 · dev/phaser-migration · 0.3.0

Вход владельца на закрытую страницу не подтверждён. Actions 49631703388 — гонка проверки паузы. В 0.3.0 тест ожидает событие паузы перед фиксацией времени. Ограничения базовых тестов и отрисовки — migration/MATRIX.md.

---

# Ограничения
M0. Node 24, tests/game.cjs, строка 165. deepStrictEqual сравнивает [1] с [1] из разных контекстов VM. Исходный тест сохраняем. Повторно запускаем те же утверждения и код в одном контексте. Результаты учитываем отдельно.

Chromium в исполнителе не установлен (есть только стартовый shell-скрипт, exec 127). Шесть тестов Playwright прерваны до загрузки страницы. Облачный браузер не смог открыть локальный сервер. Browser/VT21 остаются BLOCKED. Независимая проверка рендера в Skia Canvas с Node учитывается отдельно.
G · Внешность в руках C07 не меняется. Форма SET01 пока без нового слоя. Выдача для проверки без экономики, новый выбор зелья создаёт новый экземпляр. Проверка 4 комнат и первого входа на арену синтетическая. Замедление не меняет зафиксированный бросок. Баланс и полная матрица SC требуют отдельной проверки.


## ART-002.1 · 16.12.2026
Первая партия окружения: 113 PNG, три Phaser atlas pages, четыре 4-кадровые VFX последовательности, шесть проверенных повторяемых тайлов, исходники/preview/QA. Художественное направление утверждено; техническая интеграция и визуальная приёмка отдельных ассетов предстоят. [Инструкция и статус](../../migration/art/ART-002.1/README.md) · [Фактический ZIP в постоянной Library](https://chatgpt.com/library/d/6b222bc3e0088191b57cec86e72cd6ea). PNG/ZIP ещё не в GitHub, скрипт и манифест сохранены; Work должен перенести байты. TECH 0.6.0, C07, S01 и исходный баланс неизменны. Следующий этап — городской/лесной вертикальный срез с ART-002.1, ручная коллизия/слои/масштаб, чистые основы огня и воды, проверка и закрытая публикация.