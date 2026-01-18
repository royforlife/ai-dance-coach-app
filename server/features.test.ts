import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: undefined,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("youtube router", () => {
  it("should parse valid YouTube URL", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.youtube.parseUrl({
      url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });

    expect(result.videoId).toBe("dQw4w9WgXcQ");
    expect(result.embedUrl).toContain("embed");
    expect(result.thumbnailUrl).toContain("img.youtube.com");
  });

  it("should reject invalid YouTube URL", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.youtube.parseUrl({ url: "https://invalid-url.com" })
    ).rejects.toThrow("Invalid YouTube URL");
  });
});

describe("video router", () => {
  it("should initiate video upload for authenticated user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.video.upload({
      fileName: "test-dance.mp4",
      fileType: "video/mp4",
      fileSize: 1024000,
    });

    expect(result.fileKey).toBeDefined();
    expect(result.uploadUrl).toBeDefined();
    expect(result.fileKey).toContain("dances/");
  });
});
