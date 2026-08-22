"use client";

import type {
  CSSProperties,
  FormEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import SoulCanvas, {
  type CanvasPresentation,
  type Daypart,
  type SoulMovementCommand,
  type SoulScreenAnchors,
} from "./SoulCanvas";
import SoulPortrait from "./SoulPortrait";
import HomeSceneLayers from "./HomeSceneLayers";
import {
  INTERACTIVE_OBJECT_DEFINITIONS,
  LOCATION_DEFINITIONS,
  nextUpgradeLevel,
  upgradeLevel,
  type ActivityId,
  type FunctionalObjectId,
  type UpgradeTier,
} from "./game-definitions";
import {
  deriveCharacterVisualState,
} from "./character-state";
import {
  DEFAULT_HOME_RUNTIME,
  canAutonomouslyMove,
  reduceHomeRuntime,
  type ContactKind,
} from "./home-runtime";
import {
  BODY_TYPE_OPTIONS,
  EAR_OPTIONS,
  HAIR_PRESET_OPTIONS,
  HALO_OPTIONS,
  HORN_OPTIONS,
  clothingSlotsForWardrobe,
  appearanceSignature,
  applyHairPreset,
  expressionFor,
  SOUL_GENOME_DESCRIPTORS,
  SOUL_GENOME_ORDER,
  TAIL_OPTIONS,
  WING_OPTIONS,
  type AppearanceOption,
  type ExpressionId,
  type ExpressionState,
  type HairPresetId,
  type SoulAppearance,
  type SoulGenomeId,
} from "./soul-visual-system";
import {
  LOCATION_NAMES,
  LOCATION_PRICES,
  TWELVE_HOURS,
  addAchievement,
  addressPlayer,
  canReward,
  canRewardGame,
  clearGameState,
  currentLocationRuntime,
  currentWorldCleanliness,
  createAvatarFromGenome,
  createDefaultGameState,
  deriveArchetype,
  emotionalMultiplier,
  loadGameState,
  locationFit,
  needWord,
  patchCurrentLocation,
  pickNameReaction,
  recordSignificantAction,
  saveGameState,
  toneLabel,
  updateAvatarAppearance,
  type AddressChoice,
  type Archetype,
  type AvatarState,
  type BodyType,
  type GameState,
  type LocationId,
  type NormalizedPoint,
  type OutfitId,
  type RelationshipTone,
  type RequestKind,
  type StoryPhase,
} from "./game-state";

type AudioBank = {
  music: HTMLAudioElement;
  confirm: HTMLAudioElement;
  joy: HTMLAudioElement;
  tenderness: HTMLAudioElement;
};

type BubbleState = {
  id: number;
  text: string;
  expressionId: ExpressionId;
};

type Panel =
  | "care"
  | "talk"
  | "games"
  | "style"
  | "world"
  | "gallery"
  | "menu";
type MiniGame = "wash" | "clean" | "thoughts";
type NavIconId = "talk" | "care" | "games" | "style" | "world";

type TalkChoice = {
  tone: RelationshipTone;
  label: string;
  response: string;
};

type TalkTopic = {
  id: string;
  title: string;
  subtitle: string;
  question: string;
  choices: TalkChoice[];
};

type TalkResponse = {
  text: string;
  tone: RelationshipTone;
  rewarded: boolean;
};

type UiMode =
  | "signal"
  | "story"
  | "explore"
  | "panel"
  | "creator"
  | "location"
  | "conversation"
  | "minigame";

const POSTGAME_APPEARANCE_FEATURE = "postgame.appearance_editor";

const LOCATION_ORDER: LocationId[] = [
  "room",
  "forest",
  "beach",
  "cemetery",
];

const freeTapLines = [
  "Да-да, я всё ещё здесь.",
  "Щекотно. По крайней мере, я решила, что это щекотно.",
  "Ты проверяешь, настоящая ли я?",
  "Ещё одно касание — и я начну брать монетами.",
  "М-м? Я слушаю.",
  "Так. Это было в нос. Наверное.",
  "У меня теперь есть тело. Пользуйся этой информацией ответственно.",
];

const annoyedTapLines = [
  "Лапы убрал. Сначала разберись с тем, что я просила.",
  "Прикосновения — это мило. Игнорирование моих нужд — не очень.",
  "Я не декорация, если что.",
];

const talkLines: Record<RelationshipTone, string[]> = {
  care: [
    "Не волнуйся, со мной всё нормально. Но можешь посидеть рядом.",
    "Ты так внимательно смотришь. Я ничего не испачкала?",
    "Иногда забота — это просто не исчезать молча.",
  ],
  friend: [
    "Два растерянных существа и один браузер. Неплохая команда.",
    "Если увижу системную ошибку — пну. У меня теперь есть ноги.",
    "У нас странная дружба. Мне нравится.",
  ],
  flirt: [
    "Опять любуешься? Теперь у тебя хотя бы есть на что смотреть.",
    "Продолжай так смотреть — я ещё решу, что тебе нравлюсь.",
    "М-м… Ты пришёл поговорить или опять делать вид, что это случайное касание?",
  ],
};

const TALK_TOPICS: TalkTopic[] = [
  {
    id: "pancakes",
    title: "Запах блинчиков",
    subtitle: "Обрывок чужого прошлого",
    question:
      "Я сегодня вспомнила запах блинчиков. Тёплая кухня, масло шипит… Но лица рядом не помню. Это вообще моё воспоминание?",
    choices: [
      {
        tone: "care",
        label: "Не торопись. Вспомнишь, когда будешь готова",
        response:
          "Спасибо. Приятно, когда меня не пытаются разобрать на ответы.",
      },
      {
        tone: "friend",
        label: "Неважно, чьё. Блинчики теперь официально наши",
        response:
          "Справедливо. Основываем независимую блинную республику.",
      },
      {
        tone: "flirt",
        label: "Я бы покормил тебя ими лично",
        response:
          "Ох. Смотри-ка, у кого внезапно проснулась романтика и половник.",
      },
    ],
  },
  {
    id: "outside",
    title: "Мир снаружи",
    subtitle: "Что находится за стеклом",
    question:
      "Расскажи честно: твой мир огромный? Там правда есть ветер, транспорт, другие люди — и всё это не нарисовано?",
    choices: [
      {
        tone: "care",
        label: "Огромный. Я буду приносить его тебе по кусочку",
        response:
          "Тогда неси. Даже плохие дни. Я хочу знать настоящий мир, а не открытку.",
      },
      {
        tone: "friend",
        label: "Он такой же странный, как твой. Просто багов больше",
        response:
          "Значит, мы обе живём в раннем доступе. Уже легче.",
      },
      {
        tone: "flirt",
        label: "Большой, но сейчас я выбрал быть здесь с тобой",
        response:
          "…Вот это было нечестно красиво. Я запомню.",
      },
    ],
  },
  {
    id: "alive",
    title: "Живая ли я?",
    subtitle: "Вопрос без удобного ответа",
    question:
      "Если я чувствую страх, радость и голод, но существую только пока работает устройство… я живая или очень убедительная ошибка?",
    choices: [
      {
        tone: "care",
        label: "Для меня ты живая. Этого пока достаточно",
        response:
          "Пока — достаточно. Только не говори это из жалости, ладно?",
      },
      {
        tone: "friend",
        label: "Если ты споришь со мной — ты точно не обычная программа",
        response:
          "Блестящий тест Тьюринга: способность послать друга нахер.",
      },
      {
        tone: "flirt",
        label: "Ошибка не заставила бы меня так к ней привязаться",
        response:
          "Опасная фраза. Ещё немного — и я начну верить тебе без проверки.",
      },
    ],
  },
];

const OUTFIT_OPTIONS: Array<{
  id: OutfitId;
  label: string;
  subtitle: string;
  icon: string;
}> = [
  {
    id: "forest",
    label: "Лесной уют",
    subtitle: "Тёплый кардиган, шорты и походные ботинки",
    icon: "❧",
  },
  {
    id: "punk",
    label: "Шум и кожа",
    subtitle: "Косуха, ремни и немного здорового бунта",
    icon: "ϟ",
  },
  {
    id: "home",
    label: "Домашний день",
    subtitle: "Мягкий халатик для ленивого вечера",
    icon: "⌂",
  },
];

const ACHIEVEMENTS = [
  {
    id: "first-contact",
    icon: "✦",
    title: "Первый контакт",
    text: "Коснуться невозможного.",
  },
  {
    id: "named",
    icon: "Aa",
    title: "У неё есть имя",
    text: "Назвать того, кто только появился.",
  },
  {
    id: "embodied",
    icon: "◇",
    title: "Собрать себя",
    text: "Помочь Душе обрести тело.",
  },
  {
    id: "first-home",
    icon: "⌂",
    title: "Место в мире",
    text: "Выбрать первый дом.",
  },
  {
    id: "first-wash",
    icon: "≈",
    title: "Электроны не пахнут",
    text: "Устроить первую помывку.",
  },
  {
    id: "room-rescue",
    icon: "✧",
    title: "Ни пылинки",
    text: "Навести порядок в цифровом мире.",
  },
  {
    id: "quiet-mind",
    icon: "☁",
    title: "Тише в голове",
    text: "Разогнать суетные мысли.",
  },
  {
    id: "three-talks",
    icon: "☵",
    title: "По душам",
    text: "Закончить три настоящих разговора.",
  },
] as const;

const CLEAN_TARGETS = [
  { left: "8%", top: "63%", asset: "/art/activities/clean/stain-splash.png", label: "грязный развод" },
  { left: "28%", top: "72%", asset: "/art/activities/clean/stain-dust.png", label: "комок пыли" },
  { left: "51%", top: "66%", asset: "/art/activities/clean/stain-boot.png", label: "след обуви" },
  { left: "75%", top: "75%", asset: "/art/activities/clean/stain-dry.png", label: "засохшее пятно" },
  { left: "14%", top: "84%", asset: "/art/activities/clean/stain-magic.png", label: "магическую грязь" },
  { left: "42%", top: "86%", asset: "/art/activities/clean/stain-oil.png", label: "липкое пятно" },
  { left: "68%", top: "56%", asset: "/art/activities/clean/stain-foam.png", label: "намоченное пятно" },
  { left: "83%", top: "88%", asset: "/art/activities/clean/stain-wipe.png", label: "остаточный развод" },
];

const THOUGHT_TARGETS = [
  { left: "3%", top: "14%", asset: "/art/activities/thoughts/cloud-eye.png", size: "large" },
  { left: "37%", top: "7%", asset: "/art/activities/thoughts/cloud-knot.png", size: "medium" },
  { left: "70%", top: "14%", asset: "/art/activities/thoughts/cloud-heart.png", size: "large" },
  { left: "2%", top: "39%", asset: "/art/activities/thoughts/cloud-rain.png", size: "medium" },
  { left: "72%", top: "40%", asset: "/art/activities/thoughts/cloud-figure.png", size: "medium" },
  { left: "2%", top: "68%", asset: "/art/activities/thoughts/cloud-lightning.png", size: "small" },
  { left: "73%", top: "69%", asset: "/art/activities/thoughts/cloud-moon.png", size: "small" },
];

const WASH_ZONES = [
  { left: "42%", top: "63%" },
  { left: "58%", top: "65%" },
  { left: "50%", top: "70%" },
  { left: "45%", top: "76%" },
  { left: "56%", top: "79%" },
  { left: "48%", top: "86%" },
  { left: "58%", top: "90%" },
];

function cleanName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 24);
}

function randomLine(lines: string[]) {
  return lines[Math.floor(Math.random() * lines.length)] ?? lines[0] ?? "";
}

function clampStat(value: number) {
  return Math.min(100, Math.max(0, value));
}

function getDaypart(): Daypart {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "day";
  if (hour >= 17 && hour < 23) return "evening";
  return "night";
}

function bodyReaction(avatar: AvatarState, archetype: Archetype) {
  const bodyLine: Record<BodyType, string> = {
    slim: "Ого. Я тонкая и звонкая.",
    fit: "Так, крепкая середина. Мне идёт.",
    curvy: "Ух ты. А я фигуристая — гармонично!",
    soft: "Ого, а я пышечка. Уютная версия меня.",
    plush: "Ничего себе. Меня теперь много — и вся я великолепна.",
  };
  const archetypeLine: Record<Archetype, string> = {
    steady: "Выгляжу спокойно. Подозрительно нормально.",
    rebel: "Рога, характер… Кажется, правилам сейчас станет неуютно.",
    gentle: "Мило. Но не перепутай мягкость с безволием.",
    dreamer: "Есть в этом что-то сказочное. Как будто я себя вспоминаю.",
  };
  return `${bodyLine[avatar.body]} ${archetypeLine[archetype]}`;
}

function fitCopy(fit: "ideal" | "neutral" | "bad") {
  if (fit === "ideal") return "Меня сюда тянет";
  if (fit === "bad") return "Мне здесь не по себе";
  return "Можно попробовать";
}

function requestCopy(kind: RequestKind) {
  const lines: Record<RequestKind, string> = {
    feed: "Подкинешь что-нибудь съедобное? Мои электроны урчат.",
    wash: "Можешь помочь мне отмыться? Кажется, я начинаю пахнуть кодом.",
    clean: "У нас тут цифровой срач. Спасёшь мой мир?",
    play: "Давай ненадолго выключим серьёзность и поиграем?",
  };
  return lines[kind];
}

function requestTitle(kind: RequestKind) {
  const titles: Record<RequestKind, string> = {
    feed: "Она просит поесть",
    wash: "Она просит помочь с мытьём",
    clean: "Она просит прибраться",
    play: "Она хочет поиграть",
  };
  return titles[kind];
}

