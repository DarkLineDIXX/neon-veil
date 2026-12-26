# Changelog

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
