import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import type { Env } from "../src/config/env";
import { resetRepository } from "../src/services/project.repository";
import { brandResult, businessBrief, execution } from "./fixtures";

const config: Env = {
  PORT: 5000,
  NODE_ENV: "test",
  LOG_LEVEL: "error",
  CORS_ORIGIN: "http://localhost:5173",
  AI_SERVICE_URL: "http://localhost:8000",
  AI_SERVICE_TIMEOUT_MS: 5000,
};

const app = createApp(config);

const aiBody = {
  runId: "ai-run-id",
  projectId: "ai-project-id",
  status: "completed",
  result: brandResult,
  execution,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockFetch(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(body, status)));
}

async function createProject(
  brief: Record<string, unknown> = businessBrief,
): Promise<request.Response> {
  return request(app).post("/api/v1/brand-projects").send(brief);
}

const TERMINAL = new Set(["completed", "completed_with_warnings", "failed"]);

async function waitForRun(
  projectId: string,
  runId: string,
): Promise<request.Response> {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const response = await request(app).get(
      `/api/v1/brand-projects/${projectId}/runs/${runId}`,
    );
    if (TERMINAL.has(response.body.status)) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("Generation run did not reach a terminal state in time.");
}

beforeEach(() => {
  resetRepository();
  mockFetch(aiBody);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GET /health", () => {
  it("reports the AI dependency as reachable", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.dependencies.aiService).toBe("reachable");
    expect(response.body.dependencies.database).toBe("disconnected");
    expect(response.body.status).toBe("ok");
  });
});

describe("POST /api/v1/brand-projects", () => {
  it("creates a project, queues a run, and returns 202", async () => {
    const response = await createProject();

    expect(response.status).toBe(202);
    expect(typeof response.body.projectId).toBe("string");
    expect(typeof response.body.runId).toBe("string");
    expect(response.body).toMatchObject({
      name: "Chai & Chapters",
      status: "generating",
      runStatus: "queued",
    });

    await waitForRun(response.body.projectId, response.body.runId);
  });

  it("derives a project name from the industry when no business name is given", async () => {
    const { businessName: _omitted, ...brief } = businessBrief;
    const response = await createProject(brief);

    expect(response.status).toBe(202);
    expect(response.body.name).toBe("Cafe Brand");

    await waitForRun(response.body.projectId, response.body.runId);
  });

  it("rejects a too-short description with field details", async () => {
    const response = await createProject({
      ...businessBrief,
      description: "Too short",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toContainEqual(
      expect.objectContaining({ field: "description" }),
    );
  });

  it("rejects an out-of-range business name", async () => {
    const response = await createProject({ ...businessBrief, businessName: "A" });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toContainEqual(
      expect.objectContaining({ field: "businessName" }),
    );
  });

  it("rejects more than five tone preferences", async () => {
    const response = await createProject({
      ...businessBrief,
      tonePreferences: ["one", "two", "three", "four", "five", "six"],
    });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toContainEqual(
      expect.objectContaining({ field: "tonePreferences" }),
    );
  });

  it("rejects unknown fields", async () => {
    const response = await createProject({
      ...businessBrief,
      unexpected: "nope",
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("generation run lifecycle", () => {
  it("persists the AI result and exposes it on the project", async () => {
    const created = await createProject();
    const projectId = created.body.projectId as string;
    const runId = created.body.runId as string;

    const run = await waitForRun(projectId, runId);
    expect(run.status).toBe(200);
    expect(run.body.status).toBe("completed");
    expect(run.body.steps.length).toBeGreaterThan(0);

    const project = await request(app).get(
      `/api/v1/brand-projects/${projectId}`,
    );
    expect(project.status).toBe(200);
    expect(project.body.status).toBe("ready");
    expect(project.body.latestRunId).toBe(runId);
    expect(project.body.result.strategy.taglines).toEqual(
      brandResult.strategy.taglines,
    );
    expect(project.body.result.validation.overallStatus).toBe("pass");
  });

  it("lists projects with a tagline preview", async () => {
    const created = await createProject();
    await waitForRun(created.body.projectId, created.body.runId);

    const response = await request(app).get("/api/v1/brand-projects");

    expect(response.status).toBe(200);
    expect(response.body.projects).toHaveLength(1);
    expect(response.body.projects[0]).toMatchObject({
      projectId: created.body.projectId,
      name: "Chai & Chapters",
      industry: "Cafe and Bookstore",
      status: "ready",
      validationStatus: "pass",
    });
    expect(response.body.projects[0].taglinePreview).toBe(
      brandResult.strategy.taglines[0],
    );
  });

  it("marks the run failed when the AI service is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    );
    const created = await createProject();

    const run = await waitForRun(created.body.projectId, created.body.runId);

    expect(run.body.status).toBe("failed");
    expect(run.body.error.code).toBe("AI_SERVICE_UNAVAILABLE");

    const project = await request(app).get(
      `/api/v1/brand-projects/${created.body.projectId}`,
    );
    expect(project.body.status).toBe("failed");
  });

  it("maps an AI timeout to AI_SERVICE_TIMEOUT", async () => {
    const timeout = new Error("timed out");
    timeout.name = "TimeoutError";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(timeout));
    const created = await createProject();

    const run = await waitForRun(created.body.projectId, created.body.runId);

    expect(run.body.status).toBe("failed");
    expect(run.body.error.code).toBe("AI_SERVICE_TIMEOUT");
  });

  it("maps malformed AI JSON to AI_OUTPUT_INVALID", async () => {
    mockFetch({ unexpected: true });
    const created = await createProject();

    const run = await waitForRun(created.body.projectId, created.body.runId);

    expect(run.body.status).toBe("failed");
    expect(run.body.error.code).toBe("AI_OUTPUT_INVALID");
  });

  it("maps a 502 from the AI service to AI_OUTPUT_INVALID", async () => {
    mockFetch({ error: { message: "bad output" } }, 502);
    const created = await createProject();

    const run = await waitForRun(created.body.projectId, created.body.runId);

    expect(run.body.status).toBe("failed");
    expect(run.body.error.code).toBe("AI_OUTPUT_INVALID");
  });

  it("maps a 422 from the AI service to VALIDATION_ERROR", async () => {
    mockFetch(
      {
        error: {
          message: "Brief rejected.",
          requestId: "req-1",
          details: [{ field: "brief.description", issue: "too short" }],
        },
      },
      422,
    );
    const created = await createProject();

    const run = await waitForRun(created.body.projectId, created.body.runId);

    expect(run.body.status).toBe("failed");
    expect(run.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("not found handling", () => {
  it("returns 404 for an unknown project", async () => {
    const response = await request(app).get(
      "/api/v1/brand-projects/64b7f0a0a0a0a0a0a0a0a0a0",
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 404 for an unknown run", async () => {
    const created = await createProject();
    await waitForRun(created.body.projectId, created.body.runId);

    const response = await request(app).get(
      `/api/v1/brand-projects/${created.body.projectId}/runs/64b7f0a0a0a0a0a0a0a0a0a0`,
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("returns the standard error envelope for unknown routes", async () => {
    const response = await request(app).get("/api/v1/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: "NOT_FOUND",
    });
    expect(typeof response.body.error.requestId).toBe("string");
  });
});
