# Текущее состояние · 23.12.2026

[Казематы I–II · TECH 0.10.0-rc.6](migration/reports/casemates/rc6/README.md) · REVIEW. [Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/b37640fc0a2294f37ec94d6388befa2d04936b08). В тестовом забеге работают 12 семейств, 37 основных разновидностей и 5 дочерних форм. F8 → «Бестиарий» → «В бой». Приёмка концептов CEN01–11 сохраняется. CEN12 и игровые реализации всех семейств ожидают оценки. Следующая проверка — заметность атак, масштаб и сложность смешанных групп. После отзывов нужны дополнительные ракурсы и промежуточные кадры.

[Грибные казематы I–II · TECH 0.10.0-rc.5](migration/reports/casemates/rc5/README.md) · REVIEW. [Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/6f894c5b879d1b9d2f448e132b0e12f44bd3791a). RENDER-001 и ROOM-GEN-002 технически проверены. F8 → 10 → «Осмотр и полёт», F9 → камера и качество, F10 → полный экран. В RC5 исправлены наложение наград, пересечения при старте F8 и отсутствие подсказок в полном экране. Пройдены 239 тестов и 10 000 пар этажей. Требуется пользовательская оценка.

Кампания · [четыре маршрута паладина](migration/reports/casemates/rc5/paladin.jsonl) от входа до победы над первым боссом в обеих областях. На очереди дальнейшие этажи и траты. Бестиарий · [CEN12-R01](docs/fantasy/BESTIARY-001-CASEMATES.md) ожидает приёмки, CEN01–11 приняты как концепты. В RC6 начата игровая проверка всех семейств в тестовом клиенте.

[Грибные казематы I–II · TECH 0.10.0-rc.4](migration/reports/casemates/rc4/README.md) · REVIEW. [Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/69b41275b6fd5da0bc029f2bde109506960be028). RENDER-001 · адаптивное разрешение, подсветка добычи, F9 и F10. ROOM-GEN-002 · 10 семейств, проверка маршрутов, необязательный остров. F8 → seed 10 → «Осмотр и полёт». Техническая проверка пройдена, ожидается пользовательская приёмка.

[Бестиарий CEN10-R01 · Заражённые узники](docs/fantasy/BESTIARY-001-CASEMATES.md#cen10-r01--заражённые-узники) · REVIEW. CEN09-R01 USER_APPROVED; бродяга, беглец, цепник, проект оружия, рывка, дуги цепи, контригры, анимаций и чемпионов. PNG в Drive, lossless WebP в GitHub. Следующий этап CEN11 после приёмки. Не игровая интеграция.

[Грибные казематы I–II · TECH 0.10.0-rc.3](migration/reports/casemates/rc3/README.md) · REVIEW. [Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/3f64de48b2c7c3185f694bc4ef184f165c2435e2). В автономном файле F8 открывает настройки текущего забега, отдельные входы к боссу, яму и зал с двумя обязательными плитами. Контрольный seed 28. Этажи III–V и генерация врагов в этой итерации не менялись. Магазин остаётся на отдельной приёмке.

[Грибные казематы I–II · TECH 0.10.0-rc.2](migration/reports/casemates/rc2/README.md) · REWORK. [Игровой коммит](https://github.com/Azhconsult/The-Forgotten-Basement/commit/82e84c9a2ccef64c239118227fd472cc3bdeed85). RC1 возвращена на доработку. В dist/Casemates.html выберите F8 и seed 28. Проверяются размеры залов и предметов, переходы, проломы, бочка, монеты и отдельные комнаты с шипами. Магазин остаётся на отдельной приёмке.

[Грибные казематы I–II · TECH 0.10.0-rc.1](migration/reports/casemates/README.md) · REWORK. [Код](https://github.com/Azhconsult/The-Forgotten-Basement/commit/4ecfab81cab985c1b5d1a4f94e00428212cba5f5) · [CI](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/50989561869). После сборки откройте `dist/Casemates.html`. F8 открывает выбор seed, этажа, комнаты или объекта. Контрольный seed 28. C01–C09 приняты как прототипы. Замечания к игровому результату зафиксированы в RC2. Этажи III–V и опубликованный сайт без изменений.

[Герои C10 · TECH 0.9.8-rc.1](migration/reports/c10/README.md) · REVIEW. В игре 22 модели. Выбор по H, вкладка «Новые 12». Проверены 203 теста и автономный HTML. Ожидается оценка шести новых рас в городе и бою.

[Герои и боссы · TECH 0.9.7-rc.2](migration/reports/c09/game/README.md) · REVIEW. Десять базовых моделей C09 приняты и подключены к игре. В городе H открывает выбор героя, класса и 24 тренировочных боёв. Прогресс хранится отдельно от тренировочных наград. В основной кампании сохранён случайный выбор. [Проверка](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/50853456990) — 201/201, пройдены архивная и браузерная регрессии. Следующий этап после оценки интеграции — графика остальных классов.

Рабочая ветка dev/phaser-migration. [Разбойник C08](migration/reports/rogue/README.md) **TECH 0.9.6-rc.2** ожидает оценки. Обновлены лицо и шаг. Во дворе и в дуэлях клавиша V включает пробный полёт. [Автономный двор и дуэли](migration/reports/rogue/Rogue-Workshop.html). В Phaser включается через `?rogue=1`. В игре доступны C09 и C10. C07 сохраняется для сравнения. Основной сайт без изменений.

[Предыдущая игровая база](https://github.com/Azhconsult/The-Forgotten-Basement/commit/d78eb17bf73f7baa588f591e9daa54b554b2a337) **TECH 0.9.5-rc.6**. На приёмке прицеливание волн, окраска снарядов, помощники, рывки и инерция броска.

- Шипастый споронос и Страж грибницы — утверждённые ориентиры анимации; исправления оранжевых помощников приняты, интеграция выполнена. Статус всей игры не APPROVED.
- Двуглавый сморчок (prison-1-1) и Горящий панцирь (prison-1-3) — интегрированные кандидаты с обычной формой и пятью чемпионскими. Исходный облик восстановлен; процедурный Сморчок 0.9.4 отклонён, его экспериментальная ветка выведена из разработки и очищена в HEAD. У Сморчка новый [атлас](migration/art/095/morel/manifest.json) для шести форм. Визуал RC2 заменён по замечаниям к стыкам и источнику залпа.
- [Автономная дуэль](migration/reports/duo/Boss-Duels.html) · [протокол RC6](migration/reports/duo/README.md). [Проверка](https://github.com/Azhconsult/The-Forgotten-Basement/actions/runs/50385621011) выполнила сборку и офлайн-тест Chrome для 12 форм. В общем прогоне 181 из 183 тестов прошли. Обе ошибки тестов Стража устранены в 0.9.7-rc.2.
- Закрытая публикация № 8, TECH 0.9.2, [арена](https://forgotten-basement-lab-7b3a18.glossykumquat9.chatgpt.site/?arena); новый кандидат не опубликован. Откат № 7 /previous/.

[Приёмка](ACCEPTANCE.md) · [Незавершённые задачи](docs/development/BACKLOG.md) · [Блокеры](docs/development/BLOCKERS.md) · [Единый журнал](docs/development/CHANGELOG.md).
