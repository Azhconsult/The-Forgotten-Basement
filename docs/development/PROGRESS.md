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
