import { useContext, useMemo, useState } from "react";
import {
  IconAlertTriangleFilled,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowsMove,
  IconArrowUp,
  IconCheck,
  IconEdit,
  IconExternalLink,
  IconLoader2,
  IconRefresh,
  IconRestore,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import { KeyboardLayoutContext } from "../contexts/KeyboardLayoutContext";
import { KeycodeSelector } from "../components/KeycodeSelector";
import { ResponsiveButton } from "../components/ResponsiveButton";
import { useGestureActions, type Action } from "../hooks/useGestureActions";
import { useKeymap, type BehaviorDefinition } from "../hooks/useKeymap";
import { useLanguage } from "../hooks/useLanguage";
import { useRuntimeMacro } from "../hooks/useRuntimeMacro";
import {
  findBehaviorByPredicate,
  formatBehaviorBinding,
} from "../lib/behaviorMetadata";
import {
  describeLayerMask,
  findNamedGestureAction,
  GESTURE_ACTION_CATEGORIES,
  GESTURE_PRESETS,
  keycodeForOs,
  selectableGestureLayers,
  type GestureOs,
  type GesturePreset,
} from "../lib/gestureActionCatalog";

const OS_STORAGE_KEY = "dya-studio-gesture-os";
const PRESET_STORAGE_KEY = "dya-studio-gesture-preset";

const DIRECTIONS = [
  { key: "Up", icon: IconArrowUp },
  { key: "Down", icon: IconArrowDown },
  { key: "Left", icon: IconArrowLeft },
  { key: "Right", icon: IconArrowRight },
] as const;

function readInitialOs(): GestureOs {
  try {
    const stored = localStorage.getItem(OS_STORAGE_KEY);
    if (stored === "win" || stored === "mac") return stored;
  } catch {
    // Ignore storage errors
  }
  return typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? "mac"
    : "win";
}

function readInitialPreset(): string | null {
  try {
    return localStorage.getItem(PRESET_STORAGE_KEY);
  } catch {
    return null;
  }
}

function findKeyPressBehavior(
  behaviors: Map<number, BehaviorDefinition>,
): BehaviorDefinition | undefined {
  return (
    findBehaviorByPredicate(
      behaviors,
      (metadata) => metadata?.shortCode === "KP",
    ) ??
    Array.from(behaviors.values()).find(
      (b) => b.displayName.toLowerCase().replace(/[\s_-]/g, "") === "keypress",
    )
  );
}

export function GestureActionsPage() {
  const { language, t } = useLanguage();
  const gestureActions = useGestureActions();
  const keymap = useKeymap();
  const runtimeMacro = useRuntimeMacro();
  const { layout: keyboardLayout } = useContext(KeyboardLayoutContext);

  const [os, setOs] = useState<GestureOs>(readInitialOs);
  const [selectedGroupTab, setSelectedGroupTab] = useState(0);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [selectorSlot, setSelectorSlot] = useState<number | null>(null);
  const [previewPreset, setPreviewPreset] = useState<GesturePreset | null>(
    null,
  );
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(
    readInitialPreset,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const langKey = language === "ja" ? "ja" : "en";

  const layers = useMemo(
    () =>
      (keymap.keymap?.layers ?? []).map((layer) => ({
        id: layer.id,
        name: layer.name,
      })),
    [keymap.keymap?.layers],
  );

  const keyPressBehavior = useMemo(
    () => findKeyPressBehavior(keymap.behaviors),
    [keymap.behaviors],
  );

  const offeredLayers = useMemo(
    () => selectableGestureLayers(layers, gestureActions.reservedLayers),
    [layers, gestureActions.reservedLayers],
  );

  const shownGroups = useMemo(() => {
    if (gestureActions.groupsSupported) {
      return gestureActions.groups;
    }
    const count = Math.ceil(gestureActions.totalSlots / 4);
    return Array.from({ length: count }, (_, index) => ({
      index,
      name: "",
      activeLayers: 0,
    }));
  }, [
    gestureActions.groups,
    gestureActions.groupsSupported,
    gestureActions.totalSlots,
  ]);

  const activeGroup =
    shownGroups[Math.min(selectedGroupTab, Math.max(0, shownGroups.length - 1))] ??
    null;

  const updateOs = (nextOs: GestureOs) => {
    setOs(nextOs);
    try {
      localStorage.setItem(OS_STORAGE_KEY, nextOs);
    } catch {
      // Ignore storage errors
    }
  };

  const describeBinding = (action: Action | undefined): string => {
    if (!action || action.behaviorId === 0) {
      return t("Not assigned");
    }
    if (keyPressBehavior && action.behaviorId === keyPressBehavior.id) {
      const named = findNamedGestureAction(action.param1);
      if (named) return named.label[langKey];
    }
    const behavior = keymap.behaviors.get(action.behaviorId);
    if (!behavior) {
      return t("Behavior {{id}}", { id: action.behaviorId });
    }
    return formatBehaviorBinding(
      {
        behaviorId: action.behaviorId,
        param1: action.param1,
        param2: action.param2,
      },
      behavior,
      {
        layers,
        keyboardLayout,
        runtimeMacros: runtimeMacro.macros,
      },
    );
  };

  const getSlotAction = (slot: number) =>
    gestureActions.actions.find((item) => item.slot === slot);
  const getSlotDefault = (slot: number) =>
    gestureActions.defaults.find((item) => item.slot === slot);

  const handleAssignNamed = async (slot: number, keycode: number) => {
    if (!keyPressBehavior) return;
    setStatusMessage(null);
    const ok = await gestureActions.setAction(
      {
        slot,
        behaviorId: keyPressBehavior.id,
        param1: keycode,
        param2: 0,
      },
      true,
    );
    if (ok) {
      setEditingSlot(null);
      setStatusMessage(t("Saved gesture action."));
    }
  };

  const handleResetSlot = async (slot: number) => {
    setStatusMessage(null);
    const ok = await gestureActions.resetAction(slot, true);
    if (ok) {
      setEditingSlot((current) => (current === slot ? null : current));
      setStatusMessage(t("Reset gesture action to default."));
    }
  };

  const handleToggleLayer = async (groupIndex: number, nextMask: number) => {
    setStatusMessage(null);
    const ok = await gestureActions.setGroupLayers(groupIndex, nextMask, true);
    if (ok) {
      setStatusMessage(t("Updated gesture group layers."));
    }
  };

  const handleApplyPreset = async (preset: GesturePreset) => {
    if (!keyPressBehavior) return;
    setStatusMessage(null);
    const entries: Action[] = preset.actions.map((item) => ({
      slot: item.slot,
      behaviorId: keyPressBehavior.id,
      param1: item.keycode,
      param2: 0,
    }));
    const ok = await gestureActions.applyPreset(entries, true);
    setPreviewPreset(null);
    if (ok) {
      setAppliedPresetId(preset.id);
      try {
        localStorage.setItem(PRESET_STORAGE_KEY, preset.id);
      } catch {
        // Ignore storage errors
      }
      setStatusMessage(
        t("Applied preset: {{name}}", { name: preset.name[langKey] }),
      );
    }
  };

  const selectorAction =
    selectorSlot !== null
      ? (getSlotAction(selectorSlot) ?? getSlotDefault(selectorSlot))
      : undefined;

  const busy = gestureActions.isLoading || gestureActions.isSaving;

  return (
    <div className="app-page p-4 sm:p-6 h-full">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="page-header flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:block shrink-0 p-2 rounded-lg bg-[var(--color-electric)]/10 border border-[var(--color-electric)]/20">
              <IconArrowsMove
                size={24}
                className="text-[var(--color-electric)]"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-medium text-[var(--color-text)]">
                {t("Gestures")}
              </h1>
              <p className="page-header-description text-sm text-[var(--color-text-muted)]">
                {t(
                  "Configure Korokoro Kit trackball gestures, layer assignments, and presets",
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {gestureActions.isAvailable && (
              <div
                className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5"
                role="group"
                aria-label={t("Shortcut OS")}
              >
                <button
                  type="button"
                  onClick={() => updateOs("win")}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                    os === "win"
                      ? "bg-[var(--color-electric)] text-white font-medium"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  Windows
                </button>
                <button
                  type="button"
                  onClick={() => updateOs("mac")}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                    os === "mac"
                      ? "bg-[var(--color-electric)] text-white font-medium"
                      : "text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                  }`}
                >
                  macOS
                </button>
              </div>
            )}
            <ResponsiveButton
              label={t("Reload")}
              className="btn-ghost text-sm flex items-center gap-1.5"
              onClick={() => void gestureActions.reload()}
              disabled={!gestureActions.isAvailable || busy}
            >
              <IconRefresh
                size={16}
                className={gestureActions.isLoading ? "animate-spin" : ""}
              />
            </ResponsiveButton>
          </div>
        </div>

        {/* Unavailable state */}
        {!gestureActions.isAvailable ? (
          <div className="glass-card p-6 space-y-3">
            <h2 className="text-base font-medium text-[var(--color-text)]">
              {t("Gestures: Not supported")}
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t(
                "The connected keyboard firmware does not expose the gesture action subsystem (jpttm__gesture_action).",
              )}
            </p>
            <a
              href="https://github.com/jpttm/zmk-feature-gesture-action"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-[var(--color-electric)] hover:underline"
            >
              <span>jpttm/zmk-feature-gesture-action</span>
              <IconExternalLink size={14} />
            </a>
          </div>
        ) : (
          <>
            {/* Error / Warning / Status banners */}
            {gestureActions.error && (
              <div
                role="alert"
                className="flex items-start gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-400"
              >
                <IconAlertTriangleFilled
                  size={18}
                  className="shrink-0 mt-0.5"
                />
                <span className="flex-1 break-words">
                  {gestureActions.error}
                </span>
                <button
                  type="button"
                  onClick={gestureActions.clearError}
                  aria-label={t("Dismiss")}
                  className="hover:opacity-80"
                >
                  <IconX size={16} />
                </button>
              </div>
            )}

            {gestureActions.namesWarning && (
              <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                <IconAlertTriangleFilled
                  size={16}
                  className="shrink-0 mt-0.5"
                />
                <span>
                  {t("Could not load slot names:")}{" "}
                  {gestureActions.namesWarning}
                </span>
              </div>
            )}

            {statusMessage && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-electric)]/10 border border-[var(--color-electric)]/30 text-xs text-[var(--color-electric)]">
                <IconCheck size={16} className="shrink-0" />
                <span className="flex-1">{statusMessage}</span>
                <button
                  type="button"
                  onClick={() => setStatusMessage(null)}
                  aria-label={t("Dismiss")}
                >
                  <IconX size={14} />
                </button>
              </div>
            )}

            {/* Presets */}
            <section className="glass-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <IconSparkles
                  size={18}
                  className="text-[var(--color-electric)]"
                />
                <h2 className="text-sm font-medium text-[var(--color-text)]">
                  {t("Gesture Presets")}
                </h2>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {t(
                  "Apply a preset to slots 0–15 (groups 1–4). You can preview all bindings before saving.",
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                {GESTURE_PRESETS.map((preset) => {
                  const isApplied = appliedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={busy || !keyPressBehavior}
                      onClick={() => setPreviewPreset(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition-colors flex items-center gap-1.5 disabled:opacity-50 ${
                        isApplied
                          ? "border-[var(--color-electric)] bg-[var(--color-electric)]/15 text-[var(--color-electric)] font-medium"
                          : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-electric)]/60"
                      }`}
                    >
                      {isApplied && <IconCheck size={14} />}
                      <span>{preset.name[langKey]}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Loading state */}
            {gestureActions.isLoading && gestureActions.totalSlots === 0 ? (
              <div className="glass-card p-8 flex items-center justify-center gap-2 text-sm text-[var(--color-text-muted)]">
                <IconLoader2 size={18} className="animate-spin" />
                <span>{t("Loading gestures...")}</span>
              </div>
            ) : shownGroups.length === 0 ? (
              <div className="glass-card p-6 text-sm text-[var(--color-text-muted)]">
                {t("No gesture slots reported by this keyboard.")}
              </div>
            ) : (
              <section className="glass-card overflow-hidden">
                {/* Group tabs */}
                <div
                  role="tablist"
                  aria-label={t("Gesture groups")}
                  className="flex overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-surface)]/50 px-2 pt-2 gap-1"
                >
                  {shownGroups.map((group, idx) => {
                    const active = activeGroup?.index === group.index;
                    const assignedLayers = describeLayerMask(
                      group.activeLayers,
                    );
                    const title =
                      group.name ||
                      t("Group {{number}}", { number: group.index + 1 });
                    return (
                      <button
                        key={group.index}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedGroupTab(idx);
                          setEditingSlot(null);
                        }}
                        className={`shrink-0 px-3 py-2 rounded-t-lg text-xs border border-b-0 transition-colors flex items-center gap-2 ${
                          active
                            ? "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] font-medium"
                            : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                        }`}
                      >
                        <span className="truncate max-w-[180px]">{title}</span>
                        {gestureActions.groupsSupported && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                              assignedLayers.length > 0
                                ? "bg-[var(--color-electric)]/15 text-[var(--color-electric)]"
                                : "bg-[var(--color-border)] text-[var(--color-text-muted)]"
                            }`}
                          >
                            {assignedLayers.length > 0
                              ? assignedLayers.map((id) => `L${id}`).join(",")
                              : t("Unassigned")}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Active group body */}
                {activeGroup && (
                  <div className="p-4 sm:p-5 space-y-5">
                    {/* Active layers */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
                        {t("Active Layers")}
                      </h3>
                      {gestureActions.groupsSupported ? (
                        <>
                          <div className="flex flex-wrap gap-2">
                            {offeredLayers.map((layer) => {
                              const mine =
                                (activeGroup.activeLayers & (1 << layer.id)) !==
                                0;
                              const owner = gestureActions.groups.find(
                                (g) =>
                                  g.index !== activeGroup.index &&
                                  (g.activeLayers & (1 << layer.id)) !== 0,
                              );
                              const takenByOther = !mine && owner !== undefined;
                              return (
                                <label
                                  key={layer.id}
                                  title={
                                    takenByOther
                                      ? t("Assigned to Group {{number}}", {
                                          number: owner.index + 1,
                                        })
                                      : undefined
                                  }
                                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs select-none transition-colors ${
                                    takenByOther
                                      ? "border-[var(--color-border)] bg-[var(--color-surface)]/40 text-[var(--color-text-muted)] opacity-60 cursor-not-allowed"
                                      : mine
                                        ? "border-[var(--color-electric)] bg-[var(--color-electric)]/15 text-[var(--color-text)] cursor-pointer"
                                        : "border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-electric)]/50 cursor-pointer"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={mine}
                                    disabled={busy || takenByOther}
                                    onChange={(event) => {
                                      const nextMask = event.target.checked
                                        ? activeGroup.activeLayers |
                                          (1 << layer.id)
                                        : activeGroup.activeLayers &
                                          ~(1 << layer.id);
                                      void handleToggleLayer(
                                        activeGroup.index,
                                        nextMask,
                                      );
                                    }}
                                    className="w-3.5 h-3.5 rounded accent-[var(--color-electric)]"
                                  />
                                  <span className="font-mono">
                                    L{layer.id}
                                  </span>
                                  {layer.name && (
                                    <span className="text-[var(--color-text-muted)]">
                                      {layer.name}
                                    </span>
                                  )}
                                  {takenByOther && (
                                    <span className="text-[10px] text-[var(--color-text-muted)]">
                                      (G{owner.index + 1})
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                          {describeLayerMask(activeGroup.activeLayers)
                            .length === 0 && (
                            <p className="text-xs text-[var(--color-text-muted)]">
                              {t(
                                "This group is currently unassigned and will not trigger on any layer.",
                              )}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {t(
                            "This firmware does not support changing gesture group layers at runtime.",
                          )}
                        </p>
                      )}
                    </div>

                    {/* 4-direction actions */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
                        {t("Direction Actions")}
                      </h3>
                      <div className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)] overflow-hidden">
                        {DIRECTIONS.map((dir, dirIndex) => {
                          const slot = activeGroup.index * 4 + dirIndex;
                          if (
                            gestureActions.totalSlots > 0 &&
                            slot >= gestureActions.totalSlots
                          ) {
                            return null;
                          }
                          const stored = getSlotAction(slot);
                          const fallback = getSlotDefault(slot);
                          const isCustom =
                            stored !== undefined && stored.behaviorId !== 0;
                          const effective = isCustom ? stored : fallback;
                          const slotName = gestureActions.slotNames[slot];
                          const isEditing = editingSlot === slot;
                          const DirIcon = dir.icon;

                          return (
                            <div key={slot} className="bg-[var(--color-bg)]">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-3">
                                <div className="flex items-center gap-2.5 sm:w-44 shrink-0">
                                  <span className="w-7 h-7 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
                                    <DirIcon
                                      size={16}
                                      className="text-[var(--color-electric)]"
                                    />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-[var(--color-text)]">
                                      {t(dir.key)}
                                    </p>
                                    <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                                      {slotName ||
                                        t("Slot {{slot}}", { slot })}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                                  <span className="text-sm text-[var(--color-text)]">
                                    {describeBinding(effective)}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                      isCustom
                                        ? "bg-[var(--color-electric)]/15 text-[var(--color-electric)]"
                                        : "bg-[var(--color-border)] text-[var(--color-text-muted)]"
                                    }`}
                                  >
                                    {isCustom ? t("Custom") : t("Default")}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      setEditingSlot(isEditing ? null : slot)
                                    }
                                    className="btn-ghost text-xs flex items-center gap-1"
                                  >
                                    <IconEdit size={14} />
                                    {isEditing ? t("Close") : t("Edit")}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy || !isCustom}
                                    onClick={() => void handleResetSlot(slot)}
                                    className="btn-ghost text-xs flex items-center gap-1 disabled:opacity-40"
                                    title={t("Reset to Default")}
                                  >
                                    <IconRestore size={14} />
                                    {t("Reset")}
                                  </button>
                                </div>
                              </div>

                              {/* Inline Action Editor */}
                              {isEditing && (
                                <div className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/40 p-4 space-y-4">
                                  {GESTURE_ACTION_CATEGORIES.map((category) => (
                                    <div
                                      key={category.key}
                                      className="space-y-1.5"
                                    >
                                      <h4 className="text-xs font-medium text-[var(--color-text-muted)]">
                                        {t(category.key)}
                                      </h4>
                                      <div className="flex flex-wrap gap-1.5">
                                        {category.actions.map((action) => {
                                          const code = keycodeForOs(action, os);
                                          const selected =
                                            isCustom &&
                                            keyPressBehavior !== undefined &&
                                            stored.behaviorId ===
                                              keyPressBehavior.id &&
                                            stored.param1 >>> 0 === code >>> 0;
                                          return (
                                            <button
                                              key={action.id}
                                              type="button"
                                              disabled={
                                                busy || !keyPressBehavior
                                              }
                                              onClick={() =>
                                                void handleAssignNamed(
                                                  slot,
                                                  code,
                                                )
                                              }
                                              className={`px-2.5 py-1 rounded-md text-xs border transition-colors disabled:opacity-50 ${
                                                selected
                                                  ? "border-[var(--color-electric)] bg-[var(--color-electric)] text-white"
                                                  : "border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-[var(--color-electric)]/60"
                                              }`}
                                            >
                                              {action.label[langKey]}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ))}

                                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)] flex-wrap">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => setSelectorSlot(slot)}
                                      className="btn-primary text-xs flex items-center gap-1.5"
                                    >
                                      <IconEdit size={14} />
                                      {t("Choose any ZMK behavior...")}
                                    </button>
                                    <div className="flex items-center gap-2">
                                      {isCustom && (
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() =>
                                            void handleResetSlot(slot)
                                          }
                                          className="btn-ghost text-xs flex items-center gap-1"
                                        >
                                          <IconRestore size={14} />
                                          {t("Reset to Default")}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setEditingSlot(null)}
                                        className="btn-ghost text-xs"
                                      >
                                        {t("Close")}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {/* Preset Preview Modal */}
      {previewPreset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gesture-preset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setPreviewPreset(null)}
        >
          <div
            className="glass-card p-5 max-w-lg w-full max-h-[85vh] flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="gesture-preset-modal-title"
                className="text-base font-medium text-[var(--color-text)]"
              >
                {t("Apply preset: {{name}}", {
                  name: previewPreset.name[langKey],
                })}
              </h2>
              <button
                type="button"
                className="btn-ghost p-1"
                aria-label={t("Close dialog")}
                onClick={() => setPreviewPreset(null)}
              >
                <IconX size={16} />
              </button>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {t(
                "The following gesture slots will be overwritten and saved to keyboard memory.",
              )}
            </p>
            <div className="overflow-y-auto border border-[var(--color-border)] rounded-lg divide-y divide-[var(--color-border)] text-xs">
              {previewPreset.actions.map((item) => {
                const groupNumber = Math.floor(item.slot / 4) + 1;
                const dir = DIRECTIONS[item.slot % 4];
                return (
                  <div
                    key={item.slot}
                    className="flex items-center justify-between gap-3 px-3 py-2"
                  >
                    <span className="text-[var(--color-text-muted)]">
                      {gestureActions.slotNames[item.slot] ||
                        `${t("Group {{number}}", { number: groupNumber })} · ${t(dir.key)}`}
                    </span>
                    <span className="text-[var(--color-text)] font-medium">
                      {item.label[langKey]}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() => setPreviewPreset(null)}
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-primary text-sm flex items-center gap-1.5"
                onClick={() => void handleApplyPreset(previewPreset)}
              >
                {gestureActions.isSaving && (
                  <IconLoader2 size={14} className="animate-spin" />
                )}
                {t("Apply preset")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full ZMK Behavior Selector Modal */}
      {selectorSlot !== null && (
        <KeycodeSelector
          open={selectorSlot !== null}
          targetLabel={`${t("Gestures")} · ${
            gestureActions.slotNames[selectorSlot] ||
            t("Slot {{slot}}", { slot: selectorSlot })
          }`}
          onClose={() => setSelectorSlot(null)}
          onSelect={(binding) => {
            const slot = selectorSlot;
            setSelectorSlot(null);
            setEditingSlot(null);
            setStatusMessage(null);
            void gestureActions
              .setAction(
                {
                  slot,
                  behaviorId: binding.behaviorId,
                  param1: binding.param1,
                  param2: binding.param2,
                },
                true,
              )
              .then((ok) => {
                if (ok) setStatusMessage(t("Saved gesture action."));
              });
          }}
          currentBinding={
            selectorAction
              ? {
                  behaviorId: selectorAction.behaviorId,
                  param1: selectorAction.param1,
                  param2: selectorAction.param2,
                }
              : {
                  behaviorId: keyPressBehavior?.id ?? 0,
                  param1: 0,
                  param2: 0,
                }
          }
          behaviors={keymap.behaviors}
          layers={layers}
          keyboardLayout={keyboardLayout}
          behaviorQuickSelects={["kp", "lt", "mt", "none", "transparent"]}
          runtimeMacros={runtimeMacro.macros}
        />
      )}
    </div>
  );
}
