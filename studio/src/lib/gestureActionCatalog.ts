/**
 * Catalog of named actions and presets for Korokoro Kit
 * (`jpttm/zmk-feature-gesture-action`).
 *
 * HID usage packing matches `src/lib/keycodes.ts`:
 * - bits 0-15: usage code
 * - bits 16-23: usage page (0x07 keyboard, 0x0c consumer)
 * - bits 24-31: modifier flags
 */
import {
  createHidUsage,
  HID_USAGE_PAGE_CONSUMER,
  HID_USAGE_PAGE_KEYBOARD,
} from "./keycodes";

const CTRL = 0x01;
const SHIFT = 0x02;
const ALT = 0x04;
const GUI = 0x08;

const kc = (mods: number, usage: number): number =>
  (((mods & 0xff) << 24) | createHidUsage(HID_USAGE_PAGE_KEYBOARD, usage)) >>>
  0;
const cc = (usage: number): number =>
  createHidUsage(HID_USAGE_PAGE_CONSUMER, usage) >>> 0;

const K = {
  A: 0x04,
  C: 0x06,
  D: 0x07,
  F: 0x09,
  R: 0x15,
  S: 0x16,
  T: 0x17,
  V: 0x19,
  W: 0x1a,
  X: 0x1b,
  Y: 0x1c,
  Z: 0x1d,
  ENTER: 0x28,
  ESC: 0x29,
  TAB: 0x2b,
  LBRACKET: 0x2f,
  RBRACKET: 0x30,
  F3: 0x3c,
  F4: 0x3d,
  F5: 0x3e,
  F11: 0x44,
  HOME: 0x4a,
  PGUP: 0x4b,
  DEL: 0x4c,
  END: 0x4d,
  PGDN: 0x4e,
  RIGHT: 0x4f,
  LEFT: 0x50,
  DOWN: 0x51,
  UP: 0x52,
} as const;

export type GestureOs = "win" | "mac";

export type GestureCategoryKey =
  | "Browser"
  | "Window"
  | "Editing"
  | "Navigation"
  | "Media";

export interface NamedGestureAction {
  id: string;
  label: { ja: string; en: string };
  win: number;
  mac?: number;
}

export interface GestureCategory {
  key: GestureCategoryKey;
  actions: NamedGestureAction[];
}

const named = (
  id: string,
  ja: string,
  en: string,
  win: number,
  mac?: number,
): NamedGestureAction => ({ id, label: { ja, en }, win, mac });

export const GESTURE_ACTION_CATEGORIES: GestureCategory[] = [
  {
    key: "Browser",
    actions: [
      named("newTab", "新しいタブ", "New tab", kc(CTRL, K.T), kc(GUI, K.T)),
      named("closeTab", "タブを閉じる", "Close tab", kc(CTRL, K.W), kc(GUI, K.W)),
      named("nextTab", "次のタブ", "Next tab", kc(CTRL, K.TAB)),
      named("prevTab", "前のタブ", "Previous tab", kc(CTRL | SHIFT, K.TAB)),
      named(
        "reopenTab",
        "閉じたタブを戻す",
        "Reopen closed tab",
        kc(CTRL | SHIFT, K.T),
        kc(GUI | SHIFT, K.T),
      ),
      named(
        "back",
        "戻る",
        "Back",
        kc(ALT, K.LEFT),
        kc(GUI, K.LBRACKET),
      ),
      named(
        "forward",
        "進む",
        "Forward",
        kc(ALT, K.RIGHT),
        kc(GUI, K.RBRACKET),
      ),
      named("reload", "再読み込み", "Reload", kc(0, K.F5), kc(GUI, K.R)),
      named("find", "ページ内検索", "Find", kc(CTRL, K.F), kc(GUI, K.F)),
    ],
  },
  {
    key: "Window",
    actions: [
      named(
        "taskView",
        "タスクビュー / Mission Control",
        "Task view / Mission Control",
        kc(GUI, K.TAB),
        kc(CTRL, K.UP),
      ),
      named(
        "showDesktop",
        "デスクトップを表示",
        "Show desktop",
        kc(GUI, K.D),
        kc(0, K.F11),
      ),
      named(
        "desktopLeft",
        "左のデスクトップ",
        "Desktop left",
        kc(CTRL | GUI, K.LEFT),
        kc(CTRL, K.LEFT),
      ),
      named(
        "desktopRight",
        "右のデスクトップ",
        "Desktop right",
        kc(CTRL | GUI, K.RIGHT),
        kc(CTRL, K.RIGHT),
      ),
      named(
        "switchApp",
        "アプリを切り替え",
        "Switch app",
        kc(ALT, K.TAB),
        kc(GUI, K.TAB),
      ),
      named(
        "closeWindow",
        "ウィンドウを閉じる",
        "Close window",
        kc(ALT, K.F4),
        kc(GUI, K.W),
      ),
    ],
  },
  {
    key: "Editing",
    actions: [
      named("copy", "コピー", "Copy", kc(CTRL, K.C), kc(GUI, K.C)),
      named("paste", "貼り付け", "Paste", kc(CTRL, K.V), kc(GUI, K.V)),
      named("cut", "切り取り", "Cut", kc(CTRL, K.X), kc(GUI, K.X)),
      named("undo", "元に戻す", "Undo", kc(CTRL, K.Z), kc(GUI, K.Z)),
      named(
        "redo",
        "やり直し",
        "Redo",
        kc(CTRL, K.Y),
        kc(GUI | SHIFT, K.Z),
      ),
      named(
        "selectAll",
        "すべて選択",
        "Select all",
        kc(CTRL, K.A),
        kc(GUI, K.A),
      ),
      named("save", "保存", "Save", kc(CTRL, K.S), kc(GUI, K.S)),
      named("delete", "削除", "Delete", kc(0, K.DEL)),
    ],
  },
  {
    key: "Navigation",
    actions: [
      named(
        "docTop",
        "先頭へ",
        "Top of document",
        kc(CTRL, K.HOME),
        kc(GUI, K.UP),
      ),
      named(
        "docEnd",
        "末尾へ",
        "End of document",
        kc(CTRL, K.END),
        kc(GUI, K.DOWN),
      ),
      named("pageUp", "1画面上へ", "Page up", kc(0, K.PGUP)),
      named("pageDown", "1画面下へ", "Page down", kc(0, K.PGDN)),
      named("lineStart", "行頭へ", "Start of line", kc(0, K.HOME)),
      named("lineEnd", "行末へ", "End of line", kc(0, K.END)),
      named("escape", "Esc", "Escape", kc(0, K.ESC)),
      named("enter", "Enter", "Enter", kc(0, K.ENTER)),
    ],
  },
  {
    key: "Media",
    actions: [
      named("playPause", "再生 / 一時停止", "Play / pause", cc(0xcd)),
      named("nextTrack", "次の曲", "Next track", cc(0xb5)),
      named("prevTrack", "前の曲", "Previous track", cc(0xb6)),
      named("volUp", "音量を上げる", "Volume up", cc(0xe9)),
      named("volDown", "音量を下げる", "Volume down", cc(0xea)),
      named("mute", "ミュート", "Mute", cc(0xe2)),
      named("browserBack", "ブラウザで戻る", "Browser back", cc(0x224)),
      named("browserForward", "ブラウザで進む", "Browser forward", cc(0x225)),
    ],
  },
];

