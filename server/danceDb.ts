import { eq, desc, and } from "drizzle-orm";
import { getDb } from "./db";
import {
  dances,
  danceSegments,
  learningSessions,
  practiceAttempts,
  userDanceHistory,
  type InsertDance,
  type InsertDanceSegment,
  type InsertLearningSession,
  type InsertPracticeAttempt,
  type InsertUserDanceHistory,
} from "../drizzle/schema";

// ===== Dances =====

export async function getAllDances() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(dances).orderBy(desc(dances.createdAt));
}

export async function getDanceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(dances).where(eq(dances.id, id)).limit(1);
  return result[0];
}

export async function createDance(data: InsertDance) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(dances).values(data);
  return result;
}

// ===== Dance Segments =====

export async function getSegmentsByDanceId(danceId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(danceSegments).where(eq(danceSegments.danceId, danceId));
}

export async function createDanceSegment(data: InsertDanceSegment) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(danceSegments).values(data);
  return result;
}

// ===== Learning Sessions =====

export async function getUserLearningSessions(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(learningSessions)
    .where(eq(learningSessions.userId, userId))
    .orderBy(desc(learningSessions.updatedAt));
}

export async function getSessionByUserAndDance(userId: number, danceId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(learningSessions)
    .where(and(eq(learningSessions.userId, userId), eq(learningSessions.danceId, danceId)))
    .limit(1);
  return result[0];
}

export async function createLearningSession(data: InsertLearningSession) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(learningSessions).values(data);
  return result;
}

export async function updateLearningSession(
  id: number,
  data: Partial<InsertLearningSession>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.update(learningSessions).set(data).where(eq(learningSessions.id, id));
  return result;
}

// ===== Practice Attempts =====

export async function getUserPracticeAttempts(userId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(practiceAttempts)
    .where(eq(practiceAttempts.userId, userId))
    .orderBy(desc(practiceAttempts.createdAt))
    .limit(limit);
}

export async function createPracticeAttempt(data: InsertPracticeAttempt) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(practiceAttempts).values(data);
  return result;
}

// ===== User Dance History =====

export async function getUserDanceHistory(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(userDanceHistory)
    .where(eq(userDanceHistory.userId, userId))
    .orderBy(desc(userDanceHistory.lastPracticedAt));
}

export async function upsertUserDanceHistory(data: InsertUserDanceHistory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db
    .select()
    .from(userDanceHistory)
    .where(
      and(eq(userDanceHistory.userId, data.userId), eq(userDanceHistory.danceId, data.danceId))
    )
    .limit(1);

  if (existing.length > 0) {
    // Update existing record
    await db
      .update(userDanceHistory)
      .set({
        totalAttempts: data.totalAttempts ?? existing[0].totalAttempts,
        bestScore: data.bestScore ?? existing[0].bestScore,
        lastPracticedAt: new Date(),
      })
      .where(eq(userDanceHistory.id, existing[0].id));
    return existing[0].id;
  } else {
    // Insert new record
    const result = await db.insert(userDanceHistory).values(data);
    return result;
  }
}
