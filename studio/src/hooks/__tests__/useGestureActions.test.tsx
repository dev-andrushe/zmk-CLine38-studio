import { renderHook, act, waitFor } from "@testing-library/react";
import {
  useGestureActions,
  GESTURE_ACTION_SUBSYSTEM_IDENTIFIER,
} from "../useGestureActions";
import { useCustomSubsystem } from "../useCustomSubsystem";
import type { Request, Response } from "../../proto/jpttm/gesture_action/gesture_action";

jest.mock("../useCustomSubsystem", () => ({
  useCustomSubsystem: jest.fn(),
}));

const mockUseCustomSubsystem = useCustomSubsystem as jest.MockedFunction<
  typeof useCustomSubsystem
>;

describe("useGestureActions", () => {
  let mockCall: jest.Mock<Promise<Response | null>, [Request]>;

  beforeEach(() => {
    mockCall = jest.fn();
    mockUseCustomSubsystem.mockReturnValue({
      subsystem: {
        index: 18,
        identifier: GESTURE_ACTION_SUBSYSTEM_IDENTIFIER,
        uiUrl: [],
      },
      ready: true,
      call: mockCall,
      callRPC: jest.fn(),
    } as ReturnType<typeof useCustomSubsystem>);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("loads paged actions, slot names, defaults, and groups on ready", async () => {
    mockCall.mockImplementation(async (req: Request): Promise<Response> => {
      if (req.getActions) {
        if (req.getActions.startSlot === 0) {
          return {
            getActions: {
              totalSlots: 4,
              startSlot: 0,
              actions: [
                { slot: 0, behaviorId: 0, param1: 0, param2: 0 },
                { slot: 1, behaviorId: 10, param1: 0x070004, param2: 0 },
              ],
            },
          };
        }
        return {
          getActions: {
            totalSlots: 4,
            startSlot: 2,
            actions: [
              { slot: 2, behaviorId: 0, param1: 0, param2: 0 },
              { slot: 3, behaviorId: 0, param1: 0, param2: 0 },
            ],
          },
        };
      }
      if (req.getSlotNames) {
        return {
          getSlotNames: {
            totalSlots: 4,
            startSlot: 0,
            names: ["G1 Up", "G1 Down", "G1 Left", "G1 Right"],
          },
        };
      }
      if (req.getDefaults) {
        return {
          getDefaults: {
            totalSlots: 4,
            startSlot: 0,
            actions: [
              { slot: 0, behaviorId: 10, param1: 0x070017, param2: 0 },
              { slot: 1, behaviorId: 0, param1: 0, param2: 0 },
              { slot: 2, behaviorId: 0, param1: 0, param2: 0 },
              { slot: 3, behaviorId: 0, param1: 0, param2: 0 },
            ],
          },
        };
      }
      if (req.getGroups) {
        return {
          getGroups: {
            groups: [{ index: 0, name: "Group 1", activeLayers: 1 << 7 }],
            reservedLayers: 0x7f,
          },
        };
      }
      return { error: { message: "Unexpected" } };
    });

    const { result } = renderHook(() => useGestureActions());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.totalSlots).toBe(4);
    expect(result.current.actions).toHaveLength(4);
    expect(result.current.slotNames).toEqual([
      "G1 Up",
      "G1 Down",
      "G1 Left",
      "G1 Right",
    ]);
    expect(result.current.defaults[0].param1).toBe(0x070017);
    expect(result.current.groups).toEqual([
      { index: 0, name: "Group 1", activeLayers: 128 },
    ]);
    expect(result.current.reservedLayers).toBe(0x7f);
    expect(result.current.groupsSupported).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it("handles setAction, resetAction, setGroupLayers, and applyPreset", async () => {
    mockCall.mockImplementation(async (req: Request): Promise<Response> => {
      if (req.getActions) {
        return {
          getActions: {
            totalSlots: 2,
            startSlot: 0,
            actions: [
              { slot: 0, behaviorId: 0, param1: 0, param2: 0 },
              { slot: 1, behaviorId: 10, param1: 0x070004, param2: 0 },
            ],
          },
        };
      }
      if (req.getSlotNames) {
        return {
          getSlotNames: { totalSlots: 2, startSlot: 0, names: ["Up", "Down"] },
        };
      }
      if (req.getDefaults) {
        return {
          getDefaults: { totalSlots: 2, startSlot: 0, actions: [] },
        };
      }
      if (req.getGroups) {
        return {
          getGroups: {
            groups: [{ index: 0, name: "G1", activeLayers: 1 << 7 }],
            reservedLayers: 0,
          },
        };
      }
      if (req.setAction) return { setAction: { success: true } };
      if (req.resetAction) return { resetAction: { success: true } };
      if (req.setGroupLayers) return { setGroupLayers: { success: true } };
      return { error: { message: "Unexpected" } };
    });

    const { result } = renderHook(() => useGestureActions());
    await waitFor(() => expect(result.current.actions).toHaveLength(2));

    let ok = false;
    await act(async () => {
      ok = await result.current.setAction(
        { slot: 0, behaviorId: 10, param1: 0x01070017, param2: 0 },
        true,
      );
    });
    expect(ok).toBe(true);
    expect(result.current.actions[0].param1).toBe(0x01070017);

    await act(async () => {
      ok = await result.current.resetAction(1, true);
    });
    expect(ok).toBe(true);
    expect(result.current.actions[1].behaviorId).toBe(0);

    await act(async () => {
      ok = await result.current.setGroupLayers(0, 1 << 8, true);
    });
    expect(ok).toBe(true);
    expect(result.current.groups[0].activeLayers).toBe(1 << 8);

    await act(async () => {
      ok = await result.current.applyPreset([
        { slot: 0, behaviorId: 10, param1: 0x01070006, param2: 0 },
        { slot: 1, behaviorId: 10, param1: 0x01070019, param2: 0 },
        // Beyond totalSlots (2): should be skipped
        { slot: 5, behaviorId: 10, param1: 0x0107001d, param2: 0 },
      ]);
    });
    expect(ok).toBe(true);
    expect(result.current.actions[0].param1).toBe(0x01070006);
    expect(result.current.actions[1].param1).toBe(0x01070019);
  });

  it("reports unavailable subsystem cleanly", () => {
    mockUseCustomSubsystem.mockReturnValue({
      subsystem: null,
      ready: false,
      call: mockCall,
      callRPC: jest.fn(),
    } as ReturnType<typeof useCustomSubsystem>);

    const { result } = renderHook(() => useGestureActions());
    expect(result.current.isAvailable).toBe(false);
    expect(mockCall).not.toHaveBeenCalled();
  });

  it("surfaces RPC errors on load", async () => {
    mockCall.mockResolvedValue({ error: { message: "Boom" } });
    const { result } = renderHook(() => useGestureActions());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toContain("Boom");
  });
});
