import { z } from "zod";
export {
  createEmptySyncedProgress,
  toSyncedProgressPayload,
  type SyncedSolvedProblem,
  type SyncedSubmission,
  type SyncedSettings,
  type SyncedProgressDocument,
} from "./payload";

export const SyncedSolvedProblemSchema = z.object({
  slug: z.string().min(1).max(120),
  solvedAt: z.string().max(64),
  firstSolvedAt: z.string().max(64).optional(),
  language: z.string().max(40),
  runtime: z.number().min(0).max(600000),
  attempts: z.number().int().min(0).max(100000).optional(),
}).strict();

export const SyncedSubmissionSchema = z.object({
  id: z.string().min(1).max(100),
  problemSlug: z.string().min(1).max(120),
  problemTitle: z.string().min(1).max(200),
  language: z.string().max(40),
  status: z.enum(["passed", "failed", "error", "tle"]),
  runtime: z.number().min(0).max(600000),
  timestamp: z.string().max(64),
}).strict();

export const SyncedTestHistorySchema = z.object({
  id: z.string().min(1).max(120),
  mode: z.enum(["mock", "quiz"]),
  title: z.string().min(1).max(200),
  topics: z.array(z.string().max(80)).max(25),
  difficulty: z.string().max(40),
  score: z.number().min(-100).max(1000),
  maxScore: z.number().min(0).max(1000),
  accuracy: z.number().min(0).max(100),
  correctCount: z.number().int().min(0).max(1000),
  totalCount: z.number().int().min(0).max(1000),
  durationSeconds: z.number().min(0).max(86400),
  negativeMarking: z.boolean().optional(),
  source: z.enum(["ai", "bank", "hybrid", "problem-bank"]).optional(),
  date: z.string().max(64),
}).strict();

export const SyncedSettingsSchema = z.object({
  theme: z.enum(["dark", "light"]).optional(),
  preferredLanguage: z.string().max(40).optional(),
  effectsLevel: z.enum(["full", "light", "off"]).optional(),
  updatedAt: z.string().max(64),
}).strict();

export const SyncedProgressDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().max(64),
  solvedProblems: z.record(z.string().max(120), SyncedSolvedProblemSchema),
  attemptsBySlug: z.record(z.string().max(120), z.number().int().min(0).max(100000)),
  activityDays: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.number().int().min(0).max(10000)),
  submissions: z.array(SyncedSubmissionSchema).max(200),
  testHistory: z.array(SyncedTestHistorySchema).max(100),
  hintUsage: z.record(z.string().max(120), z.number().int().min(0).max(1000)),
  settings: SyncedSettingsSchema,
}).strict();

export const PutProgressPayloadSchema = z.object({
  baseVersion: z.number().int().min(0).max(1_000_000_000),
  data: SyncedProgressDocumentSchema,
}).strict();
