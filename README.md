# Душа — Alpha 0.8 «Визуальный фундамент»

Мобильная фэнтезийная веб-игра о потерянной цифровой Душе. Alpha 0.8 сохраняет
механику Alpha 0.7, но исключает несовместимый «франкенштейн»-пак и вводит
проверяемый Character Rendering Contract.

## Что исправлено

- full-body слои экспортируются на один прозрачный canvas `256×420`;
- общий `root/floor` находится в `(128, 410)`, все 26 якорей целочисленные;
- браузер перемещает и масштабирует только root, без отдельных CSS-offset;
- доступны четыре проверенных телосложения, пять причёсок и независимые
  уши, рога, нимб, крылья и хвосты;
- неподготовленные face/eyes/clothes/pose слои Alpha 0.7 исключены из рендера;
- кладбище имеет scene config, floor plane, idle/interaction anchors,
  perspective band и foreground masks;
- глобальные scanline/CRT/VHS/grid overlays удалены;
- «Суетные мысли» используют отдельный поясной портрет и семь авторских облаков;
- уборка использует отдельную позу и восемь bitmap-пятен в floor-layer;
- ванная использует отдельную позу со спины, собственный фон, body-зоны и
  отдельный слой пиксельной пены;
- hitbox ванной и уборки на кладбище больше не перекрывают друг друга;
- исходные атласы и воспроизводимый экспорт находятся в репозитории.

## Честная граница вертикального среза

Текущая Home-модель модульна и стабильна. Крупный portrait и activity-позы уже
нарисованы отдельно, но пока представляют одну каноническую Душу и не повторяют
каждую произвольную комбинацию редактора. Пятый тип тела, совместимая одежда,
модульные портреты, эмоции и покадровые анимации должны возвращаться только
после отдельного экспорта на тот же skeleton contract.

## Разработка

Требуется Node.js 22.13 или новее.

```bash
npm install
npm run dev
```

Проверки и обе production-сборки:

```bash
npm run lint
npm run typecheck
npm test
```

Полная пересборка нормализованных runtime-ассетов:

```bash
./scripts/build-character-v2-assets.sh
```

## Основные файлы

- `app/character-rendering-contract.ts` — canvas, root и обязательные якоря;
- `app/scene-geometry.ts` — профили layout и scene config кладбища;
- `app/soul-visual-system.ts` — разрешённый production stack;
- `app/SoulCanvas.tsx` — Phaser root-renderer и pixel snapping;
- `app/SoulPortrait.tsx` — отдельно нарисованный Talk-портрет;
- `public/art/characters/v2/` — проверенные full-body runtime-слои;
- `public/art/activities/` — персонажи, облака, грязь, фон и пена активностей;
- `art-sources/` — мастер-исходники для повторного экспорта;
- `docs/CHARACTER_RENDERING_CONTRACT_V2.md` — полный контракт и таблица якорей;
- `docs/ACTIVITY_CHARACTER_CONTRACT.md` — контракт активностей и риски.

Для QA можно открыть `/?debugGeometry=1`: экран покажет reference grid,
anchor points и floor line. В обычной игре отладочный слой отсутствует.

## Netlify

`netlify.toml` использует `npm run build:netlify` и каталог `dist-netlify`.
Alpha 0.8 не требует переменных окружения. Перед публикацией проверяются
пролог, смешанная внешность, Home, Talk, три активности, перезагрузка и экран
шириной около `390px`.
