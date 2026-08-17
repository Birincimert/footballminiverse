import { describe, expect, it } from "vitest";
import { WikimediaCommonsSearchProvider } from "../../features/media";

describe("WikimediaCommonsSearchProvider", () => {
  it("formats search URL and parses mock Wikimedia Action API query response", async () => {
    const mockApiResponse = {
      query: {
        pages: {
          "12345": {
            pageid: 12345,
            ns: 6,
            title: "File:Pele_1970_World_Cup.jpg",
            imageinfo: [
              {
                url: "https://upload.wikimedia.org/wikipedia/commons/test-pele.jpg",
                descriptionurl: "https://commons.wikimedia.org/wiki/File:Pele_1970_World_Cup.jpg",
                size: 250000,
                width: 800,
                height: 1000,
                mime: "image/jpeg",
                extmetadata: {
                  LicenseShortName: { value: "Public domain" },
                  LicenseUrl: { value: "https://creativecommons.org/publicdomain/mark/1.0/" },
                  Artist: { value: "Unknown Brazilian Archive" },
                  Categories: { value: "Pelé|1970 FIFA World Cup|Association football players from Brazil" },
                  ImageDescription: { value: "Pelé celebrating Brazil victory in 1970 World Cup" },
                  ObjectName: { value: "Pelé 1970 World Cup" },
                },
              },
            ],
          },
        },
      },
    };

    const provider = new WikimediaCommonsSearchProvider({
      requestDelayMs: 0,
      maxRetries: 1,
    });

    // Mock fetch
    const originalFetch = global.fetch;
    global.fetch = async () => {
      return {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => mockApiResponse,
      } as any;
    };

    try {
      const candidates = await provider.searchCandidates("Pelé");
      expect(candidates.length).toBe(1);

      const item = candidates[0];
      expect(item.id).toBe("wikimedia-12345");
      expect(item.title).toBe("Pelé 1970 World Cup");
      expect(item.url).toBe("https://upload.wikimedia.org/wikipedia/commons/test-pele.jpg");
      expect(item.license).toBe("Public domain");
      expect(item.creator).toBe("Unknown Brazilian Archive");
      expect(item.provider).toBe("wikimedia");
      expect(item.tags).toContain("Pelé");
      expect(item.tags).toContain("Association football players from Brazil");
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("handles empty or error API responses gracefully", async () => {
    const provider = new WikimediaCommonsSearchProvider({
      requestDelayMs: 0,
      maxRetries: 1,
    });

    const originalFetch = global.fetch;
    global.fetch = async () => {
      return {
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
        headers: new Headers(),
      } as any;
    };

    try {
      const candidates = await provider.searchCandidates("NonExistentFootballer999");
      expect(candidates).toEqual([]);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
