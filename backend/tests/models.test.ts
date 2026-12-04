import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import {
  BrandProjectModel,
  BrandRevisionModel,
  BrandRunModel,
  ResearchSourceModel,
} from "../src/models";
import { brandResult, businessBrief, execution } from "./fixtures";

type ValidationErrors = Record<string, mongoose.Error.ValidatorError>;

async function collectErrors(
  validate: () => Promise<unknown>,
): Promise<ValidationErrors> {
  try {
    await validate();
    return {};
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return error.errors as ValidationErrors;
    }
    throw error;
  }
}

function indexKeys(model: typeof BrandProjectModel | typeof BrandRunModel) {
  return model.schema.indexes().map(([fields]) => JSON.stringify(fields));
}

describe("BrandProject model", () => {
  it("validates a complete project", async () => {
    const project = new BrandProjectModel({
      name: "Chai & Chapters",
      businessBrief,
    });

    await expect(project.validate()).resolves.toBeUndefined();
    expect(project.status).toBe("draft");
  });

  it("requires a brief industry", async () => {
    const project = new BrandProjectModel({
      name: "Broken project",
      businessBrief: { ...businessBrief, industry: undefined },
    });

    const errors = await collectErrors(() => project.validate());
    expect(errors["businessBrief.industry"]).toBeDefined();
  });

  it("rejects an invalid status", async () => {
    const project = new BrandProjectModel({
      name: "Bad status",
      businessBrief,
      status: "unknown",
    });

    const errors = await collectErrors(() => project.validate());
    expect(errors.status).toBeDefined();
  });

  it("registers the owner/dashboard index", () => {
    expect(indexKeys(BrandProjectModel)).toContain(
      JSON.stringify({ ownerId: 1, updatedAt: -1 }),
    );
  });
});

describe("BrandRun model", () => {
  function makeRun(overrides: Record<string, unknown> = {}) {
    return new BrandRunModel({
      projectId: "project-1",
      status: "completed",
      inputSnapshot: businessBrief,
      result: brandResult,
      execution,
      completedAt: new Date(),
      ...overrides,
    });
  }

  it("validates a completed run with a brand identity result", async () => {
    await expect(makeRun().validate()).resolves.toBeUndefined();
  });

  it("rejects an invalid run status", async () => {
    const errors = await collectErrors(() =>
      makeRun({ status: "done" }).validate(),
    );
    expect(errors.status).toBeDefined();
  });

  it("requires an input snapshot", async () => {
    const errors = await collectErrors(() =>
      makeRun({ inputSnapshot: undefined }).validate(),
    );
    expect(errors.inputSnapshot).toBeDefined();
  });

  it("registers project history and status indexes", () => {
    const keys = indexKeys(BrandRunModel);
    expect(keys).toContain(JSON.stringify({ projectId: 1, createdAt: -1 }));
    expect(keys).toContain(JSON.stringify({ status: 1, createdAt: -1 }));
  });
});

describe("BrandRevision model", () => {
  it("requires feedback and a new value", async () => {
    const revision = new BrandRevisionModel({
      runId: new mongoose.Types.ObjectId(),
      component: "palette",
    });

    const errors = await collectErrors(() => revision.validate());
    expect(errors.userFeedback).toBeDefined();
    expect(errors.newValue).toBeDefined();
  });

  it("validates a complete revision", async () => {
    const revision = new BrandRevisionModel({
      runId: new mongoose.Types.ObjectId(),
      component: "palette",
      userFeedback: "Make it calmer.",
      previousValue: { primary: "#D95D39" },
      newValue: { primary: "#C97B5A" },
    });

    await expect(revision.validate()).resolves.toBeUndefined();
  });
});

describe("ResearchSource model", () => {
  it("rejects a non-URL source", async () => {
    const source = new ResearchSourceModel({
      runId: new mongoose.Types.ObjectId(),
      url: "not-a-url",
      title: "Source",
    });

    const errors = await collectErrors(() => source.validate());
    expect(errors.url).toBeDefined();
  });

  it("defaults retrievedAt and claimIds", async () => {
    const source = new ResearchSourceModel({
      runId: new mongoose.Types.ObjectId(),
      url: "https://example.com/source",
      title: "Source",
    });

    await expect(source.validate()).resolves.toBeUndefined();
    expect(source.retrievedAt).toBeInstanceOf(Date);
    expect(source.claimIds).toEqual([]);
  });

  it("enforces a unique run/url index", () => {
    const entry = ResearchSourceModel.schema
      .indexes()
      .find(
        ([fields]) =>
          JSON.stringify(fields) === JSON.stringify({ runId: 1, url: 1 }),
      );

    expect(entry?.[1]?.unique).toBe(true);
  });
});
