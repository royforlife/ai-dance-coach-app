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

describe("dance router", () => {
  it("should list all dances", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const dances = await caller.dance.list();
    expect(Array.isArray(dances)).toBe(true);
  });
});

describe("progress router", () => {
  it("should get user learning sessions", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const sessions = await caller.progress.getSessions();
    expect(Array.isArray(sessions)).toBe(true);
  });
});

describe("practice router", () => {
  it("should get user practice history", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const history = await caller.practice.getHistory();
    expect(Array.isArray(history)).toBe(true);
  });

  it("should get user dance history", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const history = await caller.practice.getDanceHistory();
    expect(Array.isArray(history)).toBe(true);
  });
});