export interface GesturePresetAction {
  slot: number;
  keycode: number;
  label: { ja: string; en: string };
}

export interface GesturePreset {
  id: string;
  name: { ja: string; en: string };
  actions: GesturePresetAction[];
}

const p = (
  slot: number,
  keycode: number,
  ja: string,
  en: string,
): GesturePresetAction => ({ slot, keycode, label: { ja, en } });

export const GESTURE_PRESETS: GesturePreset[] = [
  {
    id: "windows",
    name: { ja: "Windows 向け", en: "Windows" },
    actions: [
      p(0, kc(CTRL, K.T), "新しいタブ", "New tab"),
      p(1, kc(CTRL, K.W), "タブを閉じる", "Close tab"),
      p(2, kc(CTRL | SHIFT, K.TAB), "前のタブ", "Previous tab"),
      p(3, kc(CTRL, K.TAB), "次のタブ", "Next tab"),
      p(4, kc(GUI, K.TAB), "タスクビュー", "Task view"),
      p(5, kc(GUI, K.D), "デスクトップを表示", "Show desktop"),
      p(6, kc(CTRL | GUI, K.LEFT), "左の仮想デスクトップ", "Desktop left"),
      p(7, kc(CTRL | GUI, K.RIGHT), "右の仮想デスクトップ", "Desktop right"),
      p(8, kc(CTRL, K.HOME), "先頭へ", "Top of document"),
      p(9, kc(CTRL, K.END), "末尾へ", "End of document"),
      p(10, kc(ALT, K.LEFT), "戻る", "Back"),
      p(11, kc(ALT, K.RIGHT), "進む", "Forward"),
      p(12, kc(CTRL, K.Z), "元に戻す", "Undo"),
      p(13, kc(CTRL, K.Y), "やり直し", "Redo"),
      p(14, kc(CTRL, K.C), "コピー", "Copy"),
      p(15, kc(CTRL, K.V), "貼り付け", "Paste"),
    ],
  },
  {
    id: "macos",
    name: { ja: "macOS 向け", en: "macOS" },
    actions: [
      p(0, kc(GUI, K.T), "新しいタブ", "New tab"),
      p(1, kc(GUI, K.W), "タブを閉じる", "Close tab"),
      p(2, kc(CTRL | SHIFT, K.TAB), "前のタブ", "Previous tab"),
      p(3, kc(CTRL, K.TAB), "次のタブ", "Next tab"),
      p(4, kc(CTRL, K.UP), "Mission Control", "Mission Control"),
      p(5, kc(0, K.F11), "デスクトップを表示", "Show desktop"),
      p(6, kc(CTRL, K.LEFT), "左のスペース", "Space left"),
      p(7, kc(CTRL, K.RIGHT), "右のスペース", "Space right"),
      p(8, kc(GUI, K.UP), "先頭へ", "Top of document"),
      p(9, kc(GUI, K.DOWN), "末尾へ", "End of document"),
      p(10, kc(GUI, K.LBRACKET), "戻る", "Back"),
      p(11, kc(GUI, K.RBRACKET), "進む", "Forward"),
      p(12, kc(GUI, K.Z), "元に戻す", "Undo"),
      p(13, kc(GUI | SHIFT, K.Z), "やり直し", "Redo"),
      p(14, kc(GUI, K.C), "コピー", "Copy"),
      p(15, kc(GUI, K.V), "貼り付け", "Paste"),
    ],
  },
  {
    id: "macos-mission",
    name: { ja: "macOS 向け（アプリ切替重視）", en: "macOS (app switching)" },
    actions: [
      p(0, kc(GUI, K.TAB), "アプリ切替", "Switch app"),
      p(1, kc(GUI, K.F3), "デスクトップを表示", "Show desktop"),
      p(2, kc(CTRL, K.LEFT), "左のスペース", "Space left"),
      p(3, kc(CTRL, K.RIGHT), "右のスペース", "Space right"),
      p(4, kc(GUI, K.T), "新しいタブ", "New tab"),
      p(5, kc(GUI, K.W), "タブを閉じる", "Close tab"),
      p(6, kc(CTRL | SHIFT, K.TAB), "前のタブ", "Previous tab"),
      p(7, kc(CTRL, K.TAB), "次のタブ", "Next tab"),
      p(8, kc(GUI, K.UP), "先頭へ", "Top of document"),
      p(9, kc(GUI, K.DOWN), "末尾へ", "End of document"),
      p(10, kc(GUI, K.LBRACKET), "戻る", "Back"),
      p(11, kc(GUI, K.RBRACKET), "進む", "Forward"),
      p(12, kc(GUI, K.Z), "元に戻す", "Undo"),
      p(13, kc(GUI | SHIFT, K.Z), "やり直し", "Redo"),
      p(14, kc(GUI, K.C), "コピー", "Copy"),
      p(15, kc(GUI, K.V), "貼り付け", "Paste"),
    ],
  },
  {
    id: "media",
    name: { ja: "メディア操作（OS共通）", en: "Media (any OS)" },
    actions: [
      p(0, cc(0xe9), "音量を上げる", "Volume up"),
      p(1, cc(0xea), "音量を下げる", "Volume down"),
      p(2, cc(0xb6), "前の曲", "Previous track"),
      p(3, cc(0xb5), "次の曲", "Next track"),
      p(4, cc(0xcd), "再生 / 一時停止", "Play / pause"),
      p(5, cc(0xe2), "ミュート", "Mute"),
      p(6, cc(0x224), "ブラウザで戻る", "Browser back"),
      p(7, cc(0x225), "ブラウザで進む", "Browser forward"),
      p(8, kc(0, K.HOME), "行頭へ", "Start of line"),
      p(9, kc(0, K.END), "行末へ", "End of line"),
      p(10, kc(0, K.LEFT), "左", "Left"),
      p(11, kc(0, K.RIGHT), "右", "Right"),
      p(12, kc(CTRL, K.Z), "元に戻す", "Undo"),
      p(13, kc(CTRL, K.Y), "やり直し", "Redo"),
      p(14, kc(CTRL, K.C), "コピー", "Copy"),
      p(15, kc(CTRL, K.V), "貼り付け", "Paste"),
    ],
  },
];

