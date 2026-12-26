# Changelog

## 0.5.0 — Тёмный периметр

- Удалён энергетический контур из инвентаря. Три игровых оружия, боезапас и восстановление запасов; 1–3/Q/колесо.
- Удерживаемый Shift — бег, выносливость тратится только при движении; после истощения нужно отпустить Shift и восстановиться.
- Два высокодетализированных оригинальных иллюстрированных набора поз рук и оружия (пистолет, карабин); дробовик — визуальный 3D-прототип, пока без такого уровня детализации.
- Новая анимация шагов, бега, отдачи, смены, абстрактного жеста перезарядки; кэш лёгких прозрачных кадров.
- Три различимых оригинальных синтетических игровых звуковых профиля, отдельные звуки действий, шаги и пространственные отражения.
- Объёмные архитектурные детали, глубина, материалы, освещение и менее плоская ASCII-графика. Низкий профиль оптимизирован отдельно.

### Verification

- 13/13 тестов: полное прохождение на 30/60 шагах симуляции, ограниченный боезапас, бег, истощение и восстановление выносливости.
- Все три GPU-района отрисованы на Mesa EGL без ошибок; кадры анимации и кэш проверены.
- 31 семейство аудиособытий прошло мок-тест; реальное звучание не прослушивалось.
- Браузер: запуск, подбор боезапаса, атака, бег с Shift, восстановление выносливости и перезарядка. Реальный AMD A8 ещё не проверен.

## 0.4.0 — Зона охоты

- Три вымышленных вида оружия с отдельным игровым балансом, ASCII-спрайтами с руками, анимациями отдачи, смены и перезарядки.
- Раскладка оружия и боезапаса по секторам, перенос инвентаря, выбор 1–4/Q/колесо, R или мобильные кнопки.
- 19 противников (5/6/8) вместо 6; повышены скорость и урон, тяжёлые враги устойчивы к непрерывному оглушению.
- Новые типы материалов, освещение, детали уровня, различимые значки находок, траектории игровых эффектов.
- Индикатор угрозы, читаемый боезапас и оригинальные звуки каждого игрового предмета.

### Verification

- 12/12 тестов, включая полную кампанию на 30/60 шагах симуляции, инвентарь, перезарядку и сложность.
- 72 новых GPU-меша и кадры GLES Mesa без ошибок; CPU-рендер проверен на всех трёх уровнях и при 16 анимированных противниках.
- Четыре визуально различимые находки, окклюзия, адаптивный бюджет. 30 семейств оригинальных звуков прошли мок-тесты; реальное звучание не прослушивалось.
- Браузерная проверка: пистолет при старте, подбор запасов, атака, перезарядка и смена; обнаружение и гибель при бездействии. Наблюдались до 60 FPS в Low (контрольный Chromium, не сам AMD A8).

## 0.3.0 — Контур сопротивления

- Новый анимированный контур FIELD-ARC и две перчатки; инерция, отдача, восстановление, взаимодействие и шкала заряда.
- Пять врагов с походкой или полётом, патрулями, фазами атаки, отступлением, реакцией на попадание и растворением.
- Импульс, волны и частицы в мире учитывают позицию и стены; новые сигналы попадания.
- Тяжёлая оригинальная разрядка, механические слои и различимые звуки противников.
- Удержание импульса, состояние контура, вражеские точки на радаре при обнаружении.
- Общий лёгкий viewmodel, кэш геометрии и спрайтов, адаптация качества Canvas.

### Verification

- 10/10 тестов логики, прохождение кампании на 30 и 60 шагах/с.
- 810 состояний GPU-моделей; компиляция шейдеров и реальные кадры Mesa EGL без ошибок.
- 280 кадров CPU-анимаций и проверки перекрытия четырёх видов мировых эффектов.
- 25 семейств звуковых событий проверены мок-тестом (реальное звучание не прослушивалось).
- В контрольном Chromium без WebGL: запуск, ходьба, удержание импульса, взаимодействие, ворота и переход в насосную, пауза. После оптимизации Low наблюдались 24–53 FPS, в последние два измерения 49 и 53 FPS, p95 33 мс. Это не гарантированный FPS на AMD A8.

## 0.2.0 — Протокол разлома

- True WebGL 1 perspective scene + GPU ASCII postprocessing. Original district geometry, animated creatures and opening gates.
- Separate optimized software raycaster with real bitmap ASCII cells and adaptive workload. Low profile for older laptops; additional medium/high profiles.
- Replaced abstract core-collection objectives with a small three-sector campaign. Clear direction and distance, gates, physical objects, emergency supplies, repair/rescue, and an extraction countdown.
- Five enemy archetypes, warning cues, updated first-person controls and pause/restart.
- Original spatial industrial ambience, distinct terrain footsteps and layered effects. No external downloads.
- Fixed-step simulation, cached minimap background, throttled HUD, FPS display.

### Verification

- 8 deterministic simulation tests pass, including full campaign completion at 30/60 simulation steps per second.
- All three GPU scene and postprocessing fixtures compiled/linked and rendered under Mesa EGL with no GL errors.
- In a 1363×936 cloud Chromium with WebGL unavailable, original Canvas version sampled 8–9 FPS during movement/turn (~150 ms p95). Final v0.2 low-mode fallback sampled 35–54 FPS during gameplay, with final reactor test at 52 FPS (~33 ms p95). Samples are not a sustained hardware benchmark; actual AMD A8 performance depends on CPU, graphics driver, browser, resolution, and background load.
- Browser interaction verified: launch, movement, pause/setting change, gate control, level transition.
