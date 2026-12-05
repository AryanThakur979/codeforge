import { SyncedProgressDocument, SyncedSettings, toSyncedProgressPayload } from "./payload";
import { mergeProgressDocuments } from "./merge";
import { TestHistoryRecord } from "@/types/testLab";

export interface LocalFullProgress {
  version: number;
  exportedAt?: string;
  updatedAt?: string;
  solvedProblems: Record<string, any>;
  attemptsBySlug: Record<string, number>;
  activityDays: Record<string, number>;
  submissions: Array<any>;
  userCodeDrafts: Record<string, Record<string, string>>;
  testHistory: TestHistoryRecord[];
  hintUsage: Record<string, number>;
  settings: Partial<SyncedSettings>;
}

export const GUEST_STORAGE_KEY = "codeforge_user_data_v1";

export function getProgressStorageKey(userId?: string | null): string {
  if (userId && typeof userId === "string" && userId.trim()) {
    return `codeforge_user_data_user_${userId.trim()}_v1`;
  }
  return GUEST_STORAGE_KEY;
}

export function createEmptyLocalProgress(): LocalFullProgress {
  return {
    version: 1,
    updatedAt: new Date(0).toISOString(),
    solvedProblems: {},
    attemptsBySlug: {},
    activityDays: {},
    submissions: [],
    userCodeDrafts: {},
    testHistory: [],
    hintUsage: {},
    settings: {
      updatedAt: new Date(0).toISOString(),
    },
  };
}

export interface ProgressStore {
  load(userId?: string | null): LocalFullProgress;
  save(doc: LocalFullProgress, userId?: string | null): void;
  clear(userId?: string | null): void;
}

export class LocalProgressStore implements ProgressStore {
  load(userId?: string | null): LocalFullProgress {
    if (typeof window === "undefined") return createEmptyLocalProgress();
    const key = getProgressStorageKey(userId);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return createEmptyLocalProgress();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return createEmptyLocalProgress();
      return {
        version: 1,
        exportedAt: parsed.exportedAt,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        solvedProblems: parsed.solvedProblems || {},
        attemptsBySlug: parsed.attemptsBySlug || {},
        activityDays: parsed.activityDays || {},
        submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
        userCodeDrafts: parsed.userCodeDrafts || {},
        testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory : [],
        hintUsage: parsed.hintUsage || {},
        settings: parsed.settings || { updatedAt: new Date(0).toISOString() },
      };
    } catch {
      return createEmptyLocalProgress();
    }
  }

  save(doc: LocalFullProgress, userId?: string | null): void {
    if (typeof window === "undefined") return;
    const key = getProgressStorageKey(userId);
    try {
      localStorage.setItem(key, JSON.stringify(doc));
    } catch {}
  }

  clear(userId?: string | null): void {
    if (typeof window === "undefined") return;
    const key = getProgressStorageKey(userId);
    try {
      localStorage.removeItem(key);
    } catch {}
  }
}

export interface RemotePullResult {
  ok: boolean;
  offline?: boolean;
  unauthorized?: boolean;
  version: number;
  data: SyncedProgressDocument;
  updatedAt?: string | null;
}

export interface RemotePushResult {
  ok: boolean;
  offline?: boolean;
  unauthorized?: boolean;
  version: number;
  mergedData?: SyncedProgressDocument;
  updatedAt?: string;
}

/**
 * Wraps LocalProgressStore so UI reads/writes locally first (0ms offline-friendly),
 * while background sync pulls, merges, and pushes progress metadata to /api/progress.
 */
export class RemoteProgressStore implements ProgressStore {
  constructor(private readonly localStore: LocalProgressStore = new LocalProgressStore()) {}

  load(userId?: string | null): LocalFullProgress {
    return this.localStore.load(userId);
  }

  save(doc: LocalFullProgress, userId?: string | null): void {
    this.localStore.save(doc, userId);
  }

  clear(userId?: string | null): void {
    this.localStore.clear(userId);
  }

  async pullFromServer(): Promise<RemotePullResult> {
    try {
      const res = await fetch("/api/progress", {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (res.status === 401) {
        return {
          ok: false,
          unauthorized: true,
          version: 0,
          data: toSyncedProgressPayload({}),
        };
      }
      if (!res.ok) {
        return {
          ok: false,
          offline: true,
          version: 0,
          data: toSyncedProgressPayload({}),
        };
      }
      const json = await res.json();
      return {
        ok: true,
        version: Number(json.version) || 0,
        data: json.data,
        updatedAt: json.updatedAt || null,
      };
    } catch {
      return {
        ok: false,
        offline: true,
        version: 0,
        data: toSyncedProgressPayload({}),
      };
    }
  }

  async pushToServer(
    localDoc: LocalFullProgress,
    baseVersion: number,
    options?: { keepalive?: boolean }
  ): Promise<RemotePushResult> {
    const payloadData = toSyncedProgressPayload(localDoc);

    const attemptPut = async (ver: number, dataToSend: SyncedProgressDocument) => {
      return fetch("/api/progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseVersion: ver, data: dataToSend }),
        keepalive: Boolean(options?.keepalive),
      });
    };

    try {
      const res = await attemptPut(baseVersion, payloadData);

      if (res.status === 401) {
        return { ok: false, unauthorized: true, version: baseVersion };
      }

      // Optimistic concurrency conflict: fetch current server state, merge deterministically, retry once
      if (res.status === 409) {
        const conflictJson = await res.json().catch(() => null);
        const currentVersion = Number(conflictJson?.currentVersion) || baseVersion;
        const currentData = conflictJson?.currentData as SyncedProgressDocument | undefined;
        const merged = mergeProgressDocuments(payloadData, currentData);

        const retryRes = await attemptPut(currentVersion, merged);
        if (retryRes.ok) {
          const retryJson = await retryRes.json().catch(() => ({}));
          return {
            ok: true,
            version: Number(retryJson.version) || currentVersion + 1,
            mergedData: merged,
            updatedAt: retryJson.updatedAt,
          };
        }

        return {
          ok: false,
          offline: true,
          version: currentVersion,
          mergedData: merged,
        };
      }

      if (!res.ok) {
        return { ok: false, offline: true, version: baseVersion };
      }

      const okJson = await res.json().catch(() => ({}));
      return {
        ok: true,
        version: Number(okJson.version) || baseVersion + 1,
        mergedData: payloadData,
        updatedAt: okJson.updatedAt,
      };
    } catch {
      return { ok: false, offline: true, version: baseVersion };
    }
  }
}

export const localProgressStore = new LocalProgressStore();
export const remoteProgressStore = new RemoteProgressStore(localProgressStore);
