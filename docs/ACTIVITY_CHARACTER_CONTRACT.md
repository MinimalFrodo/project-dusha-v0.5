# Activity Character Contract — Alpha 0.8

Активность не увеличивает Home-спрайт и не рисует персонажа CSS-геометрией.
Каждая постановка получает собственный canvas, позу и независимые FX.

## Layer order

`background → floor dirt/props back → activity character → body dirt/foam →
contact FX → props front → compact HUD`.

## Реализованный вертикальный срез

| Activity | Pose/canvas | Независимые объекты | Safe-zone |
|---|---|---|---|
| Thoughts | `thoughts_tension_medium`, `280×350` | 8 облаков `128×96` | лицо и руки свободны |
| Cleaning | `half_kneel_wipe`, `360×300` | 8 пятен `128×96` | пятна лежат под персонажем |
| Washing | `bath_back`, `320×420` | 7 body zones, фон, пена `448×224` | зоны только на спине |

### «Развеять суетные мысли»

Портрет находится в нижней части сцены. Облака размещаются в `top_left`,
`top_center`, `top_right`, `mid_left`, `mid_right`, `shoulder_outer_left` и
`shoulder_outer_right`. Это отдельные bitmap-объекты: eye, knot, heart, rain,
figure, lightning, moon и spiral. CSS-капсулы и белые чёрточки удалены.

### Уборка

Пятна — отдельные прозрачные PNG: splash, boot, dust, dry, oil, magic, foam и
wipe. Их Z-order ниже `half_kneel_wipe`, поэтому кнопка не рисуется на лице или
одежде. Персонаж имеет `pointer-events: none`, а невидимый hitbox пятна остаётся
доступным для тапа.

### Ванная

`bath_back` — отдельный вид со спины. Фон ванной не связан с локационным PNG.
Семь dotted body zones лежат на плечах, верхней, средней и нижней части спины.
Пена — авторский bitmap foreground, а не набор CSS-овалов.

## Required input для следующего этапа

Каждая активность должна получать:

- сохранённый `SoulAppearance` и outfit;
- semantic pose/expression ID;
- progress `0…1`;
- independent dirt/foam/steam/light masks;
- activity state `intro → loop → micro_reaction → result → outro`.

## Текущая граница

Activity-позы уже независимы от Home, но пока являются одним каноническим
production-паком. Они не повторяют все произвольные body/hair/fantasy сочетания
редактора. Следующий арт-этап — модульные portrait/activity layers на собственных
контрактах, а не возврат к crop/zoom full-body.
