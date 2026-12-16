# DUNGEON-003.01 · Стены и двери · 16.12.2026

Статус: код шага 01 / AWAITING_USER_REVIEW. Только визуализация стен и дверей. Дальнейшие задачи запрещено начинать до разрешения пользователя. TECH 0.7.0 — исходная версия клиента; основная ветка dev/phaser-migration. Не изменены физика, переходы по E, появление в центре, размер комнат, генератор, добыча, босс, город и принятые ассеты.

- Состояния N/E/S/W берутся из реальных связей и passages.canLeave. Нет связи — непрерывная стена, в том числе над скрытой комнатой. Есть связь, комната блокирована — закрытая створка. Доступный переход — тёмный открытый проём. Технический конец закрывает имеющиеся двери.
- Убраны прежние стрелки и крестики только в Expedition. Мини-карта не изменена. Существующий атлас S01 (wall, ivy, torch, corner, open, shut) переиспользован; самостоятельный модуль dungeon-doors-art.js. Генератор не меняет архивный region.js; изменяет только сгенерированный адаптер. Лабораторный рендер сохраняет прежний режим. Один переиспользуемый слой подземелья на инстанс, без кеша на каждую комбинацию.
- Добавлены тесты всех 16 масок связей, 81 комбинации отрисовки, скрытого прохода и красной связи, проверки в travel.mjs.

Проверка локального целевого патча автономной сборки (не новый Vite build): исходный HTML 0.7.0 SHA-256 66467b0ac7f07f934474122d924a638a776b13f4c7fe63c8a41f7064c58ce76d; проверочный HTML SHA-256 b2b3af37f5647e5e579aa217532780f15e9218a71fe10f377f4cd3ac8682a842. Chromium: seed 2093922135, старт 84 — 4 открытых двери; клавиатурный W/E в 71 — 3 закрытых, западная стена; управляемый переключатель cleared — 3 открытых, западная стена осталась; закрытый выход блокирован, 12 переключений без роста количества текстур 91→91; возврат в лабораторию и повтор. Нет page errors. Проверка cleared искусственная, не тест реального боя. file:// и локальный HTTP запрещены политикой среды; использован set_content с replay в тестовой копии. Скриншоты просмотрены. Полная сборка и CI проверяются отдельно. На слабом устройстве не тестировалось. Существующий закрытый сайт не обновлён.

Следующая задача после разрешения — 02, физическое прохождение через открытый проём без E. Не выполнять её автоматически.

## Проверочные материалы

- [Проверочный HTML (постоянная библиотека)](https://chatgpt.com/library?file_id=libfile_a8c6036b99dc8191a47bb2c1f9e3a4b2)
- [Снимки, исходники локальной проверки, JSON-отчёт (ZIP)](https://chatgpt.com/library?file_id=libfile_4719f53ed3308191b175efa0dc7510e3)
- [Коммит реализации](https://github.com/Azhconsult/The-Forgotten-Basement/commit/2b58f86b72db94360e04833fd5cc8f3546fc980b)
- [Проверка GitHub Actions](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/49802968711)

Состояние CI при фиксации отчёта:

```
Set up job: success
Run actions/checkout@v4: success
Run actions/setup-node@v4: success
Run actions/setup-python@v5: success
Run npm ci --no-audit --no-fund: success
Run npm run build: success
Run npm test | tee dist/tests.log: success
Run python3 -m pip install Pillow==11.3.0: success
Run python3 migration/tools/check-archive.py || { cat dist/archive.log; exit 1; }: in_progress
Run export BROWSER_PATH="$(command -v google-chrome)": pending
Run actions/upload-artifact@v4: pending
Post Run actions/setup-python@v5: pending
Post Run actions/setup-node@v4: pending
Post Run actions/checkout@v4: pending
```
