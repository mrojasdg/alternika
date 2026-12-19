"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export const POSADA_REMOTE_CHANNEL = "posada-pineda-2026-remote";
export const TV_MODE_STORAGE_KEY = "posada_tv_mode_active_v1";
export const TV_PASS_STORAGE_KEY = "posada_tv_remote_pass_v1";

export type PosadaRouteKey = "ruleta" | "trineo" | "premios";

export interface PosadaTVState {
  route: PosadaRouteKey;
  soundEnabled: boolean;
  updatedAt: number;
  ruleta?: {
    isSpinning: boolean;
    activeCount: number;
    totalCount: number;
    modalOpen: boolean;
    lastSummary?: string;
  };
  trineo?: {
    phase: "locked" | "ready" | "playing" | "finished";
    secondsLeft: number;
    score: number;
    passedCount: number;
    totalCards: number;
    currentTitle?: string;
  };
  premios?: {
    unlocked: boolean;
    totalVotes: number;
    ceremonyOpen: boolean;
    ceremonyIndex: number;
    categoryCount: number;
    currentCategoryTitle?: string;
    currentCategoryNumber?: string;
    currentRevealed?: boolean;
    currentTop1?: string;
  };
}

export type PosadaRemoteCommand =
  | { type: "tv:ping"; password?: string }
  | { type: "tv:navigate"; target: PosadaRouteKey; password?: string }
  | { type: "tv:toggle-sound" }
  | { type: "tv:confetti" }
  // Ruleta
  | { type: "ruleta:spin-single" }
  | { type: "ruleta:draw-teams" }
  | { type: "ruleta:draw-group10" }
  | { type: "ruleta:close-modal" }
  | { type: "ruleta:activate-all" }
  | { type: "ruleta:exclude-last" }
  // Trineo
  | { type: "trineo:unlock"; password: string }
  | { type: "trineo:start"; password?: string }
  | { type: "trineo:advance" }
  | { type: "trineo:pass" }
  | { type: "trineo:stop" }
  // Premios
  | { type: "premios:unlock"; password: string }
  | { type: "premios:refresh"; password?: string }
  | { type: "premios:ceremony-open"; index?: number; password?: string }
  | { type: "premios:ceremony-close" }
  | { type: "premios:ceremony-next" }
  | { type: "premios:ceremony-prev" }
  | { type: "premios:ceremony-goto"; index: number }
  | { type: "premios:ceremony-reveal" };

export const ROUTE_TO_PATH: Record<PosadaRouteKey, string> = {
  ruleta: "/posada",
  trineo: "/posada/trineo",
  premios: "/posada/premios",
};

export function readTVModeEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(TV_MODE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeTVModeEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.sessionStorage.setItem(TV_MODE_STORAGE_KEY, "1");
    } else {
      window.sessionStorage.removeItem(TV_MODE_STORAGE_KEY);
      window.sessionStorage.removeItem(TV_PASS_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function readTVRemotePassword(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(TV_PASS_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeTVRemotePassword(password: string) {
  if (typeof window === "undefined") return;
  try {
    if (password) {
      window.sessionStorage.setItem(TV_PASS_STORAGE_KEY, password);
    }
  } catch {
    // Ignore storage errors
  }
}

export type RealtimeStatus = "off" | "connecting" | "connected";

/**
 * Hook used by TV/projector pages (/posada, /posada/trineo, /posada/premios)
 * Listens for remote commands and broadcasts live state back to the phone.
 */
export function usePosadaTVRemote(
  currentRoute: PosadaRouteKey,
  onCommand: (cmd: PosadaRemoteCommand) => void,
  getLatestState: () => PosadaTVState
) {
  const router = useRouter();
  const [tvMode, setTvMode] = useState<boolean>(false);
  const [status, setStatus] = useState<RealtimeStatus>("off");

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const onCommandRef = useRef(onCommand);
  const getLatestStateRef = useRef(getLatestState);

  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    getLatestStateRef.current = getLatestState;
  }, [getLatestState]);

  // Restore persisted TV mode on mount (survives navigation between /posada, /trineo, /premios)
  useEffect(() => {
    if (readTVModeEnabled()) {
      setTvMode(true);
    }
  }, []);

  const broadcastState = useCallback((state?: PosadaTVState) => {
    const ch = channelRef.current;
    if (!ch) return;
    const payload = state ?? getLatestStateRef.current();
    ch.send({
      type: "broadcast",
      event: "tv:state",
      payload,
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!tvMode) {
      setStatus("off");
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current).catch(() => {});
        channelRef.current = null;
      }
      return;
    }

    setStatus("connecting");
    const channel = supabase.channel(POSADA_REMOTE_CHANNEL, {
      config: { broadcast: { self: false } },
    });

    channel.on("broadcast", { event: "remote:cmd" }, ({ payload }) => {
      const cmd = payload as PosadaRemoteCommand | undefined;
      if (!cmd || typeof cmd.type !== "string") return;

      // Store verified remote password in sessionStorage if provided so subpages auto-unlock
      if ("password" in cmd && typeof cmd.password === "string" && cmd.password) {
        writeTVRemotePassword(cmd.password);
      }

      if (cmd.type === "tv:ping") {
        channel
          .send({
            type: "broadcast",
            event: "tv:state",
            payload: getLatestStateRef.current(),
          })
          .catch(() => {});
        return;
      }

      if (cmd.type === "tv:navigate") {
        if (cmd.target !== currentRoute) {
          router.push(ROUTE_TO_PATH[cmd.target]);
        } else {
          // Already on this route — send current state back
          channel
            .send({
              type: "broadcast",
              event: "tv:state",
              payload: getLatestStateRef.current(),
            })
            .catch(() => {});
        }
        return;
      }

      onCommandRef.current(cmd);
    });

    channel.subscribe((subStatus) => {
      if (subStatus === "SUBSCRIBED") {
        setStatus("connected");
        // Announce presence immediately so any open remote syncs right away
        channel
          .send({
            type: "broadcast",
            event: "tv:state",
            payload: getLatestStateRef.current(),
          })
          .catch(() => {});
      } else if (subStatus === "CLOSED" || subStatus === "CHANNEL_ERROR") {
        setStatus("connecting");
      }
    });

    channelRef.current = channel;

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel).catch(() => {});
    };
  }, [tvMode, currentRoute, router]);

  const enableTVMode = useCallback(() => {
    writeTVModeEnabled(true);
    setTvMode(true);
  }, []);

  const disableTVMode = useCallback(() => {
    writeTVModeEnabled(false);
    setTvMode(false);
  }, []);

  return {
    tvMode,
    status,
    enableTVMode,
    disableTVMode,
    broadcastState,
  };
}
