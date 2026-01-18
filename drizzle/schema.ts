import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Dances table - stores reference dance videos and metadata
 */
export const dances = mysqlTable("dances", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  videoUrl: text("videoUrl").notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  duration: int("duration").notNull(), // in seconds
  genre: varchar("genre", { length: 100 }),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Dance = typeof dances.$inferSelect;
export type InsertDance = typeof dances.$inferInsert;

/**
 * Dance segments table - breaks dances into learnable sections
 */
export const danceSegments = mysqlTable("dance_segments", {
  id: int("id").autoincrement().primaryKey(),
  danceId: int("danceId").notNull(),
  segmentIndex: int("segmentIndex").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  startTime: int("startTime").notNull(), // in seconds
  endTime: int("endTime").notNull(), // in seconds
  difficulty: mysqlEnum("difficulty", ["easy", "medium", "hard"]).default("medium").notNull(),
  targetScore: int("targetScore").default(80).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DanceSegment = typeof danceSegments.$inferSelect;
export type InsertDanceSegment = typeof danceSegments.$inferInsert;

/**
 * Learning sessions table - tracks user learning progress
 */
export const learningSessions = mysqlTable("learning_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  danceId: int("danceId").notNull(),
  currentSegmentId: int("currentSegmentId"),
  completedSegments: text("completedSegments"), // JSON array of segment IDs
  totalAttempts: int("totalAttempts").default(0).notNull(),
  highestScore: int("highestScore").default(0).notNull(),
  averageScore: int("averageScore").default(0).notNull(),
  completionRate: int("completionRate").default(0).notNull(), // percentage
  status: mysqlEnum("status", ["in_progress", "completed", "abandoned"]).default("in_progress").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  completedAt: timestamp("completedAt"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LearningSession = typeof learningSessions.$inferSelect;
export type InsertLearningSession = typeof learningSessions.$inferInsert;

/**
 * Practice attempts table - records individual practice attempts
 */
export const practiceAttempts = mysqlTable("practice_attempts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  danceId: int("danceId"),
  segmentId: int("segmentId"),
  sessionId: int("sessionId"),
  score: int("score").notNull(),
  angleScore: int("angleScore"),
  legAngleScore: int("legAngleScore"),
  trajectoryScore: int("trajectoryScore"),
  rhythmScore: int("rhythmScore"),
  duration: int("duration").notNull(), // in milliseconds
  model: mysqlEnum("model", ["upper_body", "full_body", "leg_focus"]).default("full_body").notNull(),
  feedback: text("feedback"), // JSON array of feedback messages
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PracticeAttempt = typeof practiceAttempts.$inferSelect;
export type InsertPracticeAttempt = typeof practiceAttempts.$inferInsert;

/**
 * User dance history table - tracks which dances users have practiced
 */
export const userDanceHistory = mysqlTable("user_dance_history", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  danceId: int("danceId").notNull(),
  totalAttempts: int("totalAttempts").default(0).notNull(),
  bestScore: int("bestScore").default(0).notNull(),
  lastPracticedAt: timestamp("lastPracticedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserDanceHistory = typeof userDanceHistory.$inferSelect;
export type InsertUserDanceHistory = typeof userDanceHistory.$inferInsert;