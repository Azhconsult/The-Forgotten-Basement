# Воспроизведение H3

[Отчёт](../H3-REVIEW.md) · [Модели](roster.webp) · [Все формы](combinations.webp) · [Проверка PCK](win64-pck.log) · [Симуляция](simulation.log) · [Контрольные суммы](SHA256SUMS)

Снимки собраны из экспорта поз Godot вспомогательным CPU-рендерером. В матрице строки следуют порядку рас из галереи, колонки соответствуют SET01–09. Оригиналы 12 листов и их паспорта находятся в соседнем каталоге art-h3.

Для сборки нужны Python 3 и Godot 4.8 stable с Windows x64 export templates. Готовые игровые GLB и PNG хранятся в ветке. Команды из корня репозитория выполняются по очереди.

```bash
python godot4/build.py
python godot4/tests/offline/verify.py
cd godot4
godot --headless --main-pack out/Casemates.exe --fixed-fps 60 -- --check
godot --headless --fixed-fps 60 --script tests/offline/measure.gd
godot --disable-vsync -- --bench
godot --audio-driver Dummy --write-movie sets.avi --fixed-fps 24 -- --reel --forms
```

Вместо --forms можно передать --walk либо --powers. Последние две команды требуют графического вывода. Для нативного запуска под Windows из godot4 выполнить в PowerShell следующее.

```powershell
Start-Process .\out\Casemates.exe -ArgumentList '--headless --fixed-fps 60 --log-file H3.log -- --check' -Wait -PassThru
```

Для повторной генерации 22 моделей и 45 модулей из godot4 выполнить следующие команды с Blender 4.3.2. Генерация изменяет соответствующие BLEND и GLB. Для обычной сборки шаг пропускается.

```bash
blender -b --factory-startup --python-exit-code 1 -P models/forge.py -- scout kin h3
blender -b --factory-startup --python-exit-code 1 -P models/regalia.py
godot --headless --script models/bake.gd
python build.py --prepare
```

Для диагностических роликов без графического сервера нужны Linux, g++, libcairo.so.2 и FFmpeg. H2_PATH должен указывать на godot4 отдельной рабочей копии 4682fdc после выполнения python build.py --prepare. Текущий каталог — godot4 H3.

```bash
bash tests/offline/capture.sh walk powers forms matrix legacy
bash tests/offline/render.sh walk powers forms matrix legacy
bash tests/offline/compare.sh
```

Код движения и управления находится в src/rig.gd, src/gait.gd, src/room.gd и src/inspect.gd. События боя задают src/ancestry.gd, src/flight.gd и src/fight.gd. Состояние и крепления комплектов задают src/sets.gd и src/wardrobe.gd, эффекты — src/effects.gd. Параметры контрольной точки и ограничения перечислены в отчёте. Следующий коммит должен дополнить протокол фактическим результатом проверок Windows и Mesa.