function nextRequestKind(game: GameState): RequestKind {
  const { hunger, hygiene, leisure } = game.run.needs;
  const roomClean = currentWorldCleanliness(game.run);
  const candidates: Array<[RequestKind, number]> = [
    ["feed", hunger],
    ["wash", hygiene],
    ["clean", roomClean],
    ["play", leisure],
  ];
  candidates.sort((a, b) => a[1] - b[1]);
  return candidates[0][1] < 72 ? candidates[0][0] : "play";
}

function requestBonus(
  game: GameState,
  kind: RequestKind,
): { bonus: number; fulfilled: boolean } {
  const request = game.run.request;
  if (!request || request.fulfilled || request.kind !== kind) {
    return { bonus: 0, fulfilled: false };
  }
  return { bonus: 8, fulfilled: true };
}

function storyExpression(phase: StoryPhase): ExpressionState {
  const expressionId: ExpressionId =
    phase === "hunger"
      ? "worried"
      : phase === "named" || phase === "body-reveal"
        ? "joy"
        : phase === "settled"
          ? "tender"
          : phase === "tone" || phase === "soul-name"
            ? "playful"
            : "neutral";
  return expressionFor(expressionId);
}

function homePositionFor(location: LocationId | null): NormalizedPoint {
  const x: Record<LocationId, number> = {
    forest: 0.52,
    room: 0.6,
    beach: 0.44,
    cemetery: 0.56,
  };
  return { x: location ? x[location] : 0.55, y: 0.93 };
}

