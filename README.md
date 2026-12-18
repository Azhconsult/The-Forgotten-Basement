# The Forgotten Basement

Фэнтезийный roguelike: постоянный мир и хаб, процедурные подземелья, предметы и синергии, коллекция, развитие героев. Разработка на Phaser / TypeScript / Vite.

- [Текущее состояние и последняя сборка](STATUS.md)
- [Правила для разработчика](AGENTS.md)
- [Реестр исследований и идей](docs/fantasy/KNOWLEDGE_INDEX.md)
- [Архитектура](docs/development/ARCHITECTURE.md)
- [Приёмка](ACCEPTANCE.md)

## Запуск разработки
Ветка dev/phaser-migration. Node по .nvmrc, Python 3, npm ci. npm run dev — Vite; npm test — целевые автоматические тесты; npm run build — игровая сборка и dist/Forgotten.html; npm run preview — просмотр. Команды запускать последовательно. Рабочий клиент migration/.

## Игровой просмотр
[Закрытый тестовый сайт](https://forgotten-basement-lab-7b3a18.glossykumquat9.chatgpt.site/) — не обязательно совпадает с текущим HEAD. WASD — движение, стрелки — атака, Shift — рывок; актуальные подсказки внутри игры. Для двух новых боссов — [Boss-Duels.html](migration/reports/duo/Boss-Duels.html), скачать исходный файл и открыть в браузере; статус в STATUS.md. Публикация и приёмка отдельно.

Старый корневой index.html и fantasy/ не являются текущей игрой; это защищённые технические доноры. Не использовать их инструкции как актуальные.
