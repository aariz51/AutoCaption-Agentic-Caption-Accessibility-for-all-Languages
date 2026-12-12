import { describe, expect, it } from "vitest";

import { buildCaptionQualitySummary } from "./caption-quality";

describe("buildCaptionQualitySummary", () => {
  it("reports measured clean coverage as verified", () => {
    expect(buildCaptionQualitySummary(0.97, [])).toEqual({
      level: "verified",
      label: "97% speech coverage",
      detail: "No structural warnings",
    });
  });

  it("reports warnings as requiring review", () => {
    expect(
      buildCaptionQualitySummary(0.88, [
        "Only 88% of detected speech was captioned.",
      ])
    ).toEqual({
      level: "review",
      label: "88% speech coverage",
      detail: "Only 88% of detected speech was captioned.",
    });
  });

  it("does not claim coverage when VAD was unavailable", () => {
    expect(buildCaptionQualitySummary(undefined, [])).toEqual({
      level: "unmeasured",
      label: "Coverage not measured",
      detail: "Audio was captioned without a usable speech map",
    });
  });
});
