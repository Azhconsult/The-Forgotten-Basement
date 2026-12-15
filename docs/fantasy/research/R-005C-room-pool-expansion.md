# R-005C — Expanded room pools and set sensitivity
Дата: 2026-12-15. Статус: проектные каталоги и абстрактные симуляции выполнены; игра не изменена.
## 1. Новые записи
[140 новых определений](../data/room-pool-expansion-items.json): IT-151…250, TR-041…080; точные квоты R-005B соблюдены. [Полный overlay 378](../data/room-loot-quality-expanded.json): 250 permanent +80 TR +24 PT +24 RU, включая прежние немедленные ресурсы. 378 уникальных ID и названий. 100 новых permanent и 40 TR имеют конкретный эффект, источник, Q, rarity, stage; weaponProfileId/visualSlot и stackRule где применимо. Текст эффекта не является исполняемой реализацией. Rarity для новых записей первоначально сопоставлена Q, но не второй RNG roll. Все новые записи later, не расширять технический срез автоматически. Исторический overlay и SHA предыдущих симуляций не изменены.
| Источник | Q1 | Q2 | Q3 | Q4 | Q5 | Всего |
|---|---:|---:|---:|---:|---:|---:|
| treasure | 12 | 20 | 17 | 8 | 3 | 60 |
| shop | 8 | 19 | 13 | 5 | 0 | 45 |
| boss | 9 | 11 | 10 | 8 | 2 | 40 |
| sanctuary | 0 | 8 | 9 | 7 | 4 | 28 |
| pact | 2 | 8 | 9 | 5 | 3 | 27 |
| trial | 0 | 8 | 13 | 6 | 3 | 30 |
| secret | 3 | 4 | 4 | 5 | 4 | 20 |
Всего Q1/Q2/Q3/Q4/Q5 =34/78/75/44/19. Ultra использует secret, не отдельные предметы. Все положительные permanent buckets заполнены при полном каталоге. У новых TR заполнены все ранее пустые положительные source/Q buckets (10→0); PT/RU имеют прежние 17 пустых buckets, effective tables с fallback записаны. Не выдумывать новый расходник при пустом пуле. 
## 2. Матрицы вероятностей v0.2
Открыты Q4 магазина (.1/.4/1/3/7%), Q5 boss (.05/.15/.5/1.5% ranks1–4), Q5 pact (.05/.2/.8/2/5%). Остальные проценты компенсированы из Q2/Q3, каждая строка 100%. Магазин Q5 отсутствует, финальный boss без permanent. TR Q4 у поддержанных неordinary источников rank2–5 .2/.5/1.5/3%; ordinary сохраняет Q1–Q3. 
| Source | I | II | III | IV | V |
|---|---|---|---|---|---|
| treasure | 64/27/7.5/1.4/0.1 | 49/34/13/3.6/0.4 | 34/37/21/7/1 | 22/34/30/11.5/2.5 | 12/29/38/16/5 |
| shop | 75/22.9/2/0.1/0 | 60/32.6/7/0.4/0 | 44/41/14/1/0 | 30/45/22/3/0 | 18/44/31/7/0 |
| boss | 58/31/9.45/1.5/0.05 | 43/36/16.85/4/0.15 | 29/36/26.5/8/0.5 | 18/33/33.5/14/1.5 | — |
| sanctuary | 0/87/11.8/1/0.2 | 0/73/22.3/4/0.7 | 0/55/33/10/2 | 0/40/41/15/4 | 0/28/44/20/8 |
| pact | 40/48/9.95/2/0.05 | 25/50/20.8/4/0.2 | 15/45/30.2/9/0.8 | 8/37/37/16/2 | 4/28/38/25/5 |
| trial | 0/86/12.4/1.5/0.1 | 0/72/22.5/5/0.5 | 0/54/34.5/10/1.5 | 0/38/42.5/16/3.5 | 0/26/44/24/6 |
| secret | 56/32/10/1.85/0.15 | 40/39/15/5.4/0.6 | 26/38/24/10/2 | 16/34/31/14/5 | 8/28/34/20/10 |
| ultra | 40/38/17/4.7/0.3 | 26/39/24/10/1 | 16/34/32/15/3 | 8/28/37/20/7 | 4/20/39/25/12 |
139 структурных проверок (129 строк, counts/coverage/quotas) прошли, а также проверка уникальности имён/ID и квот новых TR/permanent при создании. Веса, source eligibility, Q и rarity проектные, не факт фактического DPS.
## 3. Симуляции
[Основной скрипт](R-005C-simulate.cjs), [результаты](../data/room-loot-expanded-results.json). Исполнены 5×10000 =50000 условных забегов, 39×100000 условных draws, 10 проверок модели. Та же экономика/стратегии и seeds R-005B; новый IT169 однократный ключ учитывается, новый pet IT162 входит в cap. Полный каталог условно открыт. Никаких unlock rolls пока нет. Остальные эффекты новых permanent/TR, HP/мана, реальный бой/смертность, аксессуары в магазинах и special room, реальные geometry/AI не симулированы. Trial success .8, vow .6, ultra opportunity .1 — гипотезы, не измерения. При провале испытания модель может перейти к другой extra, а реальная смерть завершает run. Q ordinal, не DPS. 
| Scenario | permanent avg | any form | Rank1 Q4+ | Rank1 Q5 | Rank5 Q5 | any Q5/run | downgrade | empty |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| flat_rank3 | 13.590 | 5.91% | 22.83% | 2.67% | 1.83% | 10.37% | 0 | 2 |
| ranked_shop | 13.585 | 6.11% | 4.49% | 0.21% | 8.62% | 16.58% | 0 | 2 |
| ranked_special | 13.729 | 5.59% | 4.64% | 0.22% | 10.72% | 20.6% | 0 | 8 |
| ranked_quality | 13.678 | 5.57% | 5.26% | 0.25% | 15.78% | 27.72% | 1 | 0 |
| ranked_rush | 7.971 | 3.9% | 3.15% | 0.17% | 4.85% | 10.36% | 0 | 0 |
Ranked_shop: 13.5739→13.5852 permanent, Q5 ранга1 .19→.21%, ранга5 7.66→8.62%. Q4+ rank1 4.45→4.49%. Пустые предложения 1361→2, downgrade 308→0 на 10000 runs. Это сравнение совокупного расширения каталога и новых матриц (не чистый эффект одного фактора). Cap14/run,3/rank1, one extra, no upward fallback, цены/pet cap прошли. Среднее Q по rank1–5 1.5521/1.7166/2.0342/2.3395/2.6007. Не означает соответствующее увеличение урона. 
## 4. Комплекты
[Скрипт чувствительности](R-005C-set-sensitivity.cjs), [результаты](../data/room-loot-expanded-set-sensitivity.json). 3×10000=30000 условных забегов, повторно 3.9 млн draws, 10 проверок, в том числе идентичность loot sources при одинаковом seed и разных membership. Общая база 61 членство (43 исходных +18 кандидатов R-011A). Новые элементы тематически/механически связаны с комплектами, не всегда одинаковое число (cold и pet ограничены реальными новыми эффектами; SET02 — lowHP/risk ветка, не новая механика огня). 
| Scenario | memberships | any form | permanent avg | any Q5 |
|---|---:|---:|---:|---:|
| set_plus0 | 61 | 6.11% | 13.5852 | 16.58% |
| set_plus2 | 79 | 12.69% | 13.5852 | 16.58% |
| set_plus4 | 92 | 15.88% | 13.5852 | 16.58% |
Кандидат up to4 (92 членства, +31 к 61; 15.88% форм в shop_first) достигает нижней границы ранее заданного 15–35% диапазона. Не вводить гарантированную форму и не повышать количество предметов. Membership веса остаются 1. Все новые ID зафиксированы в sensitivity JSON; проверить тематическую целостность и реальную доступность, не изменять sets-draft.json до утверждения. Метапрогресс IDEA-001 изменит эти частоты, нужна отдельная симуляция частично закрытого каталога.
## 5. Effect review backlog
Explicit adapters: IT167/168/198/213/225/237/238/248/250 and others, conflicts with emission/delivery/split; resolve compatible adapters, per-root/per-target budget, phase event one-shot; no new roots or recursive proc. Distinguish D_cast budget per target vs per cast; physical-time tests R-014 remain necessary. Shared ledgers: HP↔mana, healing cap, shield cap2, price min1, purchase discounts, vampire eligible kills, counters on actual new rooms, no retroactive gain. All acquired item effects persist per old contract; TR equipped only, swap cannot refresh ledgers. IT236 and TR079 reward after future completed trial, not retroactive to their acquisition. Delivery adapters and fractional HP/conditional snapshot semantics are unresolved implementation contracts. No actual damage balance, artwork, geometry, runtime changes. Update art registry at consolidation (140 new icons and associated layers/VFX, prior 563 registry unchanged); review 17 empty consumable buckets separately.
## 6. IDEA-001, user-requested deferred idea
[Item unlocks](IDEA-001-item-unlocks.md). Guaranteed unlock and rare first drop on a specific boss; before drop absent in ordinary pools and no achievement; after first drop available in subsequent runs on every eligible rank under room/quality rules. Example Посох Аполиона only illustrative; no name/ID/percentage assigned. Do not silently add this idea to approved mechanics or current probabilities. Include in consolidated TZ later, including first-drop transaction, save and unlock filtering, probability tests and achievement. No permanent stat gain.
## 7. Summary and next steps
R-005C created actual 140 design entries, updated matrix overlay, 80000 conditional runs and 7.8 million quality draws (same 39 rows repeated), 10/10 checks in each simulation plus 139 structural checks. Not 80000 game playthroughs. New final target catalogue 378 types and 50 trial guardians previously specified. No source code/main/dev/v0.2 changes. Next consolidate contradictions and R-015 IP/name/publication, then implementation in separately authorized branch. Further effect-level DPS and unlock balance remain outstanding.