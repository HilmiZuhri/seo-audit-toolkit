import { describe, expect, it } from "vitest";
import { parseHtml } from "@/lib/parser";

const SAMPLE_HTML = `
<!doctype html>
<html lang="en">
  <head>
    <title>Best Programming Laptops in 2025</title>
    <meta name="Description" content="A practical guide to choosing a laptop for software development." />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="canonical" href="/guides/laptops" />
  </head>
  <body>
    <style>.hidden { color: red; }</style>
    <h1>Best Programming Laptops</h1>
    <h2>CPU and RAM Considerations</h2>
    <p>Choosing the right laptop helps developers stay productive.</p>
    <img src="/laptop.png" alt="Developer laptop" width="800" height="600" />
    <img src="/decor.png" alt="" />
    <img src="/raw.png" />
    <a href="/about">About Us</a>
    <a href="https://external-site.org/docs">External Docs</a>
    <script>const secretNoise = "do not count this script text";</script>
  </body>
</html>
`;

describe("parseHtml", () => {
  it("extracts metadata case-insensitively and resolves relative URLs", () => {
    const parsed = parseHtml(SAMPLE_HTML, "https://example.com/guides/laptops");

    expect(parsed.htmlLang).toBe("en");
    expect(parsed.title).toBe("Best Programming Laptops in 2025");
    expect(parsed.metaDescription).toBe(
      "A practical guide to choosing a laptop for software development."
    );
    expect(parsed.canonicalUrl).toBe("https://example.com/guides/laptops");
  });

  it("excludes script and style text from bodyText", () => {
    const parsed = parseHtml(SAMPLE_HTML, "https://example.com/guides/laptops");
    expect(parsed.content.bodyText).not.toContain("secretNoise");
    expect(parsed.content.bodyText).not.toContain(".hidden");
    expect(parsed.content.firstParagraph).toContain("Choosing the right laptop");
  });

  it("distinguishes missing alt attribute from empty alt attribute", () => {
    const parsed = parseHtml(SAMPLE_HTML, "https://example.com/guides/laptops");
    expect(parsed.images).toHaveLength(3);
    expect(parsed.images[0].hasAltAttribute).toBe(true);
    expect(parsed.images[0].alt).toBe("Developer laptop");
    expect(parsed.images[1].hasAltAttribute).toBe(true);
    expect(parsed.images[1].alt).toBe("");
    expect(parsed.images[2].hasAltAttribute).toBe(false);
    expect(parsed.images[2].alt).toBeNull();
  });

  it("classifies internal and external links accurately", () => {
    const parsed = parseHtml(SAMPLE_HTML, "https://example.com/guides/laptops");
    expect(parsed.links).toHaveLength(2);
    expect(parsed.links[0]).toMatchObject({
      type: "internal",
      resolvedUrl: "https://example.com/about",
    });
    expect(parsed.links[1]).toMatchObject({
      type: "external",
      resolvedUrl: "https://external-site.org/docs",
    });
  });
});