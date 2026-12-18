# Реестр приёмки

Статусы независимы: пользовательская приёмка конкретного компонента, техническая интеграция, проверка и публикация. Наличие файла не означает приёмку.

| Компонент | Статус / границы | Эталон |
|---|---|---|
| C07 Разбойник V5.5.6 | APPROVED исходная модель; защищённые кадры | fantasy/data/approved-hero-png-sha256.json |
| EN02 V5.6.1 | APPROVED бой; более поздняя графика V5.6.3 не подтверждена | fantasy/src/wolf-logic-v561-reference.js |
| ART-001 v3 | APPROVED композиция | docs/fantasy/research/ART-001-rogue-room-style-key.md |
| ART-002 | APPROVED художественное направление, не вся интеграция | docs/fantasy/ART-002_ENVIRONMENT.md |
| HUB-001 concept v2 | APPROVED направление, масштаб увеличить; не вся игра | docs/fantasy/HUB-001_CONCEPT.md |
| PAPERDOLL-004 | USER_APPROVED примерочная 0.4 | experiments/paperdoll-004/README.md |
| ANIM-001 | Защищённый эталон анимации сбора | migration/art/ANIM-001/README.md |
| Бомба и взрыв | APPROVED замечания TECH 0.8.3 | docs/development/PRISON_083.md |
| Шипастый споронос | APPROVED анимации/переходы | [стандарт](docs/development/BOSS_ANIMATION_STANDARD.md) |
| Страж грибницы | APPROVED исправления помощников, ориентир качества; не приёмка всей сборки | [принятый просмотр](https://github.com/Azhconsult/The-Forgotten-Basement/tree/0d29d0930b9776fbb9a557ff1420f48814e1b4ce/migration/reports/arena-orange-test) |
| Сморчок 0.9.4 | REJECTED художественная модель | исключена из рабочих деревьев; не искать и не восстанавливать |
| Сморчок 0.9.5-rc.2 | Визуал заменён после замечаний по стыкам и выстрелу. Механики сохранены | BOSS-POLISH-001 |
| Сморчок 0.9.5-rc.3 | AWAITING_USER_REVIEW, обычная форма и пять чемпионов | [дуэль и проверка визуала](migration/reports/duo/README.md) |
| Панцирь 0.9.5-rc.2 | AWAITING_USER_REVIEW, без изменений | [дуэль](migration/reports/duo/README.md) |
| Полная игра | Не принята, закрытая публикация отдельно | STATUS.md |

Остальные статусы не переоцениваются автоматически. При конкретном споре о старой приёмке допустима точечная проверка исходного протокола по зафиксированному коммиту. [Матрица переноса](migration/MATRIX.md) отражает историческое состояние миграции, а не отменяет этот реестр.
