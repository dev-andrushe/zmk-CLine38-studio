/**
 * useGestureActions Hook
 *
 * Provides access to jpttm/zmk-feature-gesture-action (Korokoro Kit) over the
 * custom ZMK Studio RPC subsystem (`jpttm__gesture_action`).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useCustomSubsystem } from "./useCustomSubsystem";
import { studioLockErrorText } from "../lib/studioUnlock";
import {
  Request,
  Response,
  type Action,
  type Group,
} from "../proto/jpttm/gesture_action/gesture_action";

export type { Action, Group };

export const GESTURE_ACTION_SUBSYSTEM_IDENTIFIER = "jpttm__gesture_action";
export const UNSET_BEHAVIOR_ID = 0;

const CODEC = {
  encode: (request: Request) => Request.encode(request).finish(),
  decode: (payload: Uint8Array) => Response.decode(payload),
};

export interface UseGestureActionsReturn {
  isAvailable: boolean;
  actions: Action[];
  defaults: Action[];
  slotNames: string[];
  groups: Group[];
  reservedLayers: number | undefined;
  totalSlots: number;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  namesWarning: string | null;
  groupsSupported: boolean;
  reload: () => Promise<void>;
  setAction: (action: Action, persist?: boolean) => Promise<boolean>;
  resetAction: (slot: number, persist?: boolean) => Promise<boolean>;
  setGroupLayers: (
    index: number,
    activeLayers: number,
    persist?: boolean,
  ) => Promise<boolean>;
  applyPreset: (entries: Action[], persist?: boolean) => Promise<boolean>;
  clearError: () => void;
}

export function useGestureActions({
  autoLoad = true,
}: { autoLoad?: boolean } = {}): UseGestureActionsReturn {
  const { subsystem, ready, call } = useCustomSubsystem(
    GESTURE_ACTION_SUBSYSTEM_IDENTIFIER,
    CODEC,
  );
  const [actions, setActions] = useState<Action[]>([]);
  const [defaults, setDefaults] = useState<Action[]>([]);
  const [slotNames, setSlotNames] = useState<string[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [reservedLayers, setReservedLayers] = useState<number | undefined>(
    undefined,
  );
  const [totalSlots, setTotalSlots] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [namesWarning, setNamesWarning] = useState<string | null>(null);
  const [groupsSupported, setGroupsSupported] = useState(false);

  const callRpc = useCallback(
    async (request: Request): Promise<Response | null> => {
      if (!ready) {
        setError("Not connected to device or subsystem not found");
        return null;
      }

      let response: Response | null;
      try {
        response = await call(request);
      } catch (err) {
        const locked = studioLockErrorText(err);
        if (locked !== null) {
          setError(locked);
          return null;
        }
        throw err;
      }

      if (!response) {
        return null;
      }
      if (response.error) {
        setError(response.error.message);
        return response;
      }
      setError(null);
      return response;
    },
    [ready, call],
  );

  const inFlightRef = useRef(false);

  const reload = useCallback(async () => {
    if (!ready) {
      setActions([]);
      setDefaults([]);
      setSlotNames([]);
      setGroups([]);
      setReservedLayers(undefined);
      setTotalSlots(0);
      setGroupsSupported(false);
      setNamesWarning(null);
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    setIsLoading(true);
    setError(null);
    setNamesWarning(null);

    try {
      // 1. Paged actions (required)
      const collectedActions: Action[] = [];
      let startSlot = 0;
      let nextTotalSlots = 0;
      for (;;) {
        const res = await callRpc(
          Request.create({ getActions: { startSlot } }),
        );
        if (!res) {
          throw new Error("No response from device");
        }
        if (res.error) {
          throw new Error(res.error.message);
        }
        if (!res.getActions) {
          throw new Error("Unexpected gesture action response");
        }
        nextTotalSlots = res.getActions.totalSlots;
        collectedActions.push(...res.getActions.actions);
        if (
          res.getActions.actions.length === 0 ||
          collectedActions.length >= nextTotalSlots
        ) {
          break;
        }
        startSlot = collectedActions.length;
      }
      setTotalSlots(nextTotalSlots);
      setActions(collectedActions);

      // 2. Paged slot names (non-fatal)
      const collectedNames: string[] = [];
      let warning: string | null = null;
      startSlot = 0;
      for (;;) {
        const res = await call(
          Request.create({ getSlotNames: { startSlot } }),
        ).catch((err) => {
          const locked = studioLockErrorText(err);
          if (locked !== null) {
            warning = locked;
            return null;
          }
          warning = err instanceof Error ? err.message : "Unknown error";
          return null;
        });
        if (!res) {
          if (!warning) warning = "No response while loading slot names";
          break;
        }
        if (res.error) {
          warning = res.error.message;
          break;
        }
        if (!res.getSlotNames) {
          warning = "Unexpected response while loading slot names";
          break;
        }
        collectedNames.push(...res.getSlotNames.names);
        if (
          res.getSlotNames.names.length === 0 ||
          collectedNames.length >= res.getSlotNames.totalSlots
        ) {
          break;
        }
        startSlot = collectedNames.length;
      }
      setSlotNames(collectedNames);
      setNamesWarning(warning);

      // 3. Paged defaults (non-fatal; older firmware may omit)
      const collectedDefaults: Action[] = [];
      startSlot = 0;
      for (;;) {
        const res = await call(
          Request.create({ getDefaults: { startSlot } }),
        ).catch(() => null);
        if (!res?.getDefaults) break;
        collectedDefaults.push(...res.getDefaults.actions);
        if (
          res.getDefaults.actions.length === 0 ||
          collectedDefaults.length >= res.getDefaults.totalSlots
        ) {
          break;
        }
        startSlot = collectedDefaults.length;
      }
      setDefaults(collectedDefaults);

      // 4. Groups & reserved layers (non-fatal; older firmware may omit)
      const groupsRes = await call(
        Request.create({ getGroups: {} }),
      ).catch(() => null);
      if (groupsRes?.getGroups) {
        setGroups(groupsRes.getGroups.groups);
        setReservedLayers(groupsRes.getGroups.reservedLayers);
        setGroupsSupported(groupsRes.getGroups.groups.length > 0);
      } else {
        setGroups([]);
        setReservedLayers(undefined);
        setGroupsSupported(false);
      }
    } catch (err) {
      setError(
        `Failed to load gesture actions: ${
          err instanceof Error ? err.message : "Unknown error"
        }`,
      );
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  }, [call, callRpc, ready]);

  const setAction = useCallback(
    async (action: Action, persist = true): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const res = await callRpc(
          Request.create({ setAction: { action, persist } }),
        );
        if (!res || res.error || !res.setAction?.success) {
          return false;
        }
        setActions((prev) => {
          const exists = prev.some((item) => item.slot === action.slot);
          if (exists) {
            return prev.map((item) =>
              item.slot === action.slot ? { ...action } : item,
            );
          }
          return [...prev, { ...action }].sort((a, b) => a.slot - b.slot);
        });
        return true;
      } catch (err) {
        setError(
          `Failed to save gesture action: ${
            err instanceof Error ? err.message : "Unknown error"
          }`,
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [callRpc],
  );

  const resetAction = useCallback(
    async (slot: number, persist = true): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const res = await callRpc(
          Request.create({ resetAction: { slot, persist } }),
        );
        if (!res || res.error || !res.resetAction?.success) {
          return false;
        }
        setActions((prev) =>
          prev.map((item) =>
            item.slot === slot
              ? { slot, behaviorId: UNSET_BEHAVIOR_ID, param1: 0, param2: 0 }
              : item,
          ),
        );
        return true;
      } catch (err) {
        setError(
          `Failed to reset gesture action: ${
            err instanceof Error ? err.message : "Unknown error"
          }`,
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [callRpc],
  );

  const setGroupLayers = useCallback(
    async (
      index: number,
      activeLayers: number,
      persist = true,
    ): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      try {
        const res = await callRpc(
          Request.create({
            setGroupLayers: { index, activeLayers, persist },
          }),
        );
        if (!res || res.error || !res.setGroupLayers?.success) {
          return false;
        }
        setGroups((prev) =>
          prev.map((group) =>
            group.index === index ? { ...group, activeLayers } : group,
          ),
        );
        return true;
      } catch (err) {
        setError(
          `Failed to update gesture group layers: ${
            err instanceof Error ? err.message : "Unknown error"
          }`,
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [callRpc],
  );

  const applyPreset = useCallback(
    async (entries: Action[], persist = true): Promise<boolean> => {
      setIsSaving(true);
      setError(null);
      const updated = new Map<number, Action>();
      try {
        for (const entry of entries) {
          if (totalSlots > 0 && entry.slot >= totalSlots) continue;
          const res = await callRpc(
            Request.create({ setAction: { action: entry, persist } }),
          );
          if (!res || res.error || !res.setAction?.success) {
            if (updated.size > 0) {
              setActions((prev) =>
                prev.map((item) => updated.get(item.slot) ?? item),
              );
            }
            return false;
          }
          updated.set(entry.slot, { ...entry });
        }
        if (updated.size > 0) {
          setActions((prev) =>
            prev.map((item) => updated.get(item.slot) ?? item),
          );
        }
        return true;
      } catch (err) {
        if (updated.size > 0) {
          setActions((prev) =>
            prev.map((item) => updated.get(item.slot) ?? item),
          );
        }
        setError(
          `Failed to apply gesture preset: ${
            err instanceof Error ? err.message : "Unknown error"
          }`,
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [callRpc, totalSlots],
  );

  const autoLoadedRef = useRef(false);
  useEffect(() => {
    if (ready) {
      if (!autoLoad) return;
      if (autoLoadedRef.current) return;
      autoLoadedRef.current = true;
      void reload();
    } else {
      autoLoadedRef.current = false;
      setActions([]);
      setDefaults([]);
      setSlotNames([]);
      setGroups([]);
      setReservedLayers(undefined);
      setTotalSlots(0);
      setGroupsSupported(false);
      setNamesWarning(null);
      setError(null);
    }
  }, [autoLoad, ready, reload]);

  return {
    isAvailable: subsystem !== null,
    actions,
    defaults,
    slotNames,
    groups,
    reservedLayers,
    totalSlots,
    isLoading,
    isSaving,
    error,
    namesWarning,
    groupsSupported,
    reload,
    setAction,
    resetAction,
    setGroupLayers,
    applyPreset,
    clearError: () => setError(null),
  };
}
