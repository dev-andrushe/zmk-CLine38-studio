/**
 * Demo Gesture Action (Korokoro Kit) Custom Subsystem Handler
 *
 * Simulates `jpttm__gesture_action` with 6 groups x 4 directions (24 slots)
 * and 8-slot RPC paging to match real firmware behavior.
 */
import type {
  Action,
  Group,
  Request,
  Response,
} from "../../proto/jpttm/gesture_action/gesture_action";
import { createHidUsage, HID_USAGE_PAGE_KEYBOARD } from "../keycodes";

export const GESTURE_ACTION_IDENTIFIER = "jpttm__gesture_action";

const TOTAL_SLOTS = 24;
const PAGE_SIZE = 8;
const BEHAVIOR_KEY_PRESS = 10;

const kc = (mods: number, usage: number) =>
  (((mods & 0xff) << 24) | createHidUsage(HID_USAGE_PAGE_KEYBOARD, usage)) >>>
  0;

const CTRL = 0x01;
const SHIFT = 0x02;
const ALT = 0x04;

const SLOT_NAMES: string[] = [
  "Group 1 Up",
  "Group 1 Down",
  "Group 1 Left",
  "Group 1 Right",
  "Group 2 Up",
  "Group 2 Down",
  "Group 2 Left",
  "Group 2 Right",
  "Group 3 Up",
  "Group 3 Down",
  "Group 3 Left",
  "Group 3 Right",
  "Group 4 Up",
  "Group 4 Down",
  "Group 4 Left",
  "Group 4 Right",
  "Group 5 Up",
  "Group 5 Down",
  "Group 5 Left",
  "Group 5 Right",
  "Group 6 Up",
  "Group 6 Down",
  "Group 6 Left",
  "Group 6 Right",
];

function buildDefaults(): Action[] {
  const presets: Record<number, number> = {
    2: kc(ALT, 0x50), // Alt+Left (Back)
    3: kc(ALT, 0x4f), // Alt+Right (Forward)
    6: kc(ALT, 0x50),
    7: kc(ALT, 0x4f),
    8: kc(CTRL, 0x4a), // Ctrl+Home
    9: kc(CTRL, 0x4d), // Ctrl+End
    10: kc(ALT, 0x50),
    11: kc(ALT, 0x4f),
    12: kc(CTRL, 0x1d), // Ctrl+Z
    13: kc(CTRL, 0x1c), // Ctrl+Y
    14: kc(CTRL, 0x06), // Ctrl+C
    15: kc(CTRL, 0x19), // Ctrl+V
  };
  return Array.from({ length: TOTAL_SLOTS }, (_, slot) => {
    const code = presets[slot];
    if (code === undefined) {
      return { slot, behaviorId: 0, param1: 0, param2: 0 };
    }
    return { slot, behaviorId: BEHAVIOR_KEY_PRESS, param1: code, param2: 0 };
  });
}

function buildInitialActions(): Action[] {
  const actions: Action[] = Array.from({ length: TOTAL_SLOTS }, (_, slot) => ({
    slot,
    behaviorId: 0,
    param1: 0,
    param2: 0,
  }));
  // Seed one customized slot so Demo shows both Default and Custom states.
  actions[14] = {
    slot: 14,
    behaviorId: BEHAVIOR_KEY_PRESS,
    param1: kc(CTRL | SHIFT, 0x17), // Ctrl+Shift+T
    param2: 0,
  };
  return actions;
}

const INITIAL_GROUPS: Group[] = [
  { index: 0, name: "Group 1: Scroll + Navigation", activeLayers: 1 << 1 },
  { index: 1, name: "Group 2: Zoom + Navigation", activeLayers: 1 << 2 },
  { index: 2, name: "", activeLayers: 0 },
  { index: 3, name: "", activeLayers: 0 },
  { index: 4, name: "", activeLayers: 0 },
  { index: 5, name: "", activeLayers: 0 },
];

export class GestureActionHandler {
  private defaults: Action[] = buildDefaults();
  private actions: Action[] = buildInitialActions();
  private groups: Group[] = INITIAL_GROUPS.map((g) => ({ ...g }));
  // Reserve layer 0 (Base) in Demo so layers 1 (Lower) and 2 (Raise) stay selectable.
  private readonly reservedLayers = 0x01;

  process(request: Request): Response {
    if (request.getActions !== undefined) {
      const startSlot = request.getActions.startSlot;
      return {
        getActions: {
          totalSlots: TOTAL_SLOTS,
          startSlot,
          actions: this.actions
            .slice(startSlot, startSlot + PAGE_SIZE)
            .map((a) => ({ ...a })),
        },
      };
    }

    if (request.getDefaults !== undefined) {
      const startSlot = request.getDefaults.startSlot;
      return {
        getDefaults: {
          totalSlots: TOTAL_SLOTS,
          startSlot,
          actions: this.defaults
            .slice(startSlot, startSlot + PAGE_SIZE)
            .map((a) => ({ ...a })),
        },
      };
    }

    if (request.getSlotNames !== undefined) {
      const startSlot = request.getSlotNames.startSlot;
      return {
        getSlotNames: {
          totalSlots: TOTAL_SLOTS,
          startSlot,
          names: SLOT_NAMES.slice(startSlot, startSlot + PAGE_SIZE),
        },
      };
    }

    if (request.getGroups !== undefined) {
      return {
        getGroups: {
          groups: this.groups.map((g) => ({ ...g })),
          reservedLayers: this.reservedLayers,
        },
      };
    }

    if (request.setAction !== undefined) {
      const action = request.setAction.action;
      if (!action || action.slot >= TOTAL_SLOTS) {
        return { error: { message: "Slot out of range" } };
      }
      this.actions[action.slot] = { ...action };
      return { setAction: { success: true } };
    }

    if (request.resetAction !== undefined) {
      const { slot } = request.resetAction;
      if (slot >= TOTAL_SLOTS) {
        return { error: { message: "Slot out of range" } };
      }
      this.actions[slot] = { slot, behaviorId: 0, param1: 0, param2: 0 };
      return { resetAction: { success: true } };
    }

    if (request.setGroupLayers !== undefined) {
      const { index, activeLayers } = request.setGroupLayers;
      const group = this.groups.find((g) => g.index === index);
      if (!group) {
        return { error: { message: "Slot out of range" } };
      }
      group.activeLayers = activeLayers;
      return { setGroupLayers: { success: true } };
    }

    return { error: { message: "Unsupported request" } };
  }
}
