"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  setActiveUidCookieAction,
  getActiveUidCookieAction,
  touchPlayerKeepAliveAction,
} from "@/actions/players";
import type { PlayerHeartbeatResponse } from "@/types/api";

export interface SavedAccount {
  uid: string;
  nickname: string;
  server_id: string;
  added_at: number;
  active_plan?: "FREE" | "PRO";
  slot_active?: boolean;
}

interface UidSessionContextType {
  activeAccount: SavedAccount | null;
  savedAccounts: SavedAccount[];
  isLoaded: boolean;
  keepAliveStatus: PlayerHeartbeatResponse | null;
  selectAccount: (account: SavedAccount) => Promise<void>;
  saveAccount: (account: SavedAccount) => Promise<void>;
  removeSavedAccount: (uid: string) => Promise<void>;
  markSlotReleased?: (uid: string) => Promise<void>;
  logout: () => Promise<void>;
}

const STORAGE_KEY = "tophub_saved_accounts";
const KEEPALIVE_PING_PREFIX = "tophub_keepalive_last_ping:";
const KEEPALIVE_SNAPSHOT_PREFIX = "tophub_keepalive_snapshot:";
const KEEPALIVE_DEBOUNCE_MS = 3_600_000;

const UidSessionContext = createContext<UidSessionContextType>({
  activeAccount: null,
  savedAccounts: [],
  isLoaded: false,
  keepAliveStatus: null,
  selectAccount: async () => {},
  saveAccount: async () => {},
  removeSavedAccount: async () => {},
  markSlotReleased: async () => {},
  logout: async () => {},
});

function safeReadStorage(): SavedAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWriteStorage(accounts: SavedAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Graceful fallback if storage quota exceeded or disabled
  }
}

export function UidSessionProvider({ children }: { children: React.ReactNode }) {
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [activeAccount, setActiveAccount] = useState<SavedAccount | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [keepAliveStatus, setKeepAliveStatus] = useState<PlayerHeartbeatResponse | null>(null);

  // Initialize from LocalStorage & Cookie on mount
  useEffect(() => {
    const loadSession = async () => {
      const stored = safeReadStorage();
      setSavedAccounts(stored);

      try {
        const activeUidCookie = await getActiveUidCookieAction();
        if (activeUidCookie && stored.length > 0) {
          const match = stored.find((a) => a.uid === activeUidCookie);
          if (match) {
            setActiveAccount(match);
          }
        }
      } catch {
        // Non-blocking cookie read failure
      } finally {
        setIsLoaded(true);
      }
    };

    loadSession();
  }, []);

  // Silent Keep-Alive Heartbeat debounced 1h/UID on localStorage across all routes
  useEffect(() => {
    if (!isLoaded || !activeAccount?.uid) {
      return;
    }
    if (typeof window === "undefined" || typeof touchPlayerKeepAliveAction !== "function") {
      return;
    }

    const uid = activeAccount.uid;
    const pingKey = `${KEEPALIVE_PING_PREFIX}${uid}`;
    const snapKey = `${KEEPALIVE_SNAPSHOT_PREFIX}${uid}`;
    let cancelled = false;

    const nowMs = Date.now();
    let lastPingMs = 0;
    try {
      const rawPing = localStorage.getItem(pingKey);
      lastPingMs = rawPing ? Number.parseInt(rawPing, 10) : 0;
    } catch {
      lastPingMs = 0;
    }

    if (Number.isFinite(lastPingMs) && lastPingMs > 0 && nowMs - lastPingMs < KEEPALIVE_DEBOUNCE_MS) {
      try {
        const cachedSnap = sessionStorage.getItem(snapKey);
        if (cachedSnap) {
          const parsed = JSON.parse(cachedSnap) as PlayerHeartbeatResponse;
          if (parsed && parsed.uid === uid && !cancelled) {
            setKeepAliveStatus(parsed);
          }
        }
      } catch {
        // Ignore invalid sessionStorage cache
      }
      return;
    }

    try {
      localStorage.setItem(pingKey, String(nowMs));
    } catch {
      // Ignore quota errors
    }

    void touchPlayerKeepAliveAction(uid)
      .then((res) => {
        if (cancelled) return;
        if (res?.success && res.data) {
          setKeepAliveStatus(res.data);
          try {
            sessionStorage.setItem(snapKey, JSON.stringify(res.data));
          } catch {
            // Ignore quota errors
          }
        } else {
          try {
            localStorage.removeItem(pingKey);
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        if (cancelled) return;
        try {
          localStorage.removeItem(pingKey);
        } catch {
          // Ignore
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, activeAccount?.uid]);

  const selectAccount = useCallback(async (account: SavedAccount) => {
    setActiveAccount(account);
    await setActiveUidCookieAction(account.uid);
  }, []);

  const saveAccount = useCallback(
    async (account: SavedAccount) => {
      const current = safeReadStorage();
      const existingIdx = current.findIndex((a) => a.uid === account.uid);
      let updated: SavedAccount[];
      if (existingIdx >= 0) {
        updated = [...current];
        updated[existingIdx] = { ...updated[existingIdx], ...account };
      } else {
        updated = [account, ...current];
      }
      safeWriteStorage(updated);
      setSavedAccounts(updated);
      await selectAccount(account);
    },
    [selectAccount]
  );

  const removeSavedAccount = useCallback(
    async (uid: string) => {
      const current = safeReadStorage();
      const updated = current.filter((a) => a.uid !== uid);
      safeWriteStorage(updated);
      setSavedAccounts(updated);

      if (activeAccount?.uid === uid) {
        setActiveAccount(null);
        setKeepAliveStatus(null);
        await setActiveUidCookieAction(null);
      }
    },
    [activeAccount]
  );

  const markSlotReleased = useCallback(async (uid: string) => {
    const current = safeReadStorage();
    const updated = current.map((a) => (a.uid === uid ? { ...a, slot_active: false } : a));
    safeWriteStorage(updated);
    setSavedAccounts(updated);
    setActiveAccount((prev) => (prev && prev.uid === uid ? { ...prev, slot_active: false } : prev));
  }, []);

  const logout = useCallback(async () => {
    setActiveAccount(null);
    setKeepAliveStatus(null);
    await setActiveUidCookieAction(null);
  }, []);

  return (
    <UidSessionContext.Provider
      value={{
        activeAccount,
        savedAccounts,
        isLoaded,
        keepAliveStatus,
        selectAccount,
        saveAccount,
        removeSavedAccount,
        markSlotReleased,
        logout,
      }}
    >
      {children}
    </UidSessionContext.Provider>
  );
}

export function useUidSession() {
  return useContext(UidSessionContext);
}
