import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GestureActionsPage } from "../GestureActionsPage";
import { useGestureActions } from "../../hooks/useGestureActions";
import { useKeymap } from "../../hooks/useKeymap";
import { useRuntimeMacro } from "../../hooks/useRuntimeMacro";
import { LanguageProvider } from "../../contexts/LanguageContext";

jest.mock("../../hooks/useGestureActions");
jest.mock("../../hooks/useKeymap");
jest.mock("../../hooks/useRuntimeMacro");
jest.mock("../../components/KeycodeSelector", () => ({
  KeycodeSelector: () => null,
}));

const mockUseGestureActions = useGestureActions as jest.MockedFunction<
  typeof useGestureActions
>;
const mockUseKeymap = useKeymap as jest.MockedFunction<typeof useKeymap>;
const mockUseRuntimeMacro = useRuntimeMacro as jest.MockedFunction<
  typeof useRuntimeMacro
>;

function makeGestureState(overrides = {}) {
  return {
    isAvailable: true,
    actions: [
      { slot: 0, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 1, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 2, behaviorId: 10, param1: 0x04070050, param2: 0 }, // Alt+Left (Back)
      { slot: 3, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 4, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 5, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 6, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 7, behaviorId: 0, param1: 0, param2: 0 },
    ],
    defaults: [
      { slot: 0, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 1, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 2, behaviorId: 10, param1: 0x04070050, param2: 0 },
      { slot: 3, behaviorId: 10, param1: 0x0407004f, param2: 0 },
      { slot: 4, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 5, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 6, behaviorId: 0, param1: 0, param2: 0 },
      { slot: 7, behaviorId: 0, param1: 0, param2: 0 },
    ],
    slotNames: [
      "G1 Up",
      "G1 Down",
      "G1 Left",
      "G1 Right",
      "G2 Up",
      "G2 Down",
      "G2 Left",
      "G2 Right",
    ],
    groups: [
      { index: 0, name: "Group 1", activeLayers: 1 << 7 },
      { index: 1, name: "Group 2", activeLayers: 1 << 8 },
    ],
    reservedLayers: 0x7f,
    totalSlots: 8,
    isLoading: false,
    isSaving: false,
    error: null,
    namesWarning: null,
    groupsSupported: true,
    reload: jest.fn().mockResolvedValue(undefined),
    setAction: jest.fn().mockResolvedValue(true),
    resetAction: jest.fn().mockResolvedValue(true),
    setGroupLayers: jest.fn().mockResolvedValue(true),
    applyPreset: jest.fn().mockResolvedValue(true),
    clearError: jest.fn(),
    ...overrides,
  };
}

function renderPage(gestureOverrides = {}) {
  localStorage.clear();
  const gestureState = makeGestureState(gestureOverrides);
  mockUseGestureActions.mockReturnValue(gestureState);
  mockUseKeymap.mockReturnValue({
    keymap: {
      layers: [
        { id: 0, name: "Base", bindings: [] },
        { id: 7, name: "GESTURE1", bindings: [] },
        { id: 8, name: "GESTURE2", bindings: [] },
        { id: 9, name: "GESTURE3", bindings: [] },
      ],
    },
    behaviors: new Map([
      [
        10,
        {
          id: 10,
          displayName: "Key Press",
          metadata: [{ param1: [{ name: "key", hidUsage: {} }], param2: [] }],
        },
      ],
    ]),
  } as unknown as ReturnType<typeof useKeymap>);
  mockUseRuntimeMacro.mockReturnValue({
    macros: [],
  } as unknown as ReturnType<typeof useRuntimeMacro>);

  return {
    gestureState,
    ...render(
      <LanguageProvider>
        <GestureActionsPage />
      </LanguageProvider>,
    ),
  };
}

describe("GestureActionsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders unsupported message when subsystem is unavailable", () => {
    renderPage({ isAvailable: false });
    expect(screen.getByText("Gestures: Not supported")).toBeInTheDocument();
  });

  it("renders group tabs, reserved layers filtering, and mutual exclusion", async () => {
    const user = userEvent.setup();
    const { gestureState } = renderPage();

    expect(screen.getByRole("tab", { name: /Group 1/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Group 2/ })).toBeInTheDocument();

    // Reserved layer 0 (Base) is filtered out
    expect(screen.queryByLabelText(/L0/)).not.toBeInTheDocument();

    // Layer 7 is owned by Group 1 (checked), Layer 8 is owned by Group 2 (disabled)
    const layer7 = screen.getByRole("checkbox", { name: /L7/ });
    const layer8 = screen.getByRole("checkbox", { name: /L8/ });
    const layer9 = screen.getByRole("checkbox", { name: /L9/ });
    expect(layer7).toBeChecked();
    expect(layer8).toBeDisabled();
    expect(layer9).not.toBeChecked();

    await user.click(layer9);
    expect(gestureState.setGroupLayers).toHaveBeenCalledWith(
      0,
      (1 << 7) | (1 << 9),
      true,
    );
  });

  it("assigns a named action and resets a customized slot", async () => {
    const user = userEvent.setup();
    const { gestureState } = renderPage();

    await user.click(
      within(screen.getByRole("group", { name: "Shortcut OS" })).getByRole(
        "button",
        { name: "Windows" },
      ),
    );
    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    await user.click(editButtons[0]);

    await user.click(screen.getByRole("button", { name: "New tab" }));
    expect(gestureState.setAction).toHaveBeenCalledWith(
      { slot: 0, behaviorId: 10, param1: 0x01070017, param2: 0 },
      true,
    );

    const resetButtons = screen.getAllByRole("button", { name: "Reset" });
    await user.click(resetButtons[2]);
    expect(gestureState.resetAction).toHaveBeenCalledWith(2, true);
  });

  it("switches group tab and shows that group's slots", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("tab", { name: /Group 2/ }));
    expect(screen.getByText("G2 Up")).toBeInTheDocument();
  });

  it("opens preset preview modal and applies the preset", async () => {
    const user = userEvent.setup();
    const { gestureState } = renderPage();

    const presetButtons = screen.getAllByRole("button", { name: "Windows" });
    await user.click(presetButtons[presetButtons.length - 1]);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Apply preset" }));
    expect(gestureState.applyPreset).toHaveBeenCalledTimes(1);
    expect(gestureState.applyPreset.mock.calls[0][0]).toHaveLength(16);
  });
});
