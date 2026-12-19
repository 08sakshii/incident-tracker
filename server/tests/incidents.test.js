require("dotenv").config();
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const { Incident } = require("../src/models/Incident");

const valid = {
  title: "Payment API slow",
  service: "payments",
  severity: "P1",
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: "incident-tracker-test",
  });
});

beforeEach(async () => {
  await Incident.deleteMany({});
});

afterAll(async () => {
  await Incident.deleteMany({});
  await mongoose.disconnect();
});

describe("health", () => {
  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

describe("create incident", () => {
  test("creates with defaults and ignores client-supplied status", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .send({ ...valid, status: "resolved" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("open");
    expect(res.body._id).toBeDefined();
  });

  test("rejects missing title with 400", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .send({ service: "x", severity: "P1" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Title is required/);
  });

  test("rejects invalid severity with 400", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .send({ ...valid, severity: "P9" });
    expect(res.status).toBe(400);
  });
});

describe("list and get", () => {
  test("filters by status", async () => {
    await Incident.create(valid);
    await Incident.create({ ...valid, title: "Other", status: "resolved" });
    const res = await request(app).get("/api/incidents?status=resolved");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe("Other");
  });

  test("rejects operator-injection style filter with 400", async () => {
    const res = await request(app).get("/api/incidents?status[$ne]=open");
    expect(res.status).toBe(400);
  });

  test("invalid id returns 400, unknown id returns 404", async () => {
    const bad = await request(app).get("/api/incidents/123");
    expect(bad.status).toBe(400);
    const missing = await request(app).get(
      "/api/incidents/64b7f0f0f0f0f0f0f0f0f0f0",
    );
    expect(missing.status).toBe(404);
  });
});

describe("status transitions", () => {
  test("open -> resolved sets resolvedAt", async () => {
    const inc = await Incident.create(valid);
    const res = await request(app)
      .patch(`/api/incidents/${inc._id}/status`)
      .send({ status: "resolved" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("resolved");
    expect(res.body.resolvedAt).toBeDefined();
  });

  test("resolved -> investigating is rejected", async () => {
    const inc = await Incident.create({ ...valid, status: "resolved" });
    const res = await request(app)
      .patch(`/api/incidents/${inc._id}/status`)
      .send({ status: "investigating" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Cannot change status/);
  });
});

describe("notes, delete, stats", () => {
  test("adds a timeline note and rejects an empty one", async () => {
    const inc = await Incident.create(valid);
    const ok = await request(app)
      .post(`/api/incidents/${inc._id}/notes`)
      .send({ message: "Rolled back", author: "me" });
    expect(ok.status).toBe(201);
    expect(ok.body.timeline).toHaveLength(1);
    const bad = await request(app)
      .post(`/api/incidents/${inc._id}/notes`)
      .send({ message: "" });
    expect(bad.status).toBe(400);
  });

  test("deletes an incident then returns 404", async () => {
    const inc = await Incident.create(valid);
    const del = await request(app).delete(`/api/incidents/${inc._id}`);
    expect(del.status).toBe(204);
    const again = await request(app).delete(`/api/incidents/${inc._id}`);
    expect(again.status).toBe(404);
  });

  test("stats returns counts", async () => {
    await Incident.create(valid);
    const res = await request(app).get("/api/incidents/stats");
    expect(res.status).toBe(200);
    expect(res.body.byStatus[0]).toEqual({ _id: "open", count: 1 });
  });
});
