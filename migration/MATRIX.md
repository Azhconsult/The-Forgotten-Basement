# MIGRATION-001 · v2
Исходники и тесты хранятся в Git. Источник, путь, ID и SHA-256 каждого файла приведены в reports/inventory.json. Принадлежность строк определяется по пути. Для остальных файлов действует последняя строка. Статус старой приёмки относится только к указанному эталону. Новая интеграция нигде не принята. Демо и коммиты записываются в журнал ниже.

|ID|Путь и исходный статус|Модуль|Тест|Интеграция и ограничение|
|---|---|---|---|---|
|C07|fantasy/assets/export, approved-hero-png-sha256 · V5.5.6 APPROVED|—|tools/build.py|PLANNED|
|EN02|wolf.js бой V5.6.1 APPROVED, wolf-art.js графика V5.6.3 AWAITING_USER_REVIEW|—|en02.cjs|PLANNED|
|S01|region.js композиция ART-001 v3 APPROVED, реализация TESTING|—|heath.cjs|PLANNED|
|EN01/03/04|actors/archer/spider.js AWAITING_USER_REVIEW|—|en01/03/04, group|PLANNED|
|F/G|challenge/relics/loot/statuses.js TESTING|—|одноимённые cjs, agent|PLANNED|
|M0|index.html и tests из aaca9ef, историческая приёмка отдельно не установлена|—|dungeon/run/game|PLANNED, только генератор и связанные системы|
|архив|docs, fantasy/results, tests, research, остальные исходники, каталоги и PNG|архив|inventory.py|сохранены, статус см. docs/development/PROGRESS.md и REVIEW_QUEUE.md, интеграция не подтверждена|

## Журнал
MIG-00. HEAD fantasy 7b3a182483bdd9f47a83f093e4aa15b3a8f7fb37, игровая база c2704dd09e708c4baccc1d68817ce31ab16f33e4. Донор aaca9ef16d6a5ab0a1fd97b63d6c28ac0a2f5df3. Все 17 файлов донора совпадают с деревом fantasy. Получены и проверены по Git blob SHA все 320 файлов. Исходные ветки не изменялись. Лицензии графики требуют отдельного подтверждения, реестр не устанавливает права. Унаследованные страницы в Git представлены исходниками и сборщиками. Хеши производных версий см. reports/fantasy.log. Отдельные старые архивы вне репозитория не проверены.

Воспроизведение из полного Git checkout — python3 migration/tools/inventory.py, python3 migration/tools/baseline.py legacy, BROWSER_PATH=/path/to/chromium python3 migration/tools/baseline.py fantasy. Рабочие результаты изолированы во временном каталоге. Учитывать исходный M0 отдельно от повтора в общем контексте. Встроенный Chromium отсутствует, для прогона использован Chromium 138.0.7204.0 headless из @sparticuz/chromium 138.0.2. У тестовых копий заменены путь запуска и флаг GPU, утверждения не менялись.
