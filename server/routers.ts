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

  // AI video analysis
  analysis: router({
    analyzeVideo: protectedProcedure
      .input(
        z.object({
          videoPath: z.string().optional(),
          videoUrl: z.string().optional(),
          query: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { analyzeDanceVideo } = await import("./_core/nvidiaVision");
        
        const defaultQuery = "Analyze this dance video. Describe the movements, technique, rhythm, and body positioning. Provide constructive feedback on form, execution, and areas for improvement. Rate the overall performance.";
        const query = input.query || defaultQuery;
        
        if (!input.videoPath && !input.videoUrl) {
          throw new Error("Either videoPath or videoUrl must be provided");
        }
        
        // TODO: Download video from URL if provided
        const videoSource = input.videoPath || input.videoUrl!;
        
        const analysis = await analyzeDanceVideo(videoSource, query);
        return { analysis };
      }),
  }),

  // YouTube integration
  youtube: router({
    parseUrl: publicProcedure
      .input(z.object({ url: z.string() }))
      .mutation(async ({ input }) => {
        // Extract video ID from YouTube URL
        const regExp = /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
        const match = input.url.match(regExp);
        
        if (!match || !match[1]) {
          throw new Error("Invalid YouTube URL");
        }
        
        const videoId = match[1];
        const embedUrl = `https://www.youtube.com/embed/${videoId}`;
        const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
        
        return {
          videoId,
          embedUrl,
          thumbnailUrl,
          originalUrl: input.url,
        };
      }),
  }),

  // Video upload
  video: router({
    upload: protectedProcedure
      .input(
        z.object({
          fileName: z.string(),
          fileType: z.string(),
          fileSize: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { storagePut } = await import("./storage");
        const { nanoid } = await import("nanoid");
        
        // Generate unique file key
        const fileKey = `dances/${ctx.user.id}/${nanoid()}-${input.fileName}`;
        
        // Return presigned URL for upload
        return {
          fileKey,
          uploadUrl: `/api/video/upload-presigned?key=${encodeURIComponent(fileKey)}&type=${encodeURIComponent(input.fileType)}`,
        };
      }),
    confirmUpload: protectedProcedure
      .input(
        z.object({
          fileKey: z.string(),
          title: z.string(),
          description: z.string().optional(),
          duration: z.number(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { createDance } = await import("./danceDb");
        
        // Save to database
        const videoUrl = `https://storage.example.com/${input.fileKey}`; // TODO: Get actual S3 URL
        const result = await createDance({
          title: input.title,
          description: input.description,
          videoUrl,
          duration: input.duration,
          difficulty: "medium",
          createdBy: ctx.user.id,
        });
        
        return result;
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
