import { describe, expect, it } from "vitest";
import { StrictLicenseVerifier } from "../../features/media";
import type { MediaCandidateItem } from "../../features/media";

describe("StrictLicenseVerifier", () => {
  const verifier = new StrictLicenseVerifier();

  it("accepts valid CC0 1.0 Universal candidate", () => {
    const candidate: MediaCandidateItem = {
      id: "test-cc0-1",
      title: "Lionel Messi Portrait",
      url: "https://upload.wikimedia.org/test.jpg",
      license: "cc0",
      licenseVersion: "1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      provider: "openverse",
      source: "wikimedia",
      creator: "Creative Commons Photographer",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(true);
    expect(result.license).toBeDefined();
    expect(result.license?.licenseType).toBe("CC0");
    expect(result.license?.provider).toBe("openverse");
  });

  it("accepts Public Domain Mark (PDM) candidate", () => {
    const candidate: MediaCandidateItem = {
      id: "test-pdm-1",
      title: "Historic Real Madrid Crest",
      url: "https://upload.wikimedia.org/crest.png",
      license: "pdm",
      licenseVersion: "1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
      provider: "openverse",
      source: "wikimedia",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(true);
    expect(result.license?.licenseType).toBe("PDM");
  });

  it("accepts Wikimedia structured Public Domain tokens (PD-old, PD-US, PD-self, Public domain)", () => {
    const tokens = ["PD-old-70", "PD-US", "PD-self", "Public domain", "pd-textlogo", "pd-shape"];
    for (const tok of tokens) {
      const candidate: MediaCandidateItem = {
        id: `test-pd-${tok}`,
        title: "Historical Football Asset",
        url: "https://upload.wikimedia.org/test.png",
        license: tok,
        provider: "wikimedia",
        source: "wikimedia",
      };
      const result = verifier.verifyLicense(candidate);
      expect(result.isValid).toBe(true);
      expect(result.license?.licenseType).toBe("PDM");
    }
  });

  it("rejects CC BY (Attribution required)", () => {
    const candidate: MediaCandidateItem = {
      id: "test-by",
      title: "Player Photo",
      url: "https://example.com/photo.jpg",
      license: "CC BY 4.0",
      licenseVersion: "4.0",
      provider: "wikimedia",
      source: "wikimedia",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
    expect(result.rejectionReason).toContain("Prohibited license type");
  });

  it("rejects CC BY-SA (Share-Alike)", () => {
    const candidate: MediaCandidateItem = {
      id: "test-by-sa",
      title: "Player Photo",
      url: "https://example.com/photo.jpg",
      license: "CC BY-SA 3.0",
      licenseVersion: "3.0",
      provider: "wikimedia",
      source: "wikimedia",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
    expect(result.rejectionReason).toContain("Prohibited license type");
  });

  it("rejects GFDL (GNU Free Documentation License)", () => {
    const candidate: MediaCandidateItem = {
      id: "test-gfdl",
      title: "Player Photo",
      url: "https://example.com/photo.jpg",
      license: "GFDL",
      provider: "wikimedia",
      source: "wikimedia",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
    expect(result.rejectionReason).toContain("Prohibited license type");
  });

  it("rejects CC BY-NC and NC variants", () => {
    const candidate: MediaCandidateItem = {
      id: "test-by-nc",
      title: "Club Photo",
      url: "https://example.com/photo.jpg",
      license: "CC BY-NC 4.0",
      provider: "openverse",
      source: "flickr",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
  });

  it("rejects missing license code", () => {
    const candidate: MediaCandidateItem = {
      id: "test-no-lic",
      title: "Photo",
      url: "https://example.com/photo.jpg",
      license: "",
      provider: "openverse",
      source: "wikimedia",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
  });

  it("rejects candidate if licenseUrl secretly points to restricted license", () => {
    const candidate: MediaCandidateItem = {
      id: "test-spoofed",
      title: "Photo",
      url: "https://example.com/photo.jpg",
      license: "cc0",
      licenseUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
      provider: "openverse",
      source: "flickr",
    };

    const result = verifier.verifyLicense(candidate);
    expect(result.isValid).toBe(false);
    expect(result.rejectionReason).toContain("License URL mismatch");
  });
});
