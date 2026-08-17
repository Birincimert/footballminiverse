/**
 * Strict CC0 / Public Domain License Verifier
 * Following zero-risk commercial licensing policy
 */

import type {
  IMediaLicenseVerifier,
  LicenseVerificationResult,
} from "../../domain/contracts";
import type { MediaCandidateItem, PermittedLicenseType, VerifiedMediaLicense } from "../../domain/value-objects";

const CANONICAL_CC0_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const CANONICAL_PDM_URL = "https://creativecommons.org/publicdomain/mark/1.0/";

// Recognized exact Public Domain / CC0 normalized strings
const EXACT_CC0_TOKENS = new Set([
  "cc0",
  "cc0 1.0",
  "cc0 1.0 universal",
  "cc-zero",
  "creative commons zero",
  "cc0-1.0",
  "custom cc0",
]);

const EXACT_PDM_TOKENS = new Set([
  "pdm",
  "pdm 1.0",
  "public domain mark",
  "public domain mark 1.0",
  "public domain",
  "publicdomain",
  "pd",
  "pd-old",
  "pd-old-70",
  "pd-old-70-expired",
  "pd-old-100",
  "pd-old-auto",
  "pd-us",
  "pd-us-expired",
  "pd-us-no notice",
  "pd-us-not renewed",
  "pd-self",
  "pd-user",
  "pd-user-w",
  "pd-author",
  "pd-ineligible",
  "pd-text",
  "pd-textlogo",
  "pd-shape",
  "pd-logo",
  "pd-art",
  "pd-scan",
  "pd-exempt",
  "pd-because",
  "pd-italy",
  "pd-poland",
  "pd-uk",
  "pd-uruguay",
  "pd-argentina",
  "pd-brazil",
  "pd-spain",
  "pd-france",
  "pd-germany",
]);

export class StrictLicenseVerifier implements IMediaLicenseVerifier {
  verifyLicense(candidate: MediaCandidateItem): LicenseVerificationResult {
    if (!candidate.license) {
      return {
        isValid: false,
        rejectionReason: "Missing license code in candidate metadata",
      };
    }

    const raw = candidate.license.toLowerCase().trim();
    const normalizedCode = raw.replace(/[_\-]+/g, " ").replace(/\s+/g, " ");
    const slugCode = raw.replace(/\s+/g, "-");

    // 1. Explicit check for prohibited non-CC0/PDM licenses
    const forbiddenTokens = [
      "cc by",
      "by-sa",
      "by sa",
      "by-nc",
      "by nc",
      "by-nd",
      "by nd",
      "attribution",
      "share alike",
      "sharealike",
      "non commercial",
      "noncommercial",
      "no derivatives",
      "noderivatives",
      "gfdl",
      "gnu free documentation",
      "editorial",
      "fair use",
      "all rights reserved",
      "copyrighted",
    ];

    for (const forbidden of forbiddenTokens) {
      if (
        normalizedCode === forbidden ||
        normalizedCode.includes(` ${forbidden} `) ||
        normalizedCode.startsWith(`${forbidden} `) ||
        normalizedCode.endsWith(` ${forbidden}`) ||
        slugCode.includes(forbidden.replace(/\s+/g, "-"))
      ) {
        return {
          isValid: false,
          rejectionReason: `Prohibited license type: "${candidate.license}". Only CC0 / Public Domain are permitted.`,
        };
      }
    }

    // 2. Identify CC0 or Public Domain type
    let determinedType: PermittedLicenseType | null = null;
    let canonicalUrl = CANONICAL_CC0_URL;

    if (EXACT_CC0_TOKENS.has(raw) || EXACT_CC0_TOKENS.has(normalizedCode) || EXACT_CC0_TOKENS.has(slugCode)) {
      determinedType = "CC0";
      canonicalUrl = CANONICAL_CC0_URL;
    } else if (
      EXACT_PDM_TOKENS.has(raw) ||
      EXACT_PDM_TOKENS.has(normalizedCode) ||
      EXACT_PDM_TOKENS.has(slugCode) ||
      raw.startsWith("pd-") ||
      raw.startsWith("pd ") ||
      normalizedCode.startsWith("pd ") ||
      normalizedCode === "public domain"
    ) {
      determinedType = "PDM";
      canonicalUrl = CANONICAL_PDM_URL;
    }

    if (!determinedType) {
      return {
        isValid: false,
        rejectionReason: `Unrecognized license declaration: "${candidate.license}". Strict CC0/PDM policy violated.`,
      };
    }

    // 3. Verify licenseUrl if provided
    if (candidate.licenseUrl) {
      const urlLower = candidate.licenseUrl.toLowerCase();
      if (
        urlLower.includes("/by/") ||
        urlLower.includes("/by-nc/") ||
        urlLower.includes("/by-sa/") ||
        urlLower.includes("/by-nd/") ||
        urlLower.includes("/by-nc-sa/") ||
        urlLower.includes("/by-nc-nd/") ||
        urlLower.includes("gnu.org/licenses/fdl")
      ) {
        return {
          isValid: false,
          rejectionReason: `License URL mismatch: points to restricted license (${candidate.licenseUrl})`,
        };
      }
    }

    const verifiedLicense: VerifiedMediaLicense = {
      licenseType: determinedType,
      licenseUrl: candidate.licenseUrl || canonicalUrl,
      licenseVersion: candidate.licenseVersion || "1.0",
      source: candidate.source || candidate.provider || "wikimedia",
      provider: candidate.provider || "wikimedia",
      creator: candidate.creator || null,
      creatorUrl: candidate.creatorUrl || null,
      originalUrl: candidate.url,
      landingPageUrl: candidate.foreignLandingUrl || null,
      attributionText: candidate.creator ? `Creator: ${candidate.creator}` : null,
      verifiedAt: new Date(),
      verificationMethod: "STRICT_METADATA_MATCH",
    };

    return {
      isValid: true,
      license: verifiedLicense,
    };
  }
}
