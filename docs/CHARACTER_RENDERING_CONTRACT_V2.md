# Character Rendering Contract v2 — Alpha 0.8

## Почему Alpha 0.7 ломалась

Проблема была не в одном CSS-offset. Номинальные «слои» содержали разные
цельные персонажи: тело уже включало лицо и одежду, face/eyes/clothes повторно
накладывались сверху, а pose-файлы растягивались под разные тела. Одинаковый
внешний размер `941×1672` не означал совпадение внутреннего origin. Talk был
увеличенным и обрезанным full-body. Автотесты проверяли наличие файлов, но не
геометрию содержимого.

## Canvas и root

| Representation | Canvas | Root | Назначение |
|---|---:|---:|---|
| `full_body` | `256×420` | `(128,410)` | Home и пространственные сцены |
| `portrait` | `280×350` | `(140,344)` | Talk и «Суетные мысли» |
| `bath_back` | `320×420` | `(160,410)` | ванная, вид со спины |
| `cleaning_pose` | `360×300` | `(184,286)` | уборка, `half_kneel_wipe` |

`root` стоящего персонажа — точка между стопами на floor line. Runtime имеет
право перемещать только root. Отдельные слои не получают собственные `top`,
`left`, `translate`, `scale`, `width` или `height`.

## Обязательные full-body anchors

| Anchor | X | Y | Anchor | X | Y |
|---|---:|---:|---|---:|---:|
| `root` | 128 | 410 | `floor` | 128 | 410 |
| `pelvis` | 128 | 224 | `chest` | 128 | 142 |
| `neck` | 128 | 96 | `head` | 128 | 62 |
| `face_center` | 128 | 65 | `eye_line` | 128 | 58 |
| `shoulder_l` | 94 | 112 | `shoulder_r` | 162 | 112 |
| `elbow_l` | 80 | 178 | `elbow_r` | 176 | 178 |
| `hand_l` | 84 | 238 | `hand_r` | 172 | 238 |
| `knee_l` | 110 | 316 | `knee_r` | 146 | 316 |
| `foot_l` | 110 | 407 | `foot_r` | 146 | 407 |
| `hair_anchor` | 128 | 43 | `held_item_anchor` | 174 | 226 |
| `horn_anchor_l` | 108 | 39 | `horn_anchor_r` | 148 | 39 |
| `wing_anchor_l` | 96 | 132 | `wing_anchor_r` | 160 | 132 |
| `tail_anchor` | 128 | 230 | `halo_anchor` | 128 | 20 |

Источник истины: `app/character-rendering-contract.ts`. Все значения целые.
`snapToPixel()` применяется к root, endpoint движения и layout anchors.
`integerPixelScale()` не допускает дробного увеличения production PNG.

## Production Z-order

1. хвост и сложенные крылья (`fantasy_back`);
2. уши и витые рога, которым нужен back-контакт с головой;
3. body core;
4. демонические рога, экспортированные к v2 horn anchors;
5. волосы;
6. нимб (`fantasy_front`);
7. state/interaction overlays сцены;
8. foreground mask.

Порядок хранится в данных `modularCharacterLayers()`, а не в случайных CSS
селекторах. В production stack отсутствуют старые face/eyes/clothes/pose PNG.

## Scene config кладбища

| Profile | Floor Y | Character scale | Perspective scale |
|---|---:|---:|---:|
| `mobile_portrait` | `1440/1672` | 1 | 0.90–1.00 |
| `tablet_portrait` | `1434/1672` | 1 | 0.90–1.00 |
| `desktop_preview` | `762/941` | 1 | 0.92–1.00 |

Idle anchors: `(0.42, 1440/1672)` и `(0.56, 1440/1672)`. Interaction anchors:
talk `0.58`, wash `0.69`, clean `0.36`, thoughts `0.62` по X на той же floor
plane. Две foreground masks закрывают нижние левую и правую части сцены.
Источник истины: `app/scene-geometry.ts`.

## Удалённые костыли

- повторное наложение baked face/eyes/clothes;
- horizontal/vertical растяжение pose-спрайтов;
- CSS-zoom full-body для крупного портрета;
- общий `941×1672` как ложная гарантия совместимости;
- независимые offsets головы, рогов, хвоста и крыльев;
- дробный runtime scale и субпиксельные movement endpoints;
- глобальные scanline, CRT/VHS, grid и screen-flicker overlays;
- программные полосы горизонта в signal-сцене;
- пересекающиеся hitbox ванной и уборки на кладбище.
- старый `build-modular-character-art.sh`, воспроизводивший несовместимые
  941×1672 слои.

## Ассеты

Финальные runtime-ассеты вертикального среза:

- `public/art/characters/v2/fullbody/` — 4 core, 5 hair, 11 fantasy;
- `public/art/activities/thoughts/` — portrait + 8 cloud symbols;
- `public/art/activities/clean/` — pose + 8 stain sprites;
- `public/art/activities/wash/` — bath pose, bathroom, foam foreground.

Мастер-исходники: `art-sources/character-v2/` и
`art-sources/activity-v2/` (компактный WebP). Воспроизводимый экспорт:
`scripts/build-character-v2-assets.sh`.

Старый каталог `public/art/characters/modular/` временно сохранён только как
миграционный источник для уже экспортированных слоёв. Production renderer на
него не ссылается; исходные 941×1672 атласы и неиспользуемые Home-пресеты удалены.

## Оставшиеся риски

1. Пятый body type (`Full`) ещё не экспортирован на v2 skeleton.
2. Нейтральная одежда пока запечена в body core; wardrobe art скрыт из рендера.
3. Talk и activity-позы отдельно нарисованы, но ещё не модульны по всему геному.
4. Нужны body-specific walk/turn/pose packs и animation arbiter.
5. После desktop/cloud QA остаётся финальный прогон на реальном iPhone/Android.

Отладочная ссылка `/?debugGeometry=1` показывает grid, 26 anchors и floor line;
в обычной игре слой не создаётся.
