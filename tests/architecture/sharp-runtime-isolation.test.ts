import { describe, expect, it } from "vitest";
import * as fs from "fs";
import * as path from "path";

/**
 * Traverses local imports recursively to detect any transitive dependency on "sharp".
 */
function getTransitiveImports(
  filePath: string,
  visited = new Set<string>()
): Set<string> {
  const normalizedPath = path.resolve(filePath);
  if (visited.has(normalizedPath)) return visited;
  visited.add(normalizedPath);

  if (!fs.existsSync(normalizedPath)) {
    return visited;
  }

  const content = fs.readFileSync(normalizedPath, "utf-8");
  const importRegex = /(?:import|export)\s+(?:.*?from\s+)?["']([^"']+)["']/g;
  let match: RegExpExecArray | null;

  while ((match = importRegex.exec(content)) !== null) {
    const importSpecifier = match[1];

    if (importSpecifier === "sharp") {
      visited.add("sharp");
      continue;
    }

    if (importSpecifier.startsWith(".")) {
      const dir = path.dirname(normalizedPath);
      const candidates = [
        path.resolve(dir, importSpecifier),
        path.resolve(dir, `${importSpecifier}.ts`),
        path.resolve(dir, `${importSpecifier}.tsx`),
        path.resolve(dir, `${importSpecifier}.js`),
        path.resolve(dir, `${importSpecifier}/index.ts`),
        path.resolve(dir, `${importSpecifier}/index.tsx`),
      ];

      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          getTransitiveImports(candidate, visited);
          break;
        }
      }
    }
  }

  return visited;
}

describe("Architecture: Sharp Runtime Isolation", () => {
  it("ensures features/media root barrel does not export SharpMediaProcessor or import sharp", () => {
    const mediaBarrelPath = path.resolve(process.cwd(), "features/media/index.ts");
    const transitive = getTransitiveImports(mediaBarrelPath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures features/football-data does not transitively import sharp", () => {
    const footballDataBarrelPath = path.resolve(process.cwd(), "features/football-data/index.ts");
    const transitive = getTransitiveImports(footballDataBarrelPath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures server/services/football-data does not transitively import sharp", () => {
    const serverServicePath = path.resolve(process.cwd(), "server/services/football-data.ts");
    const transitive = getTransitiveImports(serverServicePath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures server/services/games does not transitively import sharp", () => {
    const gamesServicePath = path.resolve(process.cwd(), "server/services/games.ts");
    const transitive = getTransitiveImports(gamesServicePath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures /api/players/search route does not transitively import sharp", () => {
    const routePath = path.resolve(process.cwd(), "app/api/players/search/route.ts");
    const transitive = getTransitiveImports(routePath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures /api/games/tic-tac-toe/generate route does not transitively import sharp", () => {
    const routePath = path.resolve(process.cwd(), "app/api/games/tic-tac-toe/generate/route.ts");
    const transitive = getTransitiveImports(routePath);
    expect(transitive.has("sharp")).toBe(false);
  });

  it("ensures /api/games/tic-tac-toe/daily route does not transitively import sharp", () => {
    const routePath = path.resolve(process.cwd(), "app/api/games/tic-tac-toe/daily/route.ts");
    const transitive = getTransitiveImports(routePath);
    expect(transitive.has("sharp")).toBe(false);
  });
});