export function keycodeForOs(
  action: NamedGestureAction,
  os: GestureOs,
): number {
  return os === "mac" ? (action.mac ?? action.win) : action.win;
}

export function findNamedGestureAction(
  keycode: number,
): NamedGestureAction | undefined {
  const normalized = keycode >>> 0;
  for (const category of GESTURE_ACTION_CATEGORIES) {
    for (const action of category.actions) {
      if (
        action.win >>> 0 === normalized ||
        (action.mac !== undefined && action.mac >>> 0 === normalized)
      ) {
        return action;
      }
    }
  }
  return undefined;
}

/** Layer indices covered by a bitmask (bits 0..30). */
export function describeLayerMask(mask: number): number[] {
  const result: number[] = [];
  for (let layer = 0; layer < 31; layer++) {
    if ((mask & (1 << layer)) !== 0) {
      result.push(layer);
    }
  }
  return result;
}

const FALLBACK_LAYERS: Array<{ id: number; name: string }> = [
  4, 5, 6, 7, 8, 9, 10,
].map((id) => ({ id, name: "" }));

export function selectableGestureLayers(
  layers: Array<{ id: number; name: string }>,
  reservedLayers?: number,
): Array<{ id: number; name: string }> {
  if (layers.length === 0) {
    return FALLBACK_LAYERS;
  }
  const reserved = reservedLayers ?? 0;
  return layers.filter((layer) => (reserved & (1 << layer.id)) === 0);
}
