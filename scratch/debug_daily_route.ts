import "dotenv/config";
import { GET as getDailyRoute } from "../app/api/games/tic-tac-toe/daily/route";
import { NextRequest } from "next/server";

async function test() {
  const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/daily?date=2026-08-17&difficulty=medium");
  const t0 = Date.now();
  console.log("Calling getDailyRoute...");
  const res = await getDailyRoute(req);
  console.log(`Finished in ${Date.now() - t0}ms, status: ${res.status}`);
  const json = await res.json();
  console.log("Response:", JSON.stringify(json, null, 2));
}

test();
