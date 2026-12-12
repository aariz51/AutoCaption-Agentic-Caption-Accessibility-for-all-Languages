export interface CaptionQualitySummary {
  level: "verified" | "review" | "unmeasured";
  label: string;
  detail: string;
}

export function buildCaptionQualitySummary(
  coverage: number | undefined,
  warnings: string[]
): CaptionQualitySummary {
  if (coverage === undefined) {
    return {
      level: "unmeasured",
      label: "Coverage not measured",
      detail: "Audio was captioned without a usable speech map",
    };
  }

  const label = `${Math.round(coverage * 100)}% speech coverage`;
  if (warnings.length > 0) {
    return {
      level: "review",
      label,
      detail: warnings.join(" "),
    };
  }

  return {
    level: "verified",
    label,
    detail: "No structural warnings",
  };
}
