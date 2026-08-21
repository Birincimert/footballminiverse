import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { SharpMediaProcessor } from "../../features/media/infrastructure/processor/sharp-media-processor";

describe("SharpMediaProcessor", () => {
  const processor = new SharpMediaProcessor();

  it("validates and decodes valid input image buffer", async () => {
    // Generate valid 200x200 red square in memory
    const testBuffer = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 4,
        background: { r: 255, g: 0, b: 0, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const decodability = await processor.validateDecodability(testBuffer);
    expect(decodability.width).toBe(200);
    expect(decodability.height).toBe(200);
    expect(decodability.format).toBe("png");
  });

  it("processes and generates 128, 256, 512 WebP variants", async () => {
    const testBuffer = await sharp({
      create: {
        width: 400,
        height: 400,
        channels: 4,
        background: { r: 0, g: 128, b: 255, alpha: 1 },
      },
    })
      .jpeg()
      .toBuffer();

    const variants = await processor.processImage(testBuffer, "PLAYER_PORTRAIT");

    expect(variants.thumbBuffer.length).toBeGreaterThan(0);
    expect(variants.mediumBuffer.length).toBeGreaterThan(0);
    expect(variants.largeBuffer.length).toBeGreaterThan(0);

    const thumbMeta = await sharp(variants.thumbBuffer).metadata();
    expect(thumbMeta.width).toBe(128);
    expect(thumbMeta.height).toBe(128);
    expect(thumbMeta.format).toBe("webp");

    const mediumMeta = await sharp(variants.mediumBuffer).metadata();
    expect(mediumMeta.width).toBe(256);
    expect(mediumMeta.height).toBe(256);
    expect(mediumMeta.format).toBe("webp");

    const largeMeta = await sharp(variants.largeBuffer).metadata();
    expect(largeMeta.width).toBe(512);
    expect(largeMeta.height).toBe(512);
    expect(largeMeta.format).toBe("webp");
  });

  it("rejects microscopic images (< 32px)", async () => {
    const tinyBuffer = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    await expect(processor.validateDecodability(tinyBuffer)).rejects.toThrow("Image is too small");
  });
});
