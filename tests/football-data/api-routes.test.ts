import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as searchPlayersRoute } from "../../app/api/players/search/route";
import { GET as searchClubsRoute } from "../../app/api/clubs/search/route";

describe("API Route Handlers", () => {
  it("GET /api/players/search validates search queries and rejects invalid params", async () => {
    // Valid query
    const req = new NextRequest("http://localhost:3000/api/players/search?q=messi&limit=10");
    const res = await searchPlayersRoute(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.meta).toBeDefined();
    expect(body.meta.limit).toBe(10);

    // Invalid position enum
    const badReq = new NextRequest("http://localhost:3000/api/players/search?position=InvalidPosition");
    const badRes = await searchPlayersRoute(badReq);
    expect(badRes.status).toBe(400);
    const badBody = await badRes.json();
    expect(badBody.error).toBe("Validation failed");
  });

  it("GET /api/clubs/search validates input and enforces max limit", async () => {
    const req = new NextRequest("http://localhost:3000/api/clubs/search?q=madrid&limit=5");
    const res = await searchClubsRoute(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.meta.limit).toBe(5);

    // Over-limit clamp / validation
    const badReq = new NextRequest("http://localhost:3000/api/clubs/search?limit=1000");
    const badRes = await searchClubsRoute(badReq);
    expect(badRes.status).toBe(400);
  });
});