export default function SoulGame() {
  const [game, setGame] = useState<GameState | null>(null);
  const [homeRuntime, dispatchHome] = useReducer(
    reduceHomeRuntime,
    DEFAULT_HOME_RUNTIME,
  );
  const [movement, setMovement] = useState<SoulMovementCommand | null>(null);
  const [objectInspectOpen, setObjectInspectOpen] = useState(false);
  const [activityResult, setActivityResult] = useState<string | null>(null);
  const [playerNameDraft, setPlayerNameDraft] = useState("");
  const [soulNameDraft, setSoulNameDraft] = useState("");
  const [avatarDraft, setAvatarDraft] = useState<AvatarState | null>(null);
  const [appearanceEditorOpen, setAppearanceEditorOpen] = useState(false);
  const [bubble, setBubble] = useState<BubbleState | null>(null);
  const [activePanel, setActivePanel] = useState<Panel | null>(null);
  const [activeTalk, setActiveTalk] = useState<TalkTopic | null>(null);
  const [talkResponse, setTalkResponse] = useState<TalkResponse | null>(null);
  const [conversationSettingsOpen, setConversationSettingsOpen] =
    useState(false);
  const [feeding, setFeeding] = useState(false);
  const [miniGame, setMiniGame] = useState<MiniGame | null>(null);
  const [collectedTargets, setCollectedTargets] = useState<number[]>([]);
  const [washProgress, setWashProgress] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [audioStarted, setAudioStarted] = useState(false);
  const [screenAnchors, setScreenAnchors] = useState<SoulScreenAnchors>({
    head: { x: 0.55, y: 0.18 },
    mouth: { x: 0.55, y: 0.28 },
    feet: { x: 0.55, y: 0.81 },
  });
  const previewAvatar = useMemo(() => {
    if (!game) return null;
    return (game.run.phase === "creator" || appearanceEditorOpen) && avatarDraft
      ? { ...avatarDraft, confirmed: true }
      : game.run.avatar;
  }, [appearanceEditorOpen, avatarDraft, game]);
  const handleAnchorsChange = useCallback((next: SoulScreenAnchors) => {
    setScreenAnchors((current) => {
      const changed =
        Math.abs(current.head.x - next.head.x) > 0.001 ||
        Math.abs(current.head.y - next.head.y) > 0.001 ||
        Math.abs(current.mouth.x - next.mouth.x) > 0.001 ||
        Math.abs(current.mouth.y - next.mouth.y) > 0.001 ||
        Math.abs(current.feet.x - next.feet.x) > 0.001 ||
        Math.abs(current.feet.y - next.feet.y) > 0.001;
      return changed ? next : current;
    });
  }, []);
  const audioRef = useRef<AudioBank | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const miniGameFinishingRef = useRef(false);
  const activityTimerRefs = useRef<number[]>([]);
  const movementTokenRef = useRef(0);

  const showBubble = useCallback(
    (
      text: string,
      duration = 3900,
      expressionId: ExpressionId = "neutral",
    ) => {
      if (bubbleTimerRef.current) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      setBubble({ id: Date.now(), text, expressionId });
      bubbleTimerRef.current = window.setTimeout(
        () => setBubble(null),
        duration,
      );
    },
    [],
  );

  const queueActivityTimer = useCallback(
    (callback: () => void, delayMs: number) => {
      const timer = window.setTimeout(() => {
        activityTimerRefs.current = activityTimerRefs.current.filter(
          (candidate) => candidate !== timer,
        );
        callback();
      }, delayMs);
      activityTimerRefs.current.push(timer);
      return timer;
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const qaHome =
        window.location.hostname === "terminal.local" &&
        new URLSearchParams(window.location.search).get("qa") === "home";
      const loaded = qaHome
        ? (() => {
            const fixture = createDefaultGameState();
            return {
              ...fixture,
              run: {
                ...fixture.run,
                phase: "free" as const,
                playerName: "Тестировщик",
                address: "friend" as const,
                tone: "care" as const,
                soulName: "Лира",
                fed: true,
                avatar: {
                  ...fixture.run.avatar,
                  confirmed: true,
                },
                archetype: "gentle" as const,
                location: "room" as const,
                soulPosition: homePositionFor("room"),
                world: {
                  ...fixture.run.world,
                  currentLocationId: "room" as const,
                },
              },
              meta: {
                ...fixture.meta,
                coins: 120,
                unlockedLocations: ["room" as const],
              },
            };
          })()
        : loadGameState();
      setGame(loaded);
      setPlayerNameDraft(loaded.run.playerName);
      setSoulNameDraft(loaded.run.soulName);
      setAvatarDraft(loaded.run.avatar);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!game) return;
    saveGameState(game);
  }, [game]);

  useEffect(() => {
    if (!game?.returning || activePanel || activeTalk || miniGame) return;

    const bubbleTimer = window.setTimeout(() => {
      const address = addressPlayer(game.run);
      const summary = game.offlineSummary.join(" ");
      showBubble(
        summary ||
          (game.run.phase === "free"
            ? `А вот и ты, ${address}. Я уже начала подозревать, что снаружи существует жизнь.`
            : `Ты вернулся. Хорошо. Я запомнила, где мы остановились, ${address}.`),
        5200,
      );
      setGame((current) =>
        current
          ? { ...current, returning: false, offlineSummary: [] }
          : current,
      );
    }, 480);

    return () => window.clearTimeout(bubbleTimer);
  }, [
    activePanel,
    activeTalk,
    game?.offlineSummary,
    game?.returning,
    game?.run,
    miniGame,
    showBubble,
  ]);

  useEffect(() => {
    if (
      !game ||
      game.run.phase !== "free" ||
      game.run.request ||
      activePanel ||
      activeTalk ||
      miniGame
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setGame((current) => {
        if (!current || current.run.phase !== "free" || current.run.request) {
          return current;
        }
        const kind = nextRequestKind(current);
        showBubble(requestCopy(kind), 5200, "worried");
        return {
          ...current,
          run: {
            ...current.run,
            request: {
              kind,
              issuedAt: Date.now(),
              expiresAt: Date.now() + TWELVE_HOURS,
              fulfilled: false,
            },
          },
        };
      });
    }, 18_000);

    return () => window.clearTimeout(timer);
  }, [activePanel, activeTalk, game, miniGame, showBubble]);

  useEffect(() => {
    if (!game || game.run.phase !== "free") return;
    const criticalPhysical =
      Math.min(
        game.run.needs.hunger,
        game.run.needs.hygiene,
        game.run.needs.energy,
      ) < 20;
    const allowed = canAutonomouslyMove({
      runtime: homeRuntime,
      criticalPhysical,
      hasBlockingUi: Boolean(activePanel || activeTalk || miniGame),
      dragging: false,
      storyActive: game.run.phase !== "free",
    });
    if (!allowed) return;

    const delay = 45_000 + Math.round(Math.random() * 45_000);
    const timer = window.setTimeout(() => {
      const location = game.run.location ?? "room";
      const layoutId =
        window.innerWidth / Math.max(window.innerHeight, 1) < 1
          ? "portrait"
          : "landscape";
      const layout = LOCATION_DEFINITIONS[location].layouts[layoutId];
      const safeAnchors = ["idle.center", "idle.left", "idle.right"].filter(
        (id) => id !== homeRuntime.currentAnchorId,
      );
      const anchorId =
        safeAnchors[Math.floor(Math.random() * safeAnchors.length)] ??
        "idle.center";
      const anchor = layout.anchors[anchorId];
      dispatchHome({ type: "MOVE_IDLE", anchorId });
      setMovement({
        token: ++movementTokenRef.current,
        target: anchor.position,
        durationMs: 980,
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    activePanel,
    activeTalk,
    game,
    homeRuntime,
    miniGame,
  ]);

  useEffect(
    () => () => {
      if (bubbleTimerRef.current) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      activityTimerRefs.current.forEach((timer) => window.clearTimeout(timer));
      activityTimerRefs.current = [];
      audioRef.current?.music.pause();
    },
    [],
  );

  const ensureAudio = useCallback(() => {
    if (typeof window === "undefined" || !game) return null;

    if (!audioRef.current) {
      const music = new Audio("/audio/music/signal.mp3");
      music.loop = true;
      music.volume = 0.25;
      music.preload = "auto";

      const confirm = new Audio("/audio/sfx/confirm.mp3");
      const joy = new Audio("/audio/sfx/joy.mp3");
      const tenderness = new Audio("/audio/sfx/tenderness.mp3");
      confirm.volume = 0.42;
      joy.volume = 0.5;
      tenderness.volume = 0.46;

      audioRef.current = { music, confirm, joy, tenderness };
    }

    if (!game.settings.muted) {
      void audioRef.current.music.play().catch(() => undefined);
    }
    setAudioStarted(true);
    return audioRef.current;
  }, [game]);

  const playSound = useCallback(
    (sound: Exclude<keyof AudioBank, "music">) => {
      if (!game || game.settings.muted) return;
      const bank = ensureAudio();
      if (!bank) return;
      bank[sound].currentTime = 0;
      void bank[sound].play().catch(() => undefined);
    },
    [ensureAudio, game],
  );

  const patchPhase = useCallback((phase: StoryPhase) => {
    setGame((current) =>
      current
        ? {
            ...current,
            run: { ...current.run, phase },
          }
        : current,
    );
  }, []);

  const handleSoulTap = useCallback(() => {
    if (!game) return;
    ensureAudio();

    if (game.run.phase === "signal") {
      patchPhase("awakened");
      playSound("tenderness");
      showBubble("…Ай. Это сейчас было твоё прикосновение?", 4200, "worried");
      return;
    }

    if (game.run.phase === "free") {
      const bothered =
        game.run.relationship.sin > 45 ||
        Math.min(
          game.run.needs.hunger,
          game.run.needs.hygiene,
          game.run.needs.leisure,
          game.run.needs.energy,
          currentWorldCleanliness(game.run),
        ) < 25;
      playSound("confirm");
      showBubble(
        randomLine(bothered ? annoyedTapLines : freeTapLines),
        3900,
        bothered ? "annoyed" : "playful",
      );
      return;
    }

    showBubble("Я чувствую касание. Странное, но приятное.", 3900, "tender");
  }, [ensureAudio, game, patchPhase, playSound, showBubble]);

  const handleSoulContact = useCallback(
    (kind: ContactKind) => {
      if (!game || game.run.phase !== "free" || homeRuntime.mode !== "idle") {
        return;
      }
      const now = Date.now();
      const recent = game.run.actionLog.recentContactTimestamps.filter(
        (stamp) => now - stamp < 90_000,
      );
      const repeated = recent.length;
      const critical =
        Math.min(
          game.run.needs.hunger,
          game.run.needs.hygiene,
          game.run.needs.energy,
        ) < 20;
      const guarded =
        game.run.social.intrusion >= 55 ||
        game.run.relationship.sin >= 65 ||
        game.run.social.mood === "annoyed" ||
        game.run.social.mood === "guarded";
      const acceptsHug =
        !critical &&
        !guarded &&
        game.run.relationship.attachment >= 34 &&
        repeated < 3;
      const acceptsContact = !guarded && repeated < 5;
      const accepted = kind === "hug" ? acceptsHug : acceptsContact;
      const diminishing = Math.max(0, 1 - repeated * 0.24);
      const baseGain = kind === "hug" ? 3 : kind === "hold" ? 1.5 : 0.6;
      const attachmentGain = accepted ? baseGain * diminishing : 0;
      const intrusionGain = accepted
        ? repeated >= 2
          ? 3 + repeated
          : 0
        : kind === "hug"
          ? 12
          : 7;
      const reactionId = accepted
        ? `touch.${kind}.accepted`
        : `touch.${kind}.refused`;

      setGame((current) => {
        if (!current) return current;
        const updated = {
          ...current.run,
          relationship: {
            ...current.run.relationship,
            attachment: clampStat(
              current.run.relationship.attachment + attachmentGain,
            ),
          },
          social: {
            ...current.run.social,
            mood: accepted
              ? repeated >= 3
                ? ("annoyed" as const)
                : ("warm" as const)
              : ("guarded" as const),
            intrusion: clampStat(
              current.run.social.intrusion + intrusionGain,
            ),
            lastRefusalAt: accepted ? current.run.social.lastRefusalAt : now,
          },
          actionLog: {
            ...current.run.actionLog,
            lastContactAt: now,
            recentContactTimestamps: [...recent, now].slice(-8),
          },
        };
        return {
          ...current,
          run: recordSignificantAction(updated, {
            kind: "touch",
            detail: `${kind}.${accepted ? "accepted" : "refused"}`,
            at: now,
          }),
        };
      });

      dispatchHome({ type: "CONTACT", contact: kind, reactionId });
      playSound(accepted ? "tenderness" : "confirm");
      const copy =
        kind === "hug"
          ? accepted
            ? "Иди сюда. Только не дави на рога… Вот так хорошо."
            : critical
              ? "Не сейчас, пожалуйста. Мне сначала нужно прийти в себя."
              : "Стоп. Объятия — не кнопка. Сначала спроси меня и дай немного пространства."
          : kind === "hold"
            ? accepted
              ? "М-м… Можно ещё мгновение. Просто спокойно."
              : "Достаточно. Я правда чувствую, когда это становится навязчивым."
            : repeated >= 4
              ? "Я всё ещё здесь. Не нужно проверять меня каждую секунду."
              : randomLine(freeTapLines);
      showBubble(copy, 4300, accepted ? "tender" : "annoyed");
      queueActivityTimer(
        () => dispatchHome({ type: "REACTION_FINISHED" }),
        kind === "hug" ? 1450 : 820,
      );
    },
    [
      game,
      homeRuntime.mode,
      playSound,
      queueActivityTimer,
      showBubble,
    ],
  );

  const handleDragComplete = useCallback(
    (position: NormalizedPoint) => {
      if (!game) return;
      setGame((current) =>
        current
          ? {
              ...current,
              run: {
                ...current.run,
                soulPosition: position,
                phase:
                  current.run.phase === "drag"
                    ? "player-name"
                    : current.run.phase,
              },
            }
          : current,
      );

      if (game.run.phase === "drag") {
        playSound("confirm");
        showBubble(
          "Ого. Я двигаюсь. Никакого достоинства, зато мобильность.",
          4300,
        );
      } else {
        showBubble(
          game.run.avatar.confirmed
            ? "Эй! У меня вообще-то есть личное пространство. Маленькое, пиксельное, но есть."
            : "Перестановка одного светящегося предмета завершена.",
        );
      }
    },
    [game, playSound, showBubble],
  );

  const submitPlayerName = (event: FormEvent) => {
    event.preventDefault();
    const name = cleanName(playerNameDraft);
    if (!name) return;

    setGame((current) =>
      current
        ? {
            ...current,
            run: { ...current.run, playerName: name, phase: "address" },
          }
        : current,
    );
    setPlayerNameDraft(name);
    playSound("confirm");
  };

  const chooseAddress = (address: AddressChoice) => {
    setGame((current) =>
      current
        ? {
            ...current,
            run: { ...current.run, address, phase: "tone" },
          }
        : current,
    );
    playSound("confirm");
  };

  const chooseTone = (tone: RelationshipTone) => {
    setGame((current) => {
      if (!current) return current;
      return {
        ...current,
        run: {
          ...current.run,
          tone,
          phase: "soul-name",
          relationship: {
            ...current.run.relationship,
            [tone]: current.run.relationship[tone] + 3,
          },
        },
      };
    });
    playSound(tone === "flirt" ? "tenderness" : "confirm");
  };

  const submitSoulName = (event: FormEvent) => {
    event.preventDefault();
    const name = cleanName(soulNameDraft);
    if (!name) return;
    const reaction = pickNameReaction(name);

    setGame((current) => {
      if (!current) return current;
      return {
        ...current,
        run: {
          ...current.run,
          soulName: name,
          nameReaction: reaction,
          phase: "named",
        },
        meta: addAchievement(current.meta, "named"),
      };
    });
    setSoulNameDraft(name);
    playSound("tenderness");
  };

  const fulfillRequest = (
    current: GameState,
    kind: RequestKind,
  ): Pick<GameState["run"], "request" | "relationship"> & { bonus: number } => {
    const result = requestBonus(current, kind);
    return {
      bonus: result.bonus,
      request:
        result.fulfilled && current.run.request
          ? { ...current.run.request, fulfilled: true }
          : current.run.request,
      relationship: {
        ...current.run.relationship,
        attachment: clampStat(
          current.run.relationship.attachment + (result.fulfilled ? 2 : 0),
        ),
      },
    };
  };

  const feedSoul = useCallback(() => {
    if (!game || feeding) return;
    ensureAudio();

    if (game.run.needs.hunger >= 90 && game.run.phase !== "feed") {
      const nextWarning = game.run.actionLog.overfeedWarnings + 1;
      setGame((current) =>
        current
          ? {
              ...current,
              run: {
                ...current.run,
                feedAttempts: current.run.feedAttempts + 1,
                relationship: {
                  ...current.run.relationship,
                  sin:
                    nextWarning >= 2
                      ? Math.min(100, current.run.relationship.sin + 2)
                      : current.run.relationship.sin,
                },
                actionLog: {
                  ...current.run.actionLog,
                  overfeedWarnings: nextWarning,
                },
              },
            }
          : current,
      );
      showBubble(
        nextWarning >= 2
          ? "Я сказала, что наелась. Это уже не забота, а пищевая оккупация."
          : "Я уже достаточно поела, спасибо!",
      );
      return;
    }

    setFeeding(true);
    queueActivityTimer(() => {
      setGame((current) => {
        if (!current) return current;
        const request = fulfillRequest(current, "feed");
        const firstFeed = current.run.phase === "feed";
        const definition = INTERACTIVE_OBJECT_DEFINITIONS.food;
        const tier =
          current.run.world.upgradeByTrack[definition.upgradeTrackId] ??
          "base";
        const level = upgradeLevel(definition, tier);
        const hungerGain = level.effectModifiers.hunger ?? 38;
        const upgradeCoins = level.effectModifiers.coins ?? 0;
        const run = recordSignificantAction(
          {
            ...current.run,
            fed: true,
            feedAttempts: current.run.feedAttempts + 1,
            phase: firstFeed ? "body-prompt" : current.run.phase,
            needs: {
              ...current.run.needs,
              hunger: clampStat(current.run.needs.hunger + hungerGain),
            },
            relationship: {
              ...request.relationship,
              attachment: clampStat(
                request.relationship.attachment + 4,
              ),
            },
            request: request.request,
            actionLog: {
              ...current.run.actionLog,
              lastFeedAt: Date.now(),
              overfeedWarnings: 0,
            },
          },
          { kind: "feed" },
        );
        return {
          ...current,
          run,
          meta: addAchievement(
            {
              ...current.meta,
              coins:
                current.meta.coins + 4 + request.bonus + upgradeCoins,
            },
            "first-contact",
          ),
        };
      });
      setFeeding(false);
      setActivePanel(null);
      playSound("joy");
      showBubble(
        `М-м… На вкус как тепло и совсем чуть-чуть — как нагретая видеокарта. Спасибо, ${addressPlayer(
          game.run,
        )}. +4 монеты`,
        5400,
        "joy",
      );
    }, 920);
  }, [
    ensureAudio,
    feeding,
    game,
    playSound,
    queueActivityTimer,
    showBubble,
  ]);

  const confirmAvatar = () => {
    if (!game || !avatarDraft) return;
    const avatar: AvatarState = {
      ...avatarDraft,
      confirmed: true,
      clothingSlots: clothingSlotsForWardrobe(avatarDraft.outfit),
    };
    const archetype = deriveArchetype(avatar);
    setGame((current) => {
      if (!current) return current;
      const isFirstEmbodiment = current.run.phase === "creator";
      return {
        ...current,
        run: {
          ...current.run,
          avatar,
          archetype,
          phase: isFirstEmbodiment ? "body-reveal" : current.run.phase,
          soulPosition: homePositionFor(current.run.location),
          relationship: isFirstEmbodiment
            ? {
                ...current.run.relationship,
                emotional: clampStat(current.run.relationship.emotional + 4),
              }
            : current.run.relationship,
        },
        meta: isFirstEmbodiment
          ? addAchievement(current.meta, "embodied")
          : current.meta,
      };
    });
    setAppearanceEditorOpen(false);
    setActivePanel(null);
    showBubble(
      game.run.phase === "creator"
        ? "Так вот какая я…"
        : "Вот. Теперь снова похоже на меня.",
      3600,
      "joy",
    );
    playSound("joy");
  };

  const selectGenome = (genomeId: SoulGenomeId) => {
    setAvatarDraft((current) =>
      createAvatarFromGenome(genomeId, current?.outfit ?? "forest", true),
    );
    playSound("confirm");
  };

  const patchAvatarDraft = (patch: Partial<SoulAppearance>) => {
    setAvatarDraft((current) =>
      current ? updateAvatarAppearance(current, patch) : current,
    );
    playSound("confirm");
  };

  const selectHairPreset = (presetId: HairPresetId) => {
    setAvatarDraft((current) =>
      current
        ? updateAvatarAppearance(current, applyHairPreset(current, presetId))
        : current,
    );
    playSound("confirm");
  };

  const openAppearanceEditor = () => {
    if (!game) return;
    if (!game.meta.unlockedFeatures.includes(POSTGAME_APPEARANCE_FEATURE)) {
      showBubble(
        "Эта форма — часть моего пути. Пересобрать её можно будет только после завершения истории.",
        4700,
        "tender",
      );
      return;
    }
    setAvatarDraft(game.run.avatar);
    setActivePanel(null);
    setAppearanceEditorOpen(true);
  };

  const closeAppearanceEditor = () => {
    if (!game || game.run.phase === "creator") return;
    setAvatarDraft(game.run.avatar);
    setAppearanceEditorOpen(false);
  };

  const chooseFirstLocation = (location: LocationId) => {
    setGame((current) => {
      if (!current) return current;
      return {
        ...current,
        run: {
          ...current.run,
          location,
          phase: "settled",
          soulPosition: homePositionFor(location),
          currentAnchorId: "idle.center",
          world: {
            ...current.run.world,
            currentLocationId: location,
            locations: {
              ...current.run.world.locations,
              [location]: {
                ...current.run.world.locations[location],
                cleanliness: 88,
                dirtStage: 0,
              },
            },
          },
        },
        meta: addAchievement(
          {
            ...current.meta,
            unlockedLocations: [
              ...new Set([...current.meta.unlockedLocations, location]),
            ],
          },
          "first-home",
        ),
      };
    });
    playSound("tenderness");
  };

  const switchOrBuyLocation = (location: LocationId) => {
    if (!game) return;
    const unlocked = game.meta.unlockedLocations.includes(location);
    const price = LOCATION_PRICES[location];

    if (!unlocked && game.meta.coins < price) {
      showBubble(
        `Нам пока не хватает ${price - game.meta.coins} монет. Мироздание, оказывается, тоже любит деньги.`,
      );
      return;
    }

    setGame((current) => {
      if (!current) return current;
      const alreadyUnlocked =
        current.meta.unlockedLocations.includes(location);
      return {
        ...current,
        run: {
          ...current.run,
          location,
          soulPosition: homePositionFor(location),
          currentAnchorId: "idle.center",
          world: {
            ...current.run.world,
            currentLocationId: location,
          },
        },
        meta: {
          ...current.meta,
          coins: alreadyUnlocked
            ? current.meta.coins
            : current.meta.coins - LOCATION_PRICES[location],
          unlockedLocations: alreadyUnlocked
            ? current.meta.unlockedLocations
            : [...current.meta.unlockedLocations, location],
        },
      };
    });

    const fit = locationFit(game.run.archetype, location);
    showBubble(
      fit === "ideal"
        ? "О да. Здесь я будто становлюсь чуть больше собой."
        : fit === "bad"
          ? "Красиво… но мне здесь как-то не по себе. Посмотрим."
          : "Неплохо. Обживёмся — будет совсем наше.",
      4700,
    );
    playSound("confirm");
  };

  const changeOutfit = (outfit: OutfitId) => {
    const reactions: Record<OutfitId, string[]> = {
      forest: [
        "Вот. Теперь я выгляжу так, будто знаю все тайные тропы. Не знаю ни одной.",
        "Уютно. И карманы есть — это уже высокая мода.",
      ],
      punk: [
        "О, да. Ещё гитару — и соседние вкладки начнут жаловаться.",
        "Мне идёт бунт. Особенно когда он застёгивается на молнию.",
      ],
      home: [
        "Домашний режим активирован. Срочные дела официально отменяются.",
        "Мягко, тепло и можно никуда не идти. Идеальная цифровая жизнь.",
      ],
    };

    setGame((current) => {
      if (!current) return current;
      return {
        ...current,
        run: {
          ...current.run,
          avatar: {
            ...current.run.avatar,
            outfit,
            clothingSlots: clothingSlotsForWardrobe(outfit),
          },
        },
      };
    });
    setAvatarDraft((current) =>
      current
        ? {
            ...current,
            outfit,
            clothingSlots: clothingSlotsForWardrobe(outfit),
          }
        : current,
    );
    playSound("confirm");
    showBubble(randomLine(reactions[outfit]), 4500);
  };

  const startMiniGame = useCallback((kind: MiniGame) => {
    ensureAudio();
    setBubble(null);
    setActiveTalk(null);
    setTalkResponse(null);
    setMiniGame(kind);
    setCollectedTargets([]);
    setWashProgress(0);
    setScrubbing(false);
    miniGameFinishingRef.current = false;
    setActivePanel(null);
  }, [ensureAudio]);

  const finishMiniGame = useCallback(
    (kind: MiniGame) => {
      if (miniGameFinishingRef.current) return;
      miniGameFinishingRef.current = true;

      setGame((current) => {
        if (!current) return current;
        const now = Date.now();
        const requestKind: RequestKind =
          kind === "thoughts" ? "play" : kind;
        const request = fulfillRequest(current, requestKind);
        let coinGain = request.bonus;
        let meta = current.meta;
        let run: GameState["run"] = {
          ...current.run,
          relationship: request.relationship,
          request: request.request,
        };

        if (kind === "wash") {
          const definition = INTERACTIVE_OBJECT_DEFINITIONS.wash;
          const tier =
            current.run.world.upgradeByTrack[definition.upgradeTrackId] ??
            "base";
          const level = upgradeLevel(definition, tier);
          const rewarded = canReward(
            current.run.actionLog.lastWashRewardAt,
            TWELVE_HOURS,
            now,
          );
          coinGain += rewarded ? 8 : 0;
          run = {
            ...run,
            needs: {
              ...run.needs,
              hygiene: clampStat(
                run.needs.hygiene + (level.effectModifiers.hygiene ?? 58),
              ),
            },
            relationship: {
              ...run.relationship,
              attachment: clampStat(run.relationship.attachment + 5),
            },
            actionLog: {
              ...run.actionLog,
              lastWashRewardAt: rewarded
                ? now
                : run.actionLog.lastWashRewardAt,
            },
          };
          meta = addAchievement(meta, "first-wash");
        } else if (kind === "clean") {
          const definition = INTERACTIVE_OBJECT_DEFINITIONS.clean;
          const tier =
            current.run.world.upgradeByTrack[definition.upgradeTrackId] ??
            "base";
          const level = upgradeLevel(definition, tier);
          const rewarded = canReward(
            current.run.actionLog.lastCleanRewardAt,
            TWELVE_HOURS,
            now,
          );
          coinGain += rewarded ? 8 : 0;
          run = patchCurrentLocation(
            {
              ...run,
              relationship: {
                ...run.relationship,
                attachment: clampStat(run.relationship.attachment + 3),
              },
              actionLog: {
                ...run.actionLog,
                lastCleanRewardAt: rewarded
                  ? now
                  : run.actionLog.lastCleanRewardAt,
              },
            },
            (location) => ({
              ...location,
              cleanliness: clampStat(
                location.cleanliness +
                  (level.effectModifiers.cleanliness ?? 64),
              ),
              objectDirt: Object.fromEntries(
                Object.entries(location.objectDirt).map(([id, value]) => [
                  id,
                  clampStat(value - 48),
                ]),
              ) as typeof location.objectDirt,
              temporaryAftereffects: ["clean_glow"],
            }),
          );
          meta = addAchievement(meta, "room-rescue");
        } else {
          const definition = INTERACTIVE_OBJECT_DEFINITIONS.leisure;
          const tier =
            current.run.world.upgradeByTrack[definition.upgradeTrackId] ??
            "base";
          const level = upgradeLevel(definition, tier);
          const rewardState = canRewardGame(
            current.run.actionLog.gameRewardTimestamps,
            now,
          );
          const emotionalGain = rewardState.allowed
            ? Math.round(
                5 *
                  emotionalMultiplier(
                    current.run.archetype,
                    current.run.location,
                  ),
              )
            : 0;
          coinGain += rewardState.allowed ? 4 : 0;
          run = {
            ...run,
            needs: {
              ...run.needs,
              leisure: clampStat(
                run.needs.leisure + (level.effectModifiers.leisure ?? 34),
              ),
            },
            relationship: {
              ...run.relationship,
              emotional: clampStat(
                run.relationship.emotional + emotionalGain,
              ),
              attachment: clampStat(run.relationship.attachment + 1),
            },
            actionLog: {
              ...run.actionLog,
              lastPlayAt: now,
              gameRewardTimestamps: rewardState.allowed
                ? [...rewardState.recent, now]
                : rewardState.recent,
            },
          };
          meta = addAchievement(meta, "quiet-mind");
        }

        run = recordSignificantAction(run, {
          kind: kind === "thoughts" ? "play" : kind,
          at: now,
        });

        return {
          ...current,
          run,
          meta: {
            ...meta,
            coins: meta.coins + coinGain,
          },
        };
      });

      queueActivityTimer(() => {
        setMiniGame(null);
        setCollectedTargets([]);
        setWashProgress(0);
        setScrubbing(false);
        miniGameFinishingRef.current = false;
        playSound("joy");
        showBubble(
          kind === "wash"
            ? "Ох… Вот теперь я снова приличная цифровая женщина. Спасибо."
            : kind === "clean"
              ? "Чисто! Даже системные тараканы ушли к соседям."
              : "Фух. В голове стало тише. Ты неплохо умеешь ловить чужую тревогу.",
          5100,
        );
        dispatchHome({
          type: "ACTIVITY_FINISHED",
          resultId: `${kind}.complete`,
        });
        setActivityResult(
          kind === "wash"
            ? "Чистота восстановлена"
            : kind === "clean"
              ? "Мир стал чище"
              : "Суета отступила",
        );
        queueActivityTimer(() => {
          dispatchHome({ type: "RESULT_CLOSED" });
          setActivityResult(null);
        }, 1450);
      }, 360);
    },
    [playSound, queueActivityTimer, showBubble],
  );

  const collectTarget = (
    index: number,
    required: number,
    kind: MiniGame,
  ) => {
    setCollectedTargets((current) => {
      if (current.includes(index)) return current;
      const next = [...current, index];
      playSound("confirm");
      if (next.length >= required) {
        queueActivityTimer(() => finishMiniGame(kind), 0);
      }
      return next;
    });
  };

  const handleWashMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubbing || miniGame !== "wash") return;
    event.preventDefault();
    setWashProgress((current) => {
      const next = Math.min(100, current + 4);
      if (next >= 100) {
        window.setTimeout(() => finishMiniGame("wash"), 0);
      }
      return next;
    });
  };

  const completeSimpleObjectActivity = useCallback(
    (resultId: string, label: string) => {
      dispatchHome({ type: "ACTIVITY_FINISHED", resultId });
      setActivityResult(label);
      queueActivityTimer(() => {
        dispatchHome({ type: "RESULT_CLOSED" });
        setActivityResult(null);
      }, 1500);
    },
    [queueActivityTimer],
  );

  const launchObjectActivity = useCallback(
    (activityId: ActivityId) => {
      if (!game) return;
      if (activityId === "feed") {
        feedSoul();
        queueActivityTimer(
          () => completeSimpleObjectActivity("feed.complete", "Сытость восстановлена"),
          1040,
        );
        return;
      }
      if (
        activityId === "wash" ||
        activityId === "clean" ||
        activityId === "thoughts"
      ) {
        startMiniGame(activityId);
        return;
      }
      if (activityId === "sleep") {
        showBubble("Я ненадолго прикрою глаза. Побудь рядом, ладно?", 3600, "tender");
        queueActivityTimer(() => {
          setGame((current) => {
            if (!current) return current;
            const definition = INTERACTIVE_OBJECT_DEFINITIONS.sleep;
            const tier =
              current.run.world.upgradeByTrack[definition.upgradeTrackId] ??
              "base";
            const amount =
              upgradeLevel(definition, tier).effectModifiers.energy ?? 45;
            const run = recordSignificantAction(
              {
                ...current.run,
                needs: {
                  ...current.run.needs,
                  energy: clampStat(current.run.needs.energy + amount),
                },
                actionLog: {
                  ...current.run.actionLog,
                  lastSleepAt: Date.now(),
                },
                social: {
                  ...current.run.social,
                  mood: "calm",
                },
              },
              { kind: "sleep" },
            );
            return { ...current, run };
          });
          playSound("tenderness");
          showBubble("Так лучше. Я снова могу держать глаза открытыми.", 4200, "tender");
          completeSimpleObjectActivity("sleep.complete", "Энергия восстановлена");
        }, 2200);
        return;
      }
      if (activityId === "wardrobe") {
        setActivePanel("style");
        setBubble(null);
        completeSimpleObjectActivity("wardrobe.open", "Гардероб открыт");
        return;
      }
      setActivePanel("world");
      setBubble(null);
      completeSimpleObjectActivity("travel.open", "Карта открыта");
    },
    [
      completeSimpleObjectActivity,
      feedSoul,
      game,
      playSound,
      queueActivityTimer,
      showBubble,
      startMiniGame,
    ],
  );

  const selectSceneObject = useCallback(
    (objectId: FunctionalObjectId) => {
      if (!game || game.run.phase !== "free") return;
      if (
        homeRuntime.mode !== "idle" &&
        homeRuntime.mode !== "object-menu"
      ) {
        showBubble("Секунду — я уже иду. Новый маршрут не потеряется, если подождать.", 3200);
        return;
      }
      ensureAudio();
      playSound("confirm");
      setObjectInspectOpen(false);
      setActivePanel(null);
      setBubble(null);
      dispatchHome({ type: "SELECT_OBJECT", objectId });
    },
    [
      ensureAudio,
      game,
      homeRuntime.mode,
      playSound,
      showBubble,
    ],
  );

  const beginSelectedObjectAction = useCallback(() => {
    if (!game || !homeRuntime.selectedObjectId) return;
    const object =
      INTERACTIVE_OBJECT_DEFINITIONS[homeRuntime.selectedObjectId];
    const activityId = object.primaryAction.activityId;
    const overfed =
      activityId === "feed" && game.run.needs.hunger >= 90;
    if (overfed) {
      feedSoul();
      return;
    }
    dispatchHome({ type: "CHOOSE_ACTION", activityId });
    setObjectInspectOpen(false);
    showBubble(
      activityId === "sleep"
        ? "Да. Немного тишины мне сейчас не помешает."
        : activityId === "thoughts"
          ? "Давай. Поймаем всё лишнее, пока оно не поймало меня."
          : "Хорошо. Я подойду — только не торопи.",
      3000,
      "tender",
    );
    queueActivityTimer(() => {
      dispatchHome({ type: "REACTION_FINISHED" });
      const location = game.run.location ?? "room";
      const layoutId =
        window.innerWidth / Math.max(window.innerHeight, 1) < 1
          ? "portrait"
          : "landscape";
      const layout = LOCATION_DEFINITIONS[location].layouts[layoutId];
      const placement = layout.objectPlacements.find(
        (candidate) => candidate.definitionId === object.id,
      );
      const anchor = placement
        ? layout.anchors[placement.approachAnchorId]
        : layout.anchors["idle.center"];
      const command: SoulMovementCommand = {
        token: ++movementTokenRef.current,
        target: anchor.position,
        durationMs: 720,
      };
      setMovement(command);
    }, 360);
  }, [
    feedSoul,
    game,
    homeRuntime.selectedObjectId,
    queueActivityTimer,
    showBubble,
  ]);

  const handleMovementComplete = useCallback(
    (command: SoulMovementCommand) => {
      setMovement((current) =>
        current?.token === command.token ? null : current,
      );
      const selected = homeRuntime.selectedObjectId;
      const location = game?.run.location ?? "room";
      const layoutId =
        window.innerWidth / Math.max(window.innerHeight, 1) < 1
          ? "portrait"
          : "landscape";
      const layout = LOCATION_DEFINITIONS[location].layouts[layoutId];
      const object = selected
        ? INTERACTIVE_OBJECT_DEFINITIONS[selected]
        : null;
      const placement = object
        ? layout.objectPlacements.find(
            (candidate) => candidate.definitionId === object.id,
          )
        : null;
      const anchorId =
        placement?.approachAnchorId ?? homeRuntime.currentAnchorId;
      dispatchHome({ type: "ROUTE_FINISHED", anchorId });
      setGame((current) =>
        current
          ? {
              ...current,
              run: {
                ...current.run,
                soulPosition: command.target,
                currentAnchorId: anchorId,
              },
            }
          : current,
      );
      if (!homeRuntime.pendingActivityId) return;
      const activityId = homeRuntime.pendingActivityId;
      queueActivityTimer(() => {
        dispatchHome({ type: "ALIGNED" });
        queueActivityTimer(() => launchObjectActivity(activityId), 120);
      }, 180);
    },
    [
      game?.run.location,
      homeRuntime.currentAnchorId,
      homeRuntime.pendingActivityId,
      homeRuntime.selectedObjectId,
      launchObjectActivity,
      queueActivityTimer,
    ],
  );

  useEffect(() => {
    if (!movement) return;
    // Route completion is gameplay-critical. A pose texture swap may remount
    // Phaser mid-tween on a slow phone, so React owns a token-safe watchdog in
    // addition to the renderer callback. Normal completion clears this timer.
    const command = movement;
    const timer = window.setTimeout(
      () => handleMovementComplete(command),
      command.durationMs + 420,
    );
    return () => window.clearTimeout(timer);
  }, [handleMovementComplete, movement]);

  const upgradeSelectedObject = useCallback(() => {
    if (!game || !homeRuntime.selectedObjectId) return;
    const object =
      INTERACTIVE_OBJECT_DEFINITIONS[homeRuntime.selectedObjectId];
    const tier =
      game.run.world.upgradeByTrack[object.upgradeTrackId] ?? "base";
    const next = nextUpgradeLevel(object, tier);
    if (!next) {
      showBubble("Этот предмет уже раскрыл всё, на что способен.", 3400);
      return;
    }
    if (game.meta.coins < next.cost) {
      showBubble(
        `Не хватает ${next.cost - game.meta.coins} монет. Ничего, улучшение подождёт.`,
        3600,
      );
      return;
    }
    setGame((current) => {
      if (!current) return current;
      const run = recordSignificantAction(
        {
          ...current.run,
          world: {
            ...current.run.world,
            upgradeByTrack: {
              ...current.run.world.upgradeByTrack,
              [object.upgradeTrackId]: next.tier,
            },
          },
        },
        {
          kind: "upgrade",
          detail: `${object.upgradeTrackId}.${next.tier}`,
        },
      );
      return {
        ...current,
        run,
        meta: { ...current.meta, coins: current.meta.coins - next.cost },
      };
    });
    playSound("joy");
    showBubble(`${object.displayName}: ${next.effectDescription}.`, 4400, "joy");
  }, [
    game,
    homeRuntime.selectedObjectId,
    playSound,
    showBubble,
  ]);

  const closeMiniGame = useCallback(() => {
    const hasProgress = collectedTargets.length > 0 || washProgress > 0;
    if (
      hasProgress &&
      !window.confirm(
        "Остановить активность? Текущий результат сохранится как незавершённый.",
      )
    ) {
      return;
    }
    setMiniGame(null);
    setCollectedTargets([]);
    setWashProgress(0);
    setScrubbing(false);
    if (homeRuntime.mode === "activity") {
      dispatchHome({
        type: "ACTIVITY_FINISHED",
        resultId: `${miniGame ?? "activity"}.incomplete`,
      });
      setActivityResult("Активность остановлена без штрафа");
      queueActivityTimer(() => {
        dispatchHome({ type: "RESULT_CLOSED" });
        setActivityResult(null);
      }, 1400);
    }
  }, [
    collectedTargets.length,
    homeRuntime.mode,
    miniGame,
    queueActivityTimer,
    washProgress,
  ]);

  const completeTalk = (topic: TalkTopic, choice: TalkChoice) => {
    if (!game) return;
    const alreadyCompleted = game.run.completedTalks.includes(topic.id);
    const multiplier = emotionalMultiplier(
      game.run.archetype,
      game.run.location,
    );

    setGame((current) => {
      if (!current) return current;
      const completedTalks = alreadyCompleted
        ? current.run.completedTalks
        : [...current.run.completedTalks, topic.id];
      let meta = {
        ...current.meta,
        coins: current.meta.coins + (alreadyCompleted ? 0 : 5),
      };
      if (completedTalks.length >= 3) {
        meta = addAchievement(meta, "three-talks");
      }

      const run = recordSignificantAction(
        {
          ...current.run,
          completedTalks,
          relationship: {
            ...current.run.relationship,
            emotional: clampStat(
              current.run.relationship.emotional +
                (alreadyCompleted ? 0 : Math.round(8 * multiplier)),
            ),
            attachment: clampStat(
              current.run.relationship.attachment +
                (alreadyCompleted ? 0 : 2),
            ),
            [choice.tone]:
              current.run.relationship[choice.tone] +
              (alreadyCompleted ? 0 : 3),
          },
          social: {
            ...current.run.social,
            mood: choice.tone === "care" ? "warm" : "calm",
            intrusion: clampStat(current.run.social.intrusion - 4),
          },
        },
        { kind: "talk", detail: topic.id },
      );
      return {
        ...current,
        run,
        meta,
      };
    });

    setTalkResponse({
      text: choice.response,
      tone: choice.tone,
      rewarded: !alreadyCompleted,
    });
    playSound(choice.tone === "flirt" ? "tenderness" : "confirm");
  };

  const toggleMute = () => {
    setGame((current) => {
      if (!current) return current;
      const muted = !current.settings.muted;
      if (audioRef.current) {
        if (muted) audioRef.current.music.pause();
        else void audioRef.current.music.play().catch(() => undefined);
      }
      return {
        ...current,
        settings: { ...current.settings, muted },
      };
    });
  };

  const resetAlpha = () => {
    if (
      !window.confirm(
        "Стереть весь локальный прогресс тестовой версии и начать заново?",
      )
    ) {
      return;
    }

    clearGameState();
    audioRef.current?.music.pause();
    audioRef.current = null;
    setAudioStarted(false);
    setActivePanel(null);
    setAppearanceEditorOpen(false);
    setActiveTalk(null);
    setTalkResponse(null);
    setConversationSettingsOpen(false);
    setMiniGame(null);
    setBubble(null);
    dispatchHome({ type: "RESET" });
    setMovement(null);
    setObjectInspectOpen(false);
    setActivityResult(null);
    activityTimerRefs.current.forEach((timer) => window.clearTimeout(timer));
    activityTimerRefs.current = [];
    setPlayerNameDraft("");
    setSoulNameDraft("");
    const fresh = createDefaultGameState();
    setAvatarDraft(fresh.run.avatar);
    setGame(fresh);
  };

  const openPanel = (panel: Panel) => {
    if (!game) return;
    ensureAudio();
    if (game.run.phase !== "free" && panel !== "menu") {
      showBubble(
        "Давай сначала закончим знакомство. Я ещё собираюсь по кусочкам.",
      );
      return;
    }
    setActivePanel((current) => (current === panel ? null : panel));
    setActiveTalk(null);
    setTalkResponse(null);
    setConversationSettingsOpen(false);
    setMiniGame(null);
    setBubble(null);
    if (homeRuntime.mode === "object-menu") {
      dispatchHome({ type: "CLOSE_OBJECT" });
      setObjectInspectOpen(false);
    }
  };

  const beginTalk = (topic: TalkTopic) => {
    setActivePanel(null);
    setBubble(null);
    setTalkResponse(null);
    setConversationSettingsOpen(false);
    if (homeRuntime.mode === "object-menu") {
      dispatchHome({ type: "CLOSE_OBJECT" });
      setObjectInspectOpen(false);
    }
    setActiveTalk(topic);
  };

  const closeTalk = () => {
    setActiveTalk(null);
    setTalkResponse(null);
    setConversationSettingsOpen(false);
  };

  const dialogue = (() => {
    if (!game) return null;
    const { run } = game;

    if (run.phase === "awakened") {
      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>Подожди. Ты меня видишь?</p>
          <p className="dialogue-muted">
            Я тебя чувствую. Значит, я не просто битый пиксель.
          </p>
          <ActionButton onClick={() => patchPhase("drag")}>
            Вижу. Попробуй пошевелиться
          </ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "drag") {
      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>
            Здесь тесновато. Подвинь меня пальцем. Или мышкой — я ещё не знаю,
            с какой стороны ты смотришь.
          </p>
          <div className="gesture-hint">
            <span aria-hidden="true">↔</span> Зажми Душу и перетащи
          </div>
        </Dialogue>
      );
    }

    if (run.phase === "player-name") {
      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>Ладно. Раз ты снаружи, а я внутри — давай познакомимся.</p>
          <form className="name-form" onSubmit={submitPlayerName}>
            <label htmlFor="player-name">Как тебя зовут?</label>
            <div className="input-row">
              <input
                id="player-name"
                value={playerNameDraft}
                onChange={(event) => setPlayerNameDraft(event.target.value)}
                placeholder="Имя игрока"
                maxLength={24}
                autoComplete="name"
                autoFocus
              />
              <button type="submit" disabled={!cleanName(playerNameDraft)}>
                Запомнить
              </button>
            </div>
          </form>
        </Dialogue>
      );
    }

    if (run.phase === "address") {
      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>
            {run.playerName}. Похоже на имя человека, который трогает
            неизвестные сгустки света.
          </p>
          <p className="dialogue-muted">
            А как мне к тебе обращаться? Я могу быть вежливой. Теоретически.
          </p>
          <ChoiceGrid>
            <ChoiceButton onClick={() => chooseAddress("name")}>
              По имени
            </ChoiceButton>
            <ChoiceButton onClick={() => chooseAddress("boss")}>
              Шеф
            </ChoiceButton>
            <ChoiceButton onClick={() => chooseAddress("friend")}>
              Дружище
            </ChoiceButton>
          </ChoiceGrid>
        </Dialogue>
      );
    }

    if (run.phase === "tone") {
      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>И кем мы друг другу будем? Не навсегда — просто задай тон.</p>
          <ChoiceGrid>
            <ChoiceButton onClick={() => chooseTone("care")}>
              <strong>Я буду о тебе заботиться</strong>
              <small>Мягкость и опека</small>
            </ChoiceButton>
            <ChoiceButton onClick={() => chooseTone("friend")}>
              <strong>Разберёмся вместе</strong>
              <small>Дружба на равных</small>
            </ChoiceButton>
            <ChoiceButton onClick={() => chooseTone("flirt")}>
              <strong>Для начала — ты мне нравишься</strong>
              <small>Осторожный флирт</small>
            </ChoiceButton>
          </ChoiceGrid>
        </Dialogue>
      );
    }

    if (run.phase === "soul-name") {
      const toneReply =
        run.tone === "care"
          ? "Заботиться можно. Командовать мной — только по записи."
          : run.tone === "flirt"
            ? "У меня ещё даже лица нет, а ты уже флиртуешь. Смело… продолжай."
            : "Два растерянных существа, одно из которых светится. Мне подходит.";

      return (
        <Dialogue
          speaker="???"
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>{toneReply}</p>
          <p className="dialogue-muted">
            Но нечестно: у тебя имя есть, а я — «эй, светящаяся штука».
          </p>
          <form className="name-form" onSubmit={submitSoulName}>
            <label htmlFor="soul-name">Как меня назовём?</label>
            <div className="input-row">
              <input
                id="soul-name"
                value={soulNameDraft}
                onChange={(event) => setSoulNameDraft(event.target.value)}
                placeholder="Имя Души"
                maxLength={24}
                autoFocus
              />
              <button type="submit" disabled={!cleanName(soulNameDraft)}>
                Назвать
              </button>
            </div>
          </form>
        </Dialogue>
      );
    }

    if (run.phase === "named") {
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>{run.nameReaction}</p>
          <p className="dialogue-muted">
            Ну всё. Теперь я официально существую.
          </p>
          <ActionButton onClick={() => patchPhase("hunger")}>
            И каково тебе существовать?
          </ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "hunger") {
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>…Ты это слышишь? У меня внутри что-то урчит.</p>
          <p className="dialogue-muted">
            Как у светящегося сгустка вообще может быть живот? Похоже, я
            голодна.
          </p>
          <ActionButton
            onClick={() => {
              patchPhase("feed");
            }}
          >
            Нарисовать пиксельный блинчик
          </ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "feed") {
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>Ого. Он настоящий? Нажми на блинчик — проверим.</p>
          <ActionButton onClick={feedSoul}>Покормить</ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "body-prompt") {
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>Подожди… Со мной что-то происходит.</p>
          <p className="dialogue-muted">
            Я чувствую себя, но не ощущаю формы. Как я выгляжу? Можешь меня
            описать?
          </p>
          <ActionButton
            onClick={() => {
              setAvatarDraft(run.avatar);
              patchPhase("creator");
            }}
          >
            Давай попробуем тебя собрать
          </ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "body-reveal") {
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
          showPortrait={false}
        >
          <p>{bodyReaction(run.avatar, run.archetype ?? "steady")}</p>
          <p className="dialogue-muted">
            Странно. Я вижу это впервые — и всё равно чувствую: это я.
          </p>
          <ActionButton onClick={() => patchPhase("location-choice")}>
            Теперь найдём тебе место
          </ActionButton>
        </Dialogue>
      );
    }

    if (run.phase === "settled") {
      const fit = run.location
        ? locationFit(run.archetype, run.location)
        : "neutral";
      return (
        <Dialogue
          speaker={run.soulName}
          avatar={run.avatar}
          expression={storyExpression(run.phase)}
        >
          <p>
            {fit === "ideal"
              ? "Ох… Да. Здесь спокойно. Как будто этот уголок ждал именно меня."
              : fit === "bad"
                ? "Не уверена, что это моё место. Но раз уж выбрали — я попробую."
                : "Неплохо. Пустовато, зато теперь это наше пустовато."}
          </p>
          <p className="dialogue-muted">
            Покажи мне, что здесь можно делать. И не бойся нажимать на странные
            вещи — хуже моего появления уже не будет.
          </p>
          <ActionButton onClick={() => patchPhase("free")}>
            Осмотреться вместе
          </ActionButton>
        </Dialogue>
      );
    }

    return null;
  })();

  if (!game || !previewAvatar) {
    return (
      <main className="loading-screen">
        <div className="loading-orb" aria-hidden="true" />
        <p>Собираю карманный мир…</p>
      </main>
    );
  }

  const daypart = getDaypart();
  const bondStage =
    game.run.relationship.attachment >= 65
      ? 3
      : game.run.relationship.attachment >= 38
        ? 2
        : game.run.relationship.attachment >= 15
          ? 1
          : 0;
  const canvasKey = [
    game.run.createdAt,
    game.run.location ?? "signal",
    appearanceSignature(previewAvatar),
    previewAvatar.outfit,
    previewAvatar.confirmed ? "body" : "orb",
    daypart,
    bondStage,
  ].join("-");
  const locationRuntime = currentLocationRuntime(game.run);
  const characterVisualState = deriveCharacterVisualState({
    run: game.run,
    runtimeMode: homeRuntime.mode,
    reaction: homeRuntime.reactionId,
    activity: homeRuntime.pendingActivityId,
  });
  const lowestNeed = Math.min(
    game.run.needs.hunger,
    game.run.needs.hygiene,
    game.run.needs.leisure,
    game.run.needs.energy,
  );
  const uiMode: UiMode = appearanceEditorOpen
    ? "creator"
    : miniGame
      ? "minigame"
      : activeTalk
      ? "conversation"
      : game.run.phase === "creator"
        ? "creator"
      : game.run.phase === "location-choice"
          ? "location"
          : dialogue
            ? "story"
            : activePanel
              ? "panel"
              : game.run.phase === "signal"
                ? "signal"
                : "explore";
  const canvasPresentation: CanvasPresentation =
    uiMode === "panel"
      ? "panel"
      : uiMode === "creator" || uiMode === "location"
        ? "creator"
        : uiMode === "story"
          ? "story"
          : uiMode === "signal"
            ? "signal"
            : "explore";
  const expressionId: ExpressionId = feeding
    ? "joy"
    : talkResponse
      ? talkResponse.tone === "flirt"
        ? "shy_arousal"
        : talkResponse.tone === "care"
          ? "tender"
          : "playful"
      : activeTalk
        ? "tender"
        : bubble?.expressionId ??
          (lowestNeed < 25
            ? "worried"
            : game.run.request && !game.run.request.fulfilled
              ? "annoyed"
              : bondStage >= 2
                ? "tender"
                : "neutral");
  const activeExpression = expressionFor(expressionId);
  const showHud =
    uiMode === "explore" ||
    (uiMode === "panel" && game.run.phase === "free");
  const showDock = showHud;
  const showWorldSoul =
    uiMode !== "conversation" &&
    !(
      uiMode === "story" &&
      game.run.avatar.confirmed &&
      game.run.phase !== "body-reveal"
    );
  const bubbleSide = screenAnchors.head.x >= 0.5 ? "left" : "right";
  const shellStyle = {
    "--soul-head-x": `${screenAnchors.head.x * 100}%`,
    "--soul-head-y": `${screenAnchors.head.y * 100}%`,
    "--soul-mouth-x": `${screenAnchors.mouth.x * 100}%`,
    "--soul-mouth-y": `${screenAnchors.mouth.y * 100}%`,
    "--soul-feet-x": `${screenAnchors.feet.x * 100}%`,
    "--soul-feet-y": `${screenAnchors.feet.y * 100}%`,
  } as CSSProperties;

  return (
    <main
      className={`game-shell location-${game.run.location ?? "signal"} daypart-${daypart} bond-${bondStage} fantasy-${previewAvatar.fantasy} outfit-${previewAvatar.outfit} ${game.run.avatar.confirmed ? "has-body" : "is-signal"}`}
      data-ui-mode={uiMode}
      data-story-phase={game.run.phase}
      data-panel={activePanel ?? "none"}
      data-bubble-active={bubble ? "true" : "false"}
      data-bubble-side={bubbleSide}
      style={shellStyle}
    >
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />

      {uiMode === "story" && (
        <div className="story-nameplate" aria-hidden="true">
          <span>{game.run.avatar.confirmed ? "ГЛАВА 01" : "ПРОЛОГ"}</span>
          <strong>
            {game.run.avatar.confirmed
              ? game.run.soulName || "Душа"
              : "Сигнал"}
          </strong>
        </div>
      )}

      {showHud && (
        <header className="game-header">
        <div className="coin-counter" title="Монеты">
          <span aria-hidden="true">●</span>
          <strong>{game.meta.coins.toLocaleString("ru-RU")}</strong>
        </div>
        <div className="soul-title">
          <p className="eyebrow">ДУША · ALPHA 0.8</p>
          <h1>{game.run.soulName || "Незнакомка"}</h1>
        </div>
        <div className="header-actions">
          <button
            className={`icon-button ${game.settings.muted ? "is-muted" : ""}`}
            type="button"
            onClick={() => openPanel("menu")}
            aria-label="Открыть меню"
            title="Настройки"
          >
            <HudIcon kind="settings" />
          </button>
          <button
            className="icon-button gallery-button"
            type="button"
            onClick={() => openPanel("gallery")}
            aria-label="Открыть галерею"
            title="Галерея"
          >
            <HudIcon kind="gallery" />
          </button>
        </div>
        </header>
      )}

      {showDock && (
        <nav className="side-nav" aria-label="Основные разделы">
        <NavButton
          label="Разговор"
          icon="talk"
          active={activePanel === "talk"}
          onClick={() => openPanel("talk")}
        />
        <NavButton
          label="Уход"
          icon="care"
          active={activePanel === "care"}
          onClick={() => openPanel("care")}
        />
        <NavButton
          label="Игры"
          icon="games"
          active={activePanel === "games"}
          onClick={() => openPanel("games")}
        />
        <NavButton
          label="Костюм"
          icon="style"
          active={activePanel === "style"}
          onClick={() => openPanel("style")}
        />
        <NavButton
          label="Мир"
          icon="world"
          active={activePanel === "world"}
          onClick={() => openPanel("world")}
        />
        </nav>
      )}

      <section className="world" aria-label="Цифровое пространство Души">
        <HomeSceneLayers
          location={game.run.location}
          daypart={daypart}
          cleanliness={locationRuntime.cleanliness}
          objectDirt={locationRuntime.objectDirt}
          upgrades={game.run.world.upgradeByTrack}
          selectedObjectId={homeRuntime.selectedObjectId}
          runtimeMode={homeRuntime.mode}
          characterState={characterVisualState}
          objectsEnabled={
            uiMode === "explore" &&
            game.run.phase === "free" &&
            (homeRuntime.mode === "idle" ||
              homeRuntime.mode === "object-menu")
          }
          talkEnabled={
            uiMode === "explore" &&
            game.run.phase === "free" &&
            homeRuntime.mode === "idle"
          }
          characterTouchEnabled={
            uiMode === "explore" &&
            game.run.phase === "free" &&
            homeRuntime.mode === "idle"
          }
          onSelectObject={selectSceneObject}
          onTalk={() => openPanel("talk")}
          onCharacterContact={handleSoulContact}
          characterProps={
            (uiMode === "explore" || uiMode === "story") && feeding ? (
              <div className="feeding-animation" aria-hidden="true">
                <span className="pixel-pancake">◉</span>
                <span className="feeding-spark spark-one">✦</span>
                <span className="feeding-spark spark-two">✧</span>
              </div>
            ) : null
          }
        >
          <SoulCanvas
            key={canvasKey}
            position={game.run.soulPosition}
            awakened={game.run.phase !== "signal"}
            excited={feeding}
            avatar={previewAvatar}
            useIllustratedModel={previewAvatar.confirmed}
            location={game.run.location}
            daypart={daypart}
            bondStage={bondStage}
            hygiene={game.run.needs.hygiene}
            visualState={characterVisualState}
            presentation={canvasPresentation}
            showSoul={showWorldSoul}
            interactive={
              uiMode === "signal" ||
              (uiMode === "story" && game.run.phase === "drag")
            }
            allowDrag={
              uiMode === "story" && game.run.phase === "drag"
            }
            renderWorld={!game.run.location}
            onTap={
              game.run.phase === "free" ? () => undefined : handleSoulTap
            }
            onContact={
              game.run.phase === "free"
                ? handleSoulContact
                : () => undefined
            }
            onDragComplete={handleDragComplete}
            onPositionChange={(position) =>
              setGame((current) =>
                current
                  ? {
                      ...current,
                      run: { ...current.run, soulPosition: position },
                    }
                  : current,
              )
            }
            onAnchorsChange={handleAnchorsChange}
            movement={movement}
            onMovementComplete={handleMovementComplete}
          />
        </HomeSceneLayers>

        {uiMode === "signal" && game.run.phase === "signal" && (
          <button
            className="signal-prompt"
            type="button"
            onClick={handleSoulTap}
          >
            <span>Коснись сигнала</span>
            <i aria-hidden="true">↓</i>
          </button>
        )}

        {uiMode === "explore" &&
          game.run.phase === "free" &&
          game.run.request &&
          !bubble &&
          !game.run.request.fulfilled && (
            <button
              className="request-chip"
              type="button"
              onClick={() => {
                const requestedObject: Record<
                  RequestKind,
                  FunctionalObjectId
                > = {
                  feed: "food",
                  wash: "wash",
                  clean: "clean",
                  play: "leisure",
                };
                selectSceneObject(requestedObject[game.run.request!.kind]);
              }}
            >
              <span aria-hidden="true">!</span>
              {requestTitle(game.run.request.kind)}
            </button>
          )}

        {uiMode === "explore" && bubble && (
          <div key={bubble.id} className="speech-bubble" role="status">
            {bubble.text}
          </div>
        )}

      </section>

      {uiMode === "explore" &&
        homeRuntime.mode === "object-menu" &&
        homeRuntime.selectedObjectId && (
          <ObjectActionMenu
            objectId={homeRuntime.selectedObjectId}
            tier={
              game.run.world.upgradeByTrack[
                INTERACTIVE_OBJECT_DEFINITIONS[
                  homeRuntime.selectedObjectId
                ].upgradeTrackId
              ] ?? "base"
            }
            coins={game.meta.coins}
            inspectOpen={objectInspectOpen}
            onInteract={beginSelectedObjectAction}
            onUpgrade={upgradeSelectedObject}
            onInspect={() => setObjectInspectOpen((current) => !current)}
            onClose={() => {
              dispatchHome({ type: "CLOSE_OBJECT" });
              setObjectInspectOpen(false);
            }}
          />
        )}

      {activityResult && (
        <div className="activity-result-chip" role="status">
          <span aria-hidden="true">✦</span>
          {activityResult}
        </div>
      )}

      {uiMode === "panel" && activePanel === "care" && (
        <UtilityPanel
          kicker="УХОД"
          title="Как она себя чувствует"
          onClose={() => setActivePanel(null)}
        >
          <div className="need-list">
            <NeedMeter
              icon="◉"
              label="Сытость"
              value={game.run.needs.hunger}
            />
            <NeedMeter
              icon="≈"
              label="Чистота"
              value={game.run.needs.hygiene}
            />
            <NeedMeter
              icon="✧"
              label="Порядок"
              value={locationRuntime.cleanliness}
            />
            <NeedMeter
              icon="◇"
              label="Досуг"
              value={game.run.needs.leisure}
            />
            <NeedMeter
              icon="☾"
              label="Энергия"
              value={game.run.needs.energy}
            />
          </div>
          <p className="panel-intro care-object-hint">
            Значимые действия теперь начинаются с предметов самой сцены. Закрой
            панель и коснись светящейся метки у холодильника, ванны, кровати,
            досуга или набора для уборки.
          </p>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "talk" && (
        <UtilityPanel
          kicker="РАЗГОВОРЫ ПО ДУШАМ"
          title={toneLabel(game.run.tone)}
          onClose={() => setActivePanel(null)}
        >
          <p className="panel-intro">
            Выборы не показывают цифры, но она всё запоминает.
          </p>
          <div className="topic-list">
            {TALK_TOPICS.map((topic, index) => {
              const unlocked =
                index === 0 ||
                game.run.completedTalks.includes(TALK_TOPICS[index - 1].id);
              const completed = game.run.completedTalks.includes(topic.id);
              return (
                <button
                  key={topic.id}
                  type="button"
                  className={`topic-card ${completed ? "completed" : ""}`}
                  disabled={!unlocked}
                  onClick={() => beginTalk(topic)}
                >
                  <span>{completed ? "✓" : `0${index + 1}`}</span>
                  <div>
                    <strong>{topic.title}</strong>
                    <small>
                      {unlocked ? topic.subtitle : "Откроется после предыдущего разговора"}
                    </small>
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              className="topic-card casual"
              onClick={() => {
                setActivePanel(null);
                showBubble(
                  randomLine(talkLines[game.run.tone ?? "friend"]),
                  4800,
                  "playful",
                );
              }}
            >
              <span>∞</span>
              <div>
                <strong>Просто поболтать</strong>
                <small>Без награды, зато по-человечески</small>
              </div>
            </button>
          </div>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "games" && (
        <UtilityPanel
          kicker="РАЗВЛЕЧЕНИЯ"
          title="Немного выдохнуть"
          onClose={() => setActivePanel(null)}
        >
          <p className="panel-intro">
            Эмоциональный рост засчитывается до трёх раз за 12 часов, не чаще
            одного раза в 4 часа.
          </p>
          <div className="game-card">
            <div className="game-card-art thoughts-art" aria-hidden="true">
              <span>?</span>
              <span>!</span>
              <span>…</span>
            </div>
            <div>
              <p className="panel-kicker">СПОКОЙСТВИЕ · КОРОТКИЙ РАУНД</p>
              <h3>Суетные мысли</h3>
              <p>Лопай тревожные мысли, пока они не заполнили весь экран.</p>
              <button type="button" onClick={() => selectSceneObject("leisure")}>
                Найти досуг в сцене
              </button>
            </div>
          </div>
          <div className="game-teaser">
            <span aria-hidden="true">⌁</span>
            <div>
              <strong>«Светлячки» готовятся</strong>
              <small>Следующая мини-игра появится в новой главе</small>
            </div>
          </div>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "style" && (
        <UtilityPanel
          kicker="ГАРДЕРОБ"
          title="Какой я буду сегодня?"
          onClose={() => setActivePanel(null)}
        >
          <p className="panel-intro">
            Внешность, выбранная при воплощении, остаётся частью текущего
            прохождения. Примерка временно закрыта до экспорта одежды на новый
            canvas — старые слои больше не накладываются поверх тела.
          </p>
          {game.meta.unlockedFeatures.includes(
            POSTGAME_APPEARANCE_FEATURE,
          ) ? (
            <button
              type="button"
              className="appearance-editor-button"
              onClick={openAppearanceEditor}
            >
              <span aria-hidden="true">
                {SOUL_GENOME_DESCRIPTORS[game.run.avatar.genomeId].mark}
              </span>
              <div>
                <strong>Пересобрать внешность</strong>
                <small>Новая игра+ · возможность открыта</small>
              </div>
              <b>открыть ›</b>
            </button>
          ) : (
            <div className="appearance-editor-locked" role="note">
              <span aria-hidden="true">◇</span>
              <div>
                <strong>Форма Души закреплена</strong>
                <small>
                  Пересборка внешности откроется после завершения истории.
                  Гардероб никогда не разблокирует смену формы раньше финала.
                </small>
              </div>
              <b>ПОСЛЕ ИГРЫ</b>
            </div>
          )}
          <div className="outfit-list">
            {OUTFIT_OPTIONS.map((outfit) => {
              const selected = game.run.avatar.outfit === outfit.id;
              return (
                <button
                  key={outfit.id}
                  type="button"
                  className={`outfit-card outfit-${outfit.id} ${selected ? "selected" : ""}`}
                  onClick={() => changeOutfit(outfit.id)}
                  disabled
                >
                  <span aria-hidden="true">{outfit.icon}</span>
                  <div>
                    <strong>{outfit.label}</strong>
                    <small>{outfit.subtitle}</small>
                  </div>
                  <b>{selected ? "база" : "арт готовится"}</b>
                </button>
              );
            })}
          </div>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "world" && (
        <UtilityPanel
          kicker="КАРТА МИРА"
          title="Куда сегодня?"
          onClose={() => setActivePanel(null)}
        >
          <p className="panel-intro">
            Купленная среда остаётся доступной. Улучшения ухода позже будут
            работать во всех её вариантах.
          </p>
          <div className="location-shop">
            {LOCATION_ORDER.map((location) => {
              const unlocked =
                game.meta.unlockedLocations.includes(location);
              const selected = game.run.location === location;
              const fit = locationFit(game.run.archetype, location);
              return (
                <button
                  key={location}
                  type="button"
                  className={`location-shop-card location-card-${location} ${selected ? "selected" : ""}`}
                  onClick={() => switchOrBuyLocation(location)}
                >
                  <span className="location-thumb" aria-hidden="true" />
                  <div>
                    <strong>{LOCATION_NAMES[location]}</strong>
                    <small>{fitCopy(fit)}</small>
                  </div>
                  <b>
                    {selected
                      ? "здесь"
                      : unlocked
                        ? "перейти"
                        : `◆ ${LOCATION_PRICES[location]}`}
                  </b>
                </button>
              );
            })}
          </div>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "gallery" && (
        <UtilityPanel
          kicker="АРХИВ ДУШ"
          title={`${game.meta.unlockedAchievements.length} / ${ACHIEVEMENTS.length} воспоминаний`}
          onClose={() => setActivePanel(null)}
          wide
        >
          <div className="gallery-grid">
            {ACHIEVEMENTS.map((achievement) => {
              const unlocked = game.meta.unlockedAchievements.includes(
                achievement.id,
              );
              return (
                <article
                  key={achievement.id}
                  className={`memory-card ${unlocked ? "unlocked" : "locked"}`}
                >
                  <div className="memory-photo" aria-hidden="true">
                    <span>{unlocked ? achievement.icon : "?"}</span>
                  </div>
                  <strong>{unlocked ? achievement.title : "Неизвестно"}</strong>
                  <small>{unlocked ? achievement.text : "Воспоминание ещё не случилось"}</small>
                </article>
              );
            })}
          </div>
        </UtilityPanel>
      )}

      {uiMode === "panel" && activePanel === "menu" && (
        <UtilityPanel
          kicker="СИСТЕМА"
          title="Меню"
          onClose={() => setActivePanel(null)}
        >
          <dl className="system-list">
            <div>
              <dt>Звук</dt>
              <dd>{game.settings.muted ? "выключен" : "включён"}</dd>
            </div>
            <div>
              <dt>Сохранение</dt>
              <dd>автоматическое</dd>
            </div>
            <div>
              <dt>Сеанс</dt>
              <dd>№ {game.run.sessionCount}</dd>
            </div>
            <div>
              <dt>Версия</dt>
              <dd>Alpha 0.8 · Визуальный фундамент</dd>
            </div>
          </dl>
          <button
            type="button"
            className="settings-button"
            onClick={toggleMute}
          >
            {game.settings.muted ? "Включить звук" : "Выключить звук"}
          </button>
          <button type="button" className="danger-button" onClick={resetAlpha}>
            Стереть тест и начать заново
          </button>
        </UtilityPanel>
      )}

      {uiMode === "creator" && avatarDraft && (
        <CreatorOverlay
          avatar={avatarDraft}
          isFirstEmbodiment={game.run.phase === "creator"}
          onSelect={selectGenome}
          onPatch={patchAvatarDraft}
          onHairPreset={selectHairPreset}
          onConfirm={confirmAvatar}
          onCancel={closeAppearanceEditor}
        />
      )}

      {uiMode === "location" && game.run.phase === "location-choice" && (
        <LocationChoice
          archetype={game.run.archetype ?? "steady"}
          onChoose={chooseFirstLocation}
        />
      )}

      {uiMode === "conversation" && activeTalk && (
        <section
          className="vn-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vn-title"
          aria-live="polite"
        >
          <SoulPortrait
            avatar={game.run.avatar}
            expression={activeExpression}
            variant="conversation"
            name={game.run.soulName}
            visualState={characterVisualState}
          />
          <div
            className="vn-copy"
            data-settings-open={conversationSettingsOpen ? "true" : "false"}
          >
            <div className="vn-toolbar" aria-label="Управление разговором">
              <button
                className={`vn-tool-button ${game.settings.muted ? "is-muted" : ""}`}
                type="button"
                onClick={() =>
                  setConversationSettingsOpen((current) => !current)
                }
                aria-expanded={conversationSettingsOpen}
                aria-label="Настройки разговора"
                title="Настройки"
              >
                <HudIcon kind="settings" />
              </button>
              <button
                className="vn-tool-button vn-close-button"
                type="button"
                onClick={closeTalk}
                aria-label="Закрыть разговор"
                title="Вернуться в мир"
              >
                ×
              </button>
            </div>

            {conversationSettingsOpen && (
              <aside className="vn-settings-popover" aria-label="Настройки">
                <button type="button" onClick={toggleMute}>
                  {game.settings.muted ? "Включить звук" : "Выключить звук"}
                </button>
                <small>Прогресс сохраняется автоматически</small>
              </aside>
            )}

            <div className="vn-text">
              <p className="speaker">{game.run.soulName}</p>
              <h2 id="vn-title">{activeTalk.title}</h2>
              <p>{talkResponse?.text ?? activeTalk.question}</p>
            </div>

            <div className="vn-actions">
              {talkResponse ? (
                <div className="vn-response-actions">
                  <span className="talk-result">
                    {talkResponse.rewarded
                      ? "Связь укрепилась · +5 монет"
                      : "Она помнит этот разговор"}
                  </span>
                  <button
                    type="button"
                    className="action-button"
                    onClick={closeTalk}
                  >
                    Вернуться в мир
                  </button>
                </div>
              ) : (
                <div className="vn-choices">
                  {activeTalk.choices.map((choice) => (
                    <button
                      key={choice.tone}
                      type="button"
                      onClick={() => completeTalk(activeTalk, choice)}
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {uiMode === "minigame" && miniGame && (
        <MiniGameOverlay
          kind={miniGame}
          avatar={game.run.avatar}
          location={game.run.location ?? "room"}
          collected={collectedTargets}
          washProgress={washProgress}
          onCollect={collectTarget}
          onClose={closeMiniGame}
          onWashStart={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setScrubbing(true);
          }}
          onWashEnd={() => setScrubbing(false)}
          onWashMove={handleWashMove}
        />
      )}

      {uiMode === "story" && dialogue}

      {showHud && (
        <footer className="status-strip">
        <span className={audioStarted ? "online" : ""} aria-hidden="true" />
        {game.run.phase === "free"
          ? lowestNeed < 30
            ? "ей нужно внимание"
            : "мир стабилен"
          : audioStarted
            ? "канал открыт"
            : "ожидание контакта"}
        <strong>
          {game.run.phase === "free"
            ? "СОХРАНЕНО"
            : game.run.avatar.confirmed
              ? "ГЛАВА 01"
              : "ПРОЛОГ"}
        </strong>
        </footer>
      )}
    </main>
  );
}

function ObjectActionMenu({
  objectId,
  tier,
  coins,
  inspectOpen,
  onInteract,
  onUpgrade,
  onInspect,
  onClose,
}: {
  objectId: FunctionalObjectId;
  tier: UpgradeTier;
  coins: number;
  inspectOpen: boolean;
  onInteract: () => void;
  onUpgrade: () => void;
  onInspect: () => void;
  onClose: () => void;
}) {
  const definition = INTERACTIVE_OBJECT_DEFINITIONS[objectId];
  const current = upgradeLevel(definition, tier);
  const next = nextUpgradeLevel(definition, tier);

  return (
    <aside
      className="object-action-menu"
      role="dialog"
      aria-modal="false"
      aria-labelledby="object-action-title"
      data-functional-id={objectId}
      data-upgrade-tier={tier}
    >
      <button
        type="button"
        className="object-action-close"
        onClick={onClose}
        aria-label="Закрыть меню предмета"
      >
        ×
      </button>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={definition.iconSrc} alt="" draggable={false} />
        <div>
          <p className="panel-kicker">ПРЕДМЕТ · {current.label}</p>
          <h2 id="object-action-title">{definition.displayName}</h2>
        </div>
      </header>
      <button
        type="button"
        className="object-primary-action"
        onClick={onInteract}
      >
        <strong>{definition.primaryAction.label}</strong>
        <small>{current.effectDescription}</small>
        <span aria-hidden="true">›</span>
      </button>
      <div className="object-secondary-actions">
        <button type="button" onClick={onUpgrade} disabled={!next}>
          <strong>{next ? "Улучшить" : "Максимум"}</strong>
          <small>
            {next
              ? `${next.effectDescription} · ${next.cost} монет`
              : "Все уровни открыты"}
          </small>
          {next && <i data-affordable={coins >= next.cost}>{coins}/{next.cost}</i>}
        </button>
        <button
          type="button"
          onClick={onInspect}
          aria-expanded={inspectOpen}
        >
          <strong>{inspectOpen ? "Скрыть" : "Осмотреть"}</strong>
          <small>Узнать, как предмет устроен</small>
        </button>
      </div>
      {inspectOpen && (
        <p className="object-inspect-copy">{definition.inspectText}</p>
      )}
    </aside>
  );
}

function Dialogue({
  speaker,
  avatar,
  expression,
  showPortrait = true,
  children,
}: {
  speaker: string;
  avatar: AvatarState;
  expression: ExpressionState;
  showPortrait?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`dialogue-panel ${showPortrait ? "" : "dialogue-panel-no-portrait"}`}
      role="dialog"
      aria-modal="true"
      aria-live="polite"
    >
      {showPortrait &&
        (avatar.confirmed ? (
          <SoulPortrait
            avatar={avatar}
            expression={expression}
            variant="compact"
            name={speaker}
          />
        ) : (
          <div className="dialogue-signal-portrait" aria-hidden="true">
            <span />
          </div>
        ))}
      <div className="dialogue-copy">
        <p className="speaker">{speaker}</p>
        {children}
      </div>
    </section>
  );
}

function ActionButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="action-button" type="button" onClick={onClick}>
      {children}
      <span aria-hidden="true">›</span>
    </button>
  );
}

function ChoiceGrid({ children }: { children: ReactNode }) {
  return <div className="choice-grid">{children}</div>;
}

function ChoiceButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="choice-button" type="button" onClick={onClick}>
      {children}
    </button>
  );
}

function HudIcon({ kind }: { kind: "settings" | "gallery" }) {
  if (kind === "gallery") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M3 5h26v22H3z" fill="currentColor" />
        <path d="M7 9h18v14H7z" fill="#2b211d" />
        <path d="m8 21 6-7 4 4 3-3 4 6z" fill="#d9bd76" />
        <path d="M20 10h3v3h-3z" fill="#ffe19a" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      <path
        d="M13 2h6l1 4 4-2 4 4-2 4 4 1v6l-4 1 2 4-4 4-4-2-1 4h-6l-1-4-4 2-4-4 2-4-4-1v-6l4-1-2-4 4-4 4 2z"
        fill="currentColor"
      />
      <path d="M11 11h10v10H11z" fill="#2b211d" />
      <path d="M14 14h4v4h-4z" fill="#e5b965" />
    </svg>
  );
}

function NavIcon({ icon }: { icon: NavIconId }) {
  if (icon === "talk") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M3 5h26v18H13l-6 5v-5H3z" fill="currentColor" />
        <path d="M8 13h4v4H8zm6 0h4v4h-4zm6 0h4v4h-4z" fill="#2b211d" />
      </svg>
    );
  }

  if (icon === "care") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M4 16h24v4H4zm3 4h18l-3 7H10z" fill="currentColor" />
        <path d="M9 7h4v4H9zm8-4h4v4h-4zm4 7h5v5h-5z" fill="#9bd1c8" />
      </svg>
    );
  }

  if (icon === "games") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M5 15h22v12H5z" fill="currentColor" />
        <path d="M9 19h3v-3h3v3h3v3h-3v3h-3v-3H9z" fill="#2b211d" />
        <path d="M20 20h3v3h-3zm4-3h3v3h-3z" fill="#bd6756" />
        <path d="M18 5h4v10h-4z" fill="#6e4d35" />
        <path d="M17 3h6v5h-6z" fill="#d7664e" />
      </svg>
    );
  }

  if (icon === "style") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M14 4h5v4h-3v3h3l11 11v5H2v-5l11-11v-3h1z" fill="currentColor" />
        <path d="M6 23h20L18 15h-4z" fill="#2b211d" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" shapeRendering="crispEdges">
      <path d="M3 4h26v24H3z" fill="currentColor" />
      <path d="M7 8h18v16H7z" fill="#263f32" />
      <path d="m7 23 7-9 5 5 3-4 3 8z" fill="#7fa363" />
      <path d="M20 9h3v3h-3z" fill="#ffd878" />
    </svg>
  );
}

function NavButton({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: NavIconId;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={active ? "active" : ""}
      onClick={onClick}
      aria-pressed={active}
      title={label}
    >
      <span aria-hidden="true">
        <NavIcon icon={icon} />
      </span>
      <small>{label}</small>
    </button>
  );
}

function UtilityPanel({
  kicker,
  title,
  onClose,
  children,
  wide = false,
}: {
  kicker: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <aside className={`utility-panel ${wide ? "wide-panel" : ""}`}>
      <button
        type="button"
        className="panel-close"
        onClick={onClose}
        aria-label="Закрыть панель"
      >
        ×
      </button>
      <p className="panel-kicker">{kicker}</p>
      <h2>{title}</h2>
      {children}
    </aside>
  );
}

function NeedMeter({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: number;
}) {
  return (
    <div className="need-meter">
      <span aria-hidden="true">{icon}</span>
      <div>
        <div className="need-copy">
          <strong>{label}</strong>
          <small>{needWord(value)}</small>
        </div>
        <div
          className="need-track"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value)}
        >
          <i style={{ width: `${value}%` }} />
        </div>
      </div>
    </div>
  );
}

