import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Dance management
  dance: router({
    list: publicProcedure.query(async () => {
      const { getAllDances } = await import("./danceDb");
      return getAllDances();
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getDanceById } = await import("./danceDb");
      return getDanceById(input.id);
    }),
    getSegments: publicProcedure.input(z.object({ danceId: z.number() })).query(async ({ input }) => {
      const { getSegmentsByDanceId } = await import("./danceDb");
      return getSegmentsByDanceId(input.danceId);
    }),
  }),

  // Learning progress
  progress: router({
    getSessions: protectedProcedure.query(async ({ ctx }) => {
      const { getUserLearningSessions } = await import("./danceDb");
      return getUserLearningSessions(ctx.user.id);
    }),
    getSessionByDance: protectedProcedure
      .input(z.object({ danceId: z.number() }))
      .query(async ({ ctx, input }) => {
        const { getSessionByUserAndDance } = await import("./danceDb");
        return getSessionByUserAndDance(ctx.user.id, input.danceId);
      }),
    createSession: protectedProcedure
      .input(
        z.object({
          danceId: z.number(),
          currentSegmentId: z.number().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { createLearningSession } = await import("./danceDb");
        return createLearningSession({
          userId: ctx.user.id,
          danceId: input.danceId,
          currentSegmentId: input.currentSegmentId,
        });
      }),
    updateSession: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          completedSegments: z.string().optional(),
          highestScore: z.number().optional(),
          averageScore: z.number().optional(),
          completionRate: z.number().optional(),
          status: z.enum(["in_progress", "completed", "abandoned"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { updateLearningSession } = await import("./danceDb");
        const { id, ...data } = input;
        return updateLearningSession(id, data);
      }),
  }),

  // Practice attempts
  practice: router({
    getHistory: protectedProcedure.query(async ({ ctx }) => {
      const { getUserPracticeAttempts } = await import("./danceDb");
      return getUserPracticeAttempts(ctx.user.id);
    }),
    recordAttempt: protectedProcedure
      .input(
        z.object({
          danceId: z.number().optional(),
          segmentId: z.number().optional(),
          sessionId: z.number().optional(),
          score: z.number(),
          angleScore: z.number().optional(),
          legAngleScore: z.number().optional(),
          trajectoryScore: z.number().optional(),
          rhythmScore: z.number().optional(),
          duration: z.number(),
          model: z.enum(["upper_body", "full_body", "leg_focus"]),
          feedback: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { createPracticeAttempt, upsertUserDanceHistory } = await import("./danceDb");
        
        // Record the attempt
        const result = await createPracticeAttempt({
          userId: ctx.user.id,
          ...input,
        });

        // Update user dance history if danceId is provided
        if (input.danceId) {
          await upsertUserDanceHistory({
            userId: ctx.user.id,
            danceId: input.danceId,
            totalAttempts: 1, // Will be incremented in upsert logic
            bestScore: input.score,
          });
        }

        return result;
      }),
    getDanceHistory: protectedProcedure.query(async ({ ctx }) => {
      const { getUserDanceHistory } = await import("./danceDb");
      return getUserDanceHistory(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
