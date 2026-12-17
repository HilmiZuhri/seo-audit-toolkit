import { createFinding } from "@/analyzers/helpers";
import type { AuditFinding, ImagesFacts, ParsedPageData } from "@/types/audit";

const MAX_ALT_LENGTH = 125;

export function analyzeImages(parsed: ParsedPageData): {
  facts: ImagesFacts;
  findings: AuditFinding[];
} {
  const totalImages = parsed.images.length;
  let withAlt = 0;
  let missingAltAttribute = 0;
  let emptyAltAttribute = 0;
  let tooLongAlt = 0;
  let missingDimensions = 0;
  let lazyLoadedCount = 0;

  for (const img of parsed.images) {
    if (!img.hasAltAttribute) {
      missingAltAttribute += 1;
    } else if (!img.alt || img.alt.length === 0) {
      emptyAltAttribute += 1;
    } else {
      withAlt += 1;
      if (img.alt.length > MAX_ALT_LENGTH) {
        tooLongAlt += 1;
      }
    }

    if (!img.width || !img.height) {
      missingDimensions += 1;
    }

    if (img.loading?.toLowerCase() === "lazy") {
      lazyLoadedCount += 1;
    }
  }

  const facts: ImagesFacts = {
    totalImages,
    withAlt,
    missingAltAttribute,
    emptyAltAttribute,
    tooLongAlt,
    missingDimensions,
    lazyLoadedCount,
  };

  const findings: AuditFinding[] = [];

  if (totalImages === 0) {
    findings.push(
      createFinding({
        id: "images-none",
        category: "images",
        type: "images",
        severity: "notice",
        title: "No images found on page",
        description: "The HTML contains 0 <img> elements.",
        evidence: "0 <img> elements detected.",
        impact:
          "Relevant visual elements can improve user comprehension and engagement on content-heavy pages.",
        recommendation:
          "Add helpful diagrams, screenshots, or photos with descriptive alt text if they support the topic.",
      })
    );
    return { facts, findings };
  }

  if (missingAltAttribute > 0) {
    findings.push(
      createFinding({
        id: "images-missing-alt",
        category: "images",
        type: "images",
        severity: "warning",
        title: "Images missing alt attribute",
        description: `${missingAltAttribute} of ${totalImages} image(s) lack an alt attribute entirely.`,
        evidence: `Missing alt: ${missingAltAttribute}, Empty alt="": ${emptyAltAttribute}, Descriptive alt: ${withAlt}.`,
        impact:
          "Missing alt attributes hurt screen-reader accessibility and prevent search engines from understanding image context.",
        recommendation:
          "Add concise, descriptive alt attributes to meaningful images (or alt=\"\" for purely decorative ones).",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "images-alt-present",
        category: "images",
        type: "images",
        severity: "pass",
        title: "All images include an alt attribute",
        description: `All ${totalImages} image(s) have an alt attribute defined.`,
        evidence: `Descriptive alt: ${withAlt}, Decorative empty alt="": ${emptyAltAttribute}.`,
        impact: "Supports accessibility compliance and image search indexing.",
        recommendation:
          "Periodically review alt descriptions to ensure they stay concise and accurate.",
      })
    );
  }

  if (emptyAltAttribute > 0) {
    findings.push(
      createFinding({
        id: "images-empty-alt",
        category: "images",
        type: "images",
        severity: "notice",
        title: "Images with empty alt attribute",
        description: `${emptyAltAttribute} image(s) have an empty alt="" attribute.`,
        evidence: `${emptyAltAttribute} of ${totalImages} images use alt="".`,
        impact:
          "Empty alt=\"\" is valid for decorative icons, but problematic if used on informative images.",
        recommendation:
          "Verify that images with alt=\"\" are purely decorative and add descriptions to informative visuals.",
      })
    );
  }

  if (tooLongAlt > 0) {
    findings.push(
      createFinding({
        id: "images-alt-too-long",
        category: "images",
        type: "images",
        severity: "notice",
        title: "Image alt text exceeds recommended length",
        description: `${tooLongAlt} image(s) have alt text longer than ${MAX_ALT_LENGTH} characters.`,
        evidence: `${tooLongAlt} image(s) exceed ${MAX_ALT_LENGTH} chars.`,
        impact:
          "Overly long alt attributes can be tedious for screen-reader users and look like keyword stuffing.",
        recommendation:
          "Keep alt text concise (under ~125 characters) while accurately describing the image.",
      })
    );
  }

  if (missingDimensions > 0) {
    findings.push(
      createFinding({
        id: "images-missing-dimensions",
        category: "images",
        type: "images",
        severity: "notice",
        title: "Images missing explicit width/height attributes",
        description: `${missingDimensions} of ${totalImages} image(s) lack HTML width or height attributes.`,
        evidence: `Missing width/height on ${missingDimensions} image(s).`,
        impact:
          "Without explicit dimensions or CSS aspect-ratio, images can cause Cumulative Layout Shift (CLS) while loading.",
        recommendation:
          "Specify width and height attributes on <img> elements so browsers reserve layout space early.",
      })
    );
  }

  return { facts, findings };
}