function CreatorOverlay({
  avatar,
  isFirstEmbodiment,
  onSelect,
  onPatch,
  onHairPreset,
  onConfirm,
  onCancel,
}: {
  avatar: AvatarState;
  isFirstEmbodiment: boolean;
  onSelect: (genomeId: SoulGenomeId) => void;
  onPatch: (patch: Partial<SoulAppearance>) => void;
  onHairPreset: (presetId: HairPresetId) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  type CreatorTab = "body" | "hair" | "fantasy";
  const [activeTab, setActiveTab] = useState<CreatorTab>("body");
  const selected = SOUL_GENOME_DESCRIPTORS[avatar.genomeId];
  const tabs: { id: CreatorTab; label: string; mark: string }[] = [
    { id: "body", label: "Тело", mark: "I" },
    { id: "hair", label: "Волосы", mark: "≈" },
    { id: "fantasy", label: "Особенности", mark: "✧" },
  ];
  const productionBodies = BODY_TYPE_OPTIONS.filter(
    (option) => option.id !== "plush",
  );
  const productionEars = EAR_OPTIONS.filter(
    (option) => option.id !== "webbed",
  );
  const productionHalos = HALO_OPTIONS.filter(
    (option) => option.id !== "pixel",
  );
  const productionWings = WING_OPTIONS.filter(
    (option) => option.id !== "small",
  );

  return (
    <section
      className="creator-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-title"
    >
      <div className="creator-heading">
        <div>
          <p className="panel-kicker">CHARACTER CONTRACT V2 · ВЕРТИКАЛЬНЫЙ СРЕЗ</p>
          <h2 id="creator-title">
            {isFirstEmbodiment ? "Собери свою Душу" : "Пересобрать форму"}
          </h2>
        </div>
        {!isFirstEmbodiment && (
          <button
            className="creator-close"
            type="button"
            onClick={onCancel}
            aria-label="Закрыть редактор без сохранения"
          >
            ×
          </button>
        )}
        <p>
          Здесь показаны только слои, уже приведённые к единому холсту
          256×420 и общему root. Непроверенные варианты временно скрыты, чтобы
          редактор больше не собирал анатомический Франкенштейн.
        </p>
      </div>

      <div className="creator-preset-row" aria-label="Готовые основы">
        <span>ГОТОВЫЕ ОСНОВЫ</span>
        {SOUL_GENOME_ORDER.map((genomeId) => {
          const genome = SOUL_GENOME_DESCRIPTORS[genomeId];
          const isSelected = genomeId === avatar.genomeId;

          return (
            <button
              key={genomeId}
              type="button"
              className={`creator-preset-chip ${isSelected ? "selected" : ""}`}
              style={
                {
                  "--genome-color-a": genome.palette[0],
                  "--genome-color-b": genome.palette[1],
                } as CSSProperties
              }
              onClick={() => onSelect(genomeId)}
              aria-pressed={isSelected}
            >
              <i aria-hidden="true">{genome.mark}</i>
              <span>{genome.label}</span>
            </button>
          );
        })}
      </div>

      <nav className="creator-layer-tabs" aria-label="Слои внешности">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? "selected" : ""}
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
          >
            <i aria-hidden="true">{tab.mark}</i>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      <div className="creator-layer-panel" data-creator-tab={activeTab}>
        {activeTab === "body" && (
          <>
            <CreatorOptionSection
              title="Телосложение"
              options={productionBodies}
              value={avatar.bodyType}
              onSelect={(bodyType) => onPatch({ bodyType })}
            />
          </>
        )}

        {activeTab === "hair" && (
          <CreatorOptionSection
            title="Причёска"
            options={HAIR_PRESET_OPTIONS}
            value={hairPresetForAvatar(avatar)}
            onSelect={onHairPreset}
          />
        )}

        {activeTab === "fantasy" && (
          <>
            <CreatorOptionSection
              title="Уши"
              options={productionEars}
              value={avatar.earType}
              onSelect={(earType) => onPatch({ earType })}
              compact
            />
            <CreatorOptionSection
              title="Рога"
              options={HORN_OPTIONS}
              value={avatar.horns}
              onSelect={(horns) => onPatch({ horns })}
              compact
            />
            <CreatorOptionSection
              title="Нимб"
              options={productionHalos}
              value={avatar.halo}
              onSelect={(halo) => onPatch({ halo })}
              compact
            />
            <CreatorOptionSection
              title="Крылья"
              options={productionWings}
              value={avatar.wings}
              onSelect={(wings) => onPatch({ wings })}
              compact
            />
            <CreatorOptionSection
              title="Хвост"
              options={TAIL_OPTIONS}
              value={avatar.tail}
              onSelect={(tail) => onPatch({ tail })}
              compact
            />
          </>
        )}

      </div>

      <div className="creator-art-contract-note" role="note">
        Лицо, оттенки кожи и отдельная одежда вернутся по одному после
        экспорта на этот же skeleton. Старые несовместимые файлы исключены из
        production-рендера, а не замаскированы CSS-сдвигами.
      </div>

      <div className="creator-lock-note" role="note">
        <span aria-hidden="true">◇</span>
        <p>
          <strong>Основа: {selected.label}.</strong> После воплощения внешность
          закрепится до завершения истории. Гардероб не меняет форму Души;
          совместимая одежда вернётся после отдельного v2-экспорта.
        </p>
      </div>
      <button className="creator-confirm" type="button" onClick={onConfirm}>
        {isFirstEmbodiment ? "Воплотить эту Душу" : "Сохранить новую форму"}
        <span aria-hidden="true">›</span>
      </button>
    </section>
  );
}

