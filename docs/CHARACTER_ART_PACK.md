# Character Art Pack — Alpha 0.8

Полный технический контракт, таблица якорей, scene config, список удалённых
костылей и рисков находятся в
[`CHARACTER_RENDERING_CONTRACT_V2.md`](./CHARACTER_RENDERING_CONTRACT_V2.md).

## Runtime pack

| Семейство | Количество | Canvas |
|---|---:|---:|
| body core | 4 | `256×420` |
| hair | 5 | `256×420` |
| fantasy back | 6 | `256×420` |
| fantasy mid | 4 | `256×420` |
| fantasy front | 1 | `256×420` |
| Thoughts portrait | 1 | `280×350` |
| Thought clouds | 8 | `128×96` |
| Cleaning pose | 1 | `360×300` |
| Dirt sprites | 8 | `128×96` |
| Bath pose | 1 | `320×420` |
| Bath foam | 1 | `448×224` |

Сборка выполняется `scripts/build-character-v2-assets.sh`. Мастер-арты активностей
хранятся в компактном WebP; runtime PNG экспортируются на точные canvas. Скрипт применяет
offset только во время экспорта несовместимого исходника демонических рогов;
в runtime все слои получают один root и нулевые offsets.

## Quarantine

Пак `public/art/characters/modular/` из Alpha 0.7 не является production art.
Он содержит baked-дубли, разные внутренние origins и растянутые pose-файлы.
Каталог оставлен только как миграционный источник для уже проверенных v2-слоёв;
`modularCharacterLayers()` его напрямую не использует. Старые 941×1672 атласы
и неиспользуемые ростовые пресеты удалены из текущего дерева.
