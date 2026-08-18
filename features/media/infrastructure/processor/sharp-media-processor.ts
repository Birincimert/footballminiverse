/**
 * High Performance Media Processor using Sharp
 * Validates decodability and produces normalized WebP multi-resolution variants
 */

import sharp from "sharp";
import type {
  IMediaProcessor,
  ProcessedMediaVariants,
} from "../../domain/contracts";
import type { MediaAssetKind } from "../../domain/value-objects";

export class SharpMediaProcessor implements IMediaProcessor {
  async validateDecodability(inputBuffer: Buffer): Promise<{ width: number; height: number; format: string }> {
    try {
      const metadata = await sharp(inputBuffer).metadata();
      if (!metadata.width || !metadata.height || !metadata.format) {
        throw new Error("Invalid image metadata: missing width, height, or format");
      }

      // Rejection of unreasonable or microscopic dimensions
      if (metadata.width < 32 || metadata.height < 32) {
        throw new Error(`Image is too small: ${metadata.width}x${metadata.height}px (minimum 32x32 required)`);
      }

      if (metadata.width > 16384 || metadata.height > 16384) {
        throw new Error(`Image dimensions exceed maximum safe limit: ${metadata.width}x${metadata.height}px`);
      }

      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Image decodability validation failed: ${msg}`);
    }
  }

  async processImage(inputBuffer: Buffer, assetKind: MediaAssetKind): Promise<ProcessedMediaVariants> {
    const meta = await this.validateDecodability(inputBuffer);

    // Strategy based on asset kind
    const isPortrait = assetKind === "PLAYER_PORTRAIT";
    const fitMode: "cover" | "inside" = isPortrait ? "cover" : "inside";
    const positionStrategy = isPortrait ? sharp.strategy.attention : sharp.strategy.entropy;

    // Build 128x128 thumbnail
    const thumbBuffer = await sharp(inputBuffer)
      .resize({
        width: 128,
        height: 128,
        fit: fitMode,
        position: positionStrategy,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 85, effort: 4 })
      .toBuffer();

    // Build 256x256 medium
    const mediumBuffer = await sharp(inputBuffer)
      .resize({
        width: 256,
        height: 256,
        fit: fitMode,
        position: positionStrategy,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 88, effort: 4 })
      .toBuffer();

    // Build 512x512 large
    const largeBuffer = await sharp(inputBuffer)
      .resize({
        width: 512,
        height: 512,
        fit: fitMode,
        position: positionStrategy,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 90, effort: 4 })
      .toBuffer();

    return {
      thumbBuffer,
      mediumBuffer,
      largeBuffer,
      sourceWidth: meta.width,
      sourceHeight: meta.height,
      sourceMimeType: `image/${meta.format}`,
    };
  }
}
