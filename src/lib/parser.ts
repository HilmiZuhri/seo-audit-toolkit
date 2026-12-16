import * as cheerio from "cheerio";
import type {
  HeadingTag,
  ParsedHeading,
  ParsedImage,
  ParsedLink,
  ParsedPageData,
} from "@/types/audit";

function normalizeText(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function normalizeNullableText(raw: string | undefined): string | null {
  if (raw === undefined) return null;
  const cleaned = normalizeText(raw);
  return cleaned.length > 0 ? cleaned : null;
}

function getMetaContent(
  $: cheerio.CheerioAPI,
  attribute: "name" | "property",
  expectedKey: string
): string | null {
  const target = expectedKey.toLowerCase();
  let matched: string | null = null;

  $("meta").each((_, element) => {
    const attrValue = $(element).attr(attribute);
    if (attrValue && attrValue.trim().toLowerCase() === target) {
      const content = normalizeNullableText($(element).attr("content"));
      if (content !== null) {
        matched = content;
        return false; // Stop loop once found
      }
    }
  });

  return matched;
}

function getLinkHrefByRel(
  $: cheerio.CheerioAPI,
  relTokens: string[]
): string | null {
  const targets = new Set(relTokens.map((t) => t.toLowerCase()));
  let matched: string | null = null;

  $("link").each((_, element) => {
    const rel = $(element).attr("rel");
    if (!rel) return;

    const tokens = rel.toLowerCase().split(/\s+/);
    const hasMatch = tokens.some((token) => targets.has(token));
    if (hasMatch) {
      const href = normalizeNullableText($(element).attr("href"));
      if (href !== null) {
        matched = href;
        return false;
      }
    }
  });

  return matched;
}

function normalizeHostForComparison(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "");
}

function resolveUrlSafely(rawHref: string, baseUrl: string): string | null {
  try {
    return new URL(rawHref, baseUrl).toString();
  } catch {
    return null;
  }
}

export function parseHtml(html: string, finalUrl: string): ParsedPageData {
  const $ = cheerio.load(html);
  const baseUrlObj = new URL(finalUrl);
  const baseDomain = normalizeHostForComparison(baseUrlObj.hostname);

  // 1. Document & Technical signals
  const htmlLang = normalizeNullableText($("html").attr("lang"));

  let charset: string | null = normalizeNullableText($("meta[charset]").attr("charset"));
  if (!charset) {
    const contentTypeMeta = getMetaContent($, "name", "content-type");
    if (contentTypeMeta) {
      charset = contentTypeMeta;
    }
  }

  const title = normalizeNullableText($("head title").first().text() || $("title").first().text());
  const metaDescription = getMetaContent($, "name", "description");

  const rawCanonical = getLinkHrefByRel($, ["canonical"]);
  const canonicalUrl = rawCanonical ? resolveUrlSafely(rawCanonical, finalUrl) : null;

  const robotsMeta = getMetaContent($, "name", "robots");
  const viewport = getMetaContent($, "name", "viewport");

  const rawFavicon = getLinkHrefByRel($, ["icon", "shortcut", "apple-touch-icon"]);
  const faviconUrl = rawFavicon ? resolveUrlSafely(rawFavicon, finalUrl) : null;

  const openGraph = {
    title: getMetaContent($, "property", "og:title"),
    description: getMetaContent($, "property", "og:description"),
    image: getMetaContent($, "property", "og:image"),
    url: getMetaContent($, "property", "og:url"),
    type: getMetaContent($, "property", "og:type"),
  };

  const twitterCard = {
    card: getMetaContent($, "name", "twitter:card"),
    title: getMetaContent($, "name", "twitter:title"),
    description: getMetaContent($, "name", "twitter:description"),
    image: getMetaContent($, "name", "twitter:image"),
  };

  const jsonLdCount = $('script[type="application/ld+json"]').length;

  // 2. Headings (preserve document order)
  const headings: ParsedHeading[] = [];
  $("h1, h2, h3, h4, h5, h6").each((_, element) => {
    const tagName = element.tagName.toLowerCase() as HeadingTag;
    const level = Number(tagName.slice(1));
    const text = normalizeText($(element).text());

    headings.push({
      tag: tagName,
      level,
      text,
    });
  });

  // 3. Images
  const images: ParsedImage[] = [];
  $("img").each((_, element) => {
    const $img = $(element);
    const altAttr = $img.attr("alt");
    const hasAltAttribute = altAttr !== undefined;
    const alt = hasAltAttribute ? normalizeText(altAttr) : null;

    const rawSrc =
      normalizeNullableText($img.attr("src")) ??
      normalizeNullableText($img.attr("data-src"));
    const resolvedSrc = rawSrc ? resolveUrlSafely(rawSrc, finalUrl) : null;

    images.push({
      src: resolvedSrc,
      alt,
      hasAltAttribute,
      width: normalizeNullableText($img.attr("width")),
      height: normalizeNullableText($img.attr("height")),
      loading: normalizeNullableText($img.attr("loading")),
    });
  });

  // 4. Links (classify HTTP/HTTPS links into internal vs external)
  const links: ParsedLink[] = [];
  $("a[href]").each((_, element) => {
    const $link = $(element);
    const rawHref = $link.attr("href")?.trim() ?? "";

    if (
      !rawHref ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("javascript:") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:") ||
      rawHref.startsWith("data:")
    ) {
      return;
    }

    let resolvedObj: URL;
    try {
      resolvedObj = new URL(rawHref, finalUrl);
    } catch {
      return;
    }

    if (resolvedObj.protocol !== "http:" && resolvedObj.protocol !== "https:") {
      return;
    }

    const linkDomain = normalizeHostForComparison(resolvedObj.hostname);
    const type = linkDomain === baseDomain ? "internal" : "external";
    const rel = normalizeNullableText($link.attr("rel"));
    const isNoFollow = rel
      ? rel.toLowerCase().split(/\s+/).includes("nofollow")
      : false;

    const anchorText =
      normalizeText($link.text()) ||
      normalizeNullableText($link.attr("aria-label")) ||
      normalizeNullableText($link.find("img").first().attr("alt")) ||
      "";

    links.push({
      href: rawHref,
      resolvedUrl: resolvedObj.toString(),
      text: anchorText,
      type,
      rel,
      isNoFollow,
    });
  });

  // 5. Content extraction (clone body first so script/style removal doesn't mutate DOM)
  const $bodyClone = $("body").clone();
  $bodyClone.find("script, style, noscript, svg, template").remove();

  const bodyText = normalizeText($bodyClone.text());
  const paragraphs: string[] = [];

  $bodyClone.find("p").each((_, element) => {
    const pText = normalizeText($(element).text());
    if (pText.length > 0) {
      paragraphs.push(pText);
    }
  });

  const firstParagraph = paragraphs.length > 0 ? paragraphs[0] : null;

  return {
    finalUrl,
    htmlLang,
    charset,
    title,
    metaDescription,
    canonicalUrl,
    robotsMeta,
    viewport,
    faviconUrl,
    openGraph,
    twitterCard,
    jsonLdCount,
    headings,
    images,
    links,
    content: {
      bodyText,
      paragraphs,
      firstParagraph,
      htmlByteLength: Buffer.byteLength(html, "utf8"),
      textLength: bodyText.length,
    },
  };
}