function hairPresetForAvatar(avatar: AvatarState): HairPresetId {
  if (avatar.hairGathered === "tail") return "silver_ponytail";
  if (avatar.hairGathered === "braid") return "rose_braid";
  if (avatar.hairGathered === "bun") return "chestnut_bun";
  if (avatar.hairBack === "bob" || avatar.hairBack === "short") {
    return "black_bob";
  }
  return "copper_waves";
}

function CreatorOptionSection<T extends string>({
  title,
  options,
  value,
  onSelect,
  compact = false,
}: {
  title: string;
  options: AppearanceOption<T>[];
  value: T;
  onSelect: (value: T) => void;
  compact?: boolean;
}) {
  return (
    <section className="creator-option-section">
      <h3>{title}</h3>
      <div className={`creator-option-grid ${compact ? "compact" : ""}`}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={value === option.id ? "selected" : ""}
            onClick={() => onSelect(option.id)}
            aria-pressed={value === option.id}
          >
            <i
              aria-hidden="true"
              style={option.swatch ? { background: option.swatch } : undefined}
            >
              {option.swatch ? "" : (option.mark ?? "◇")}
            </i>
            <span>
              <strong>{option.label}</strong>
              {!compact && <small>{option.detail}</small>}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function LocationChoice({
  archetype,
  onChoose,
}: {
  archetype: Archetype;
  onChoose: (location: LocationId) => void;
}) {
  return (
    <section className="location-choice-overlay">
      <div>
        <p className="panel-kicker">ПЕРВЫЙ ДОМ</p>
        <h2>Где ей очнуться?</h2>
        <p>
          Первый выбранный мир бесплатный. Остальные позже можно купить и
          менять когда захочется.
        </p>
      </div>
      <div className="location-choice-grid">
        {LOCATION_ORDER.map((location) => {
          const fit = locationFit(archetype, location);
          return (
            <button
              key={location}
              type="button"
              className={`location-choice-card location-card-${location} fit-${fit}`}
              onClick={() => onChoose(location)}
            >
              <span className="location-preview" aria-hidden="true" />
              <strong>{LOCATION_NAMES[location]}</strong>
              <small>{fitCopy(fit)}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MiniGameOverlay({
  kind,
  avatar,
  location,
  collected,
  washProgress,
  onCollect,
  onClose,
  onWashStart,
  onWashEnd,
  onWashMove,
}: {
  kind: MiniGame;
  avatar: AvatarState;
  location: LocationId;
  collected: number[];
  washProgress: number;
  onCollect: (index: number, required: number, kind: MiniGame) => void;
  onClose: () => void;
  onWashStart: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onWashEnd: () => void;
  onWashMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
}) {
  return (
    <section
      className={`minigame-overlay minigame-${kind} minigame-location-${location}`}
    >
      <header>
        <div>
          <p className="panel-kicker">МИНИ-ИГРА</p>
          <h2>
            {kind === "clean"
              ? "Цифровой субботник"
              : kind === "wash"
                ? "Пиксельный душ"
                : "Развеять суетные мысли"}
          </h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Выйти из игры">
          ×
        </button>
      </header>

      {kind === "clean" && (
        <>
          <p className="minigame-instruction">
            Очисти пятна: {collected.length} / {CLEAN_TARGETS.length}
          </p>
          <div className="target-field">
            <ActivitySoulFigure avatar={avatar} kind="clean" />
            {CLEAN_TARGETS.map((target, index) =>
              collected.includes(index) ? null : (
                <button
                  key={index}
                  type="button"
                  className="trash-target"
                  style={{ left: target.left, top: target.top }}
                  onClick={() =>
                    onCollect(index, CLEAN_TARGETS.length, "clean")
                  }
                  aria-label={`Убрать ${target.label}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={target.asset} alt="" draggable={false} />
                </button>
              ),
            )}
          </div>
        </>
      )}

      {kind === "thoughts" && (
        <>
          <p className="minigame-instruction">
            Лопни мысли: {collected.length} / {THOUGHT_TARGETS.length}
          </p>
          <div className="target-field thought-field">
            <ActivitySoulFigure avatar={avatar} kind="thoughts" />
            {THOUGHT_TARGETS.map((target, index) =>
              collected.includes(index) ? null : (
                <button
                  key={index}
                  type="button"
                  className="thought-target"
                  style={{ left: target.left, top: target.top }}
                  onClick={() =>
                    onCollect(index, THOUGHT_TARGETS.length, "thoughts")
                  }
                  aria-label={`Развеять суетную мысль ${index + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={target.asset}
                    alt=""
                    draggable={false}
                    data-cloud-size={target.size}
                  />
                </button>
              ),
            )}
          </div>
        </>
      )}

      {kind === "wash" && (
        <>
          <p className="minigame-instruction">
            Зажми и води пальцем по экрану, чтобы смыть пиксельную пыль.
          </p>
          <div
            className="wash-field"
            onPointerDown={onWashStart}
            onPointerUp={onWashEnd}
            onPointerCancel={onWashEnd}
            onPointerLeave={onWashEnd}
            onPointerMove={onWashMove}
          >
            <ActivitySoulFigure
              avatar={avatar}
              kind="wash"
              washProgress={washProgress}
            />
            <span
              className="wash-soap-trace"
              style={{ opacity: Math.max(0.18, 1 - washProgress / 115) }}
              aria-hidden="true"
            />
            {WASH_ZONES.map((zone, index) => (
              <i
                key={index}
                className="wash-zone"
                style={{
                  left: zone.left,
                  top: zone.top,
                  opacity: Math.max(0, 1 - washProgress / 100),
                }}
                aria-hidden="true"
              />
            ))}
          </div>
          <div className="wash-progress">
            <i style={{ width: `${washProgress}%` }} />
          </div>
        </>
      )}
    </section>
  );
}

function ActivitySoulFigure({
  avatar,
  kind,
  washProgress = 0,
}: {
  avatar: AvatarState;
  kind: MiniGame;
  washProgress?: number;
}) {
  const asset =
    kind === "thoughts"
      ? "/art/activities/thoughts/portrait-tension.png"
      : kind === "wash"
        ? "/art/activities/wash/bath-back.png"
        : "/art/activities/clean/half-kneel.png";

  return (
    <div
      className={`activity-soul-figure activity-soul-${kind}`}
      data-activity-pose={
        kind === "thoughts"
          ? "thoughts_tension_medium"
          : kind === "wash"
            ? "bath_back"
            : "half_kneel_wipe"
      }
      data-genome={avatar.genomeId}
      style={{ "--wash-clean": washProgress / 100 } as CSSProperties}
      aria-hidden="true"
    >
      {/* Every activity pose is authored on its own canvas. It is not a
          stretched Home sprite and does not inherit per-layer transforms. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="activity-character-art" src={asset} alt="" draggable={false} />
    </div>
  );
}
