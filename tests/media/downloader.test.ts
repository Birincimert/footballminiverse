import { describe, expect, it } from "vitest";
import { SafeMediaDownloader } from "../../features/media";

describe("SafeMediaDownloader", () => {
  const downloader = new SafeMediaDownloader();

  it("detects PNG magic bytes correctly", () => {
    // 89 50 4E 47 0D 0A 1A 0A
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const mime = (downloader as any).detectMimeFromMagicBytes(pngBuffer);
    expect(mime).toBe("image/png");
  });

  it("detects JPEG magic bytes correctly", () => {
    // FF D8 FF
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const mime = (downloader as any).detectMimeFromMagicBytes(jpegBuffer);
    expect(mime).toBe("image/jpeg");
  });

  it("detects WebP magic bytes correctly", () => {
    // RIFF .... WEBP
    const webpBuffer = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from("WEBP", "ascii"),
    ]);
    const mime = (downloader as any).detectMimeFromMagicBytes(webpBuffer);
    expect(mime).toBe("image/webp");
  });

  it("detects SVG XML text correctly", () => {
    const svgBuffer = Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><circle cx=\"50\" cy=\"50\" r=\"40\"/></svg>", "utf8");
    const mime = (downloader as any).detectMimeFromMagicBytes(svgBuffer);
    expect(mime).toBe("image/svg+xml");
  });

  it("rejects HTML text masquerading as image", () => {
    const htmlBuffer = Buffer.from("<!DOCTYPE html><html><body>Error 404</body></html>", "utf8");
    const mime = (downloader as any).detectMimeFromMagicBytes(htmlBuffer);
    expect(mime).toBeNull();
  });
});
