import { Check, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AuditFactsBundle } from "@/types/audit";

interface MetricsOverviewProps {
  facts: AuditFactsBundle;
}

function StatusChip({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${
        enabled
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border bg-muted/40 text-muted-foreground"
      }`}
    >
      {enabled ? (
        <Check className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <X className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{label}</span>
    </div>
  );
}

export function MetricsOverview({ facts }: MetricsOverviewProps) {
  const { title, meta, headings, content, images, links, url, technical, keywords } =
    facts;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="text-base">Extracted Page Metrics</CardTitle>
          <CardDescription>
            Objective facts parsed directly from the page HTML
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Title Length</p>
              <p className="mt-1 text-lg font-bold">{title.length} chars</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Meta Length</p>
              <p className="mt-1 text-lg font-bold">{meta.length} chars</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Word Count</p>
              <p className="mt-1 text-lg font-bold">{content.wordCount}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Headings</p>
              <p className="mt-1 text-lg font-bold">{headings.totalHeadings}</p>
              <p className="text-[10px] text-muted-foreground">
                H1:{headings.counts.h1} H2:{headings.counts.h2} H3:{headings.counts.h3}
              </p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Images</p>
              <p className="mt-1 text-lg font-bold">{images.totalImages}</p>
              <p className="text-[10px] text-muted-foreground">
                {images.missingAltAttribute} missing alt
              </p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-[11px] text-muted-foreground">Links</p>
              <p className="mt-1 text-lg font-bold">{links.totalLinks}</p>
              <p className="text-[10px] text-muted-foreground">
                {links.internalCount} int / {links.externalCount} ext
              </p>
            </div>
          </div>

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-md border bg-muted/30 p-3 space-y-1">
              <p className="font-semibold text-foreground">Content Indicators</p>
              <p className="text-muted-foreground">
                Paragraphs: <span className="text-foreground">{content.paragraphCount}</span>
              </p>
              <p className="text-muted-foreground">
                Avg Sentence:{" "}
                <span className="text-foreground">{content.avgSentenceLength} words</span>
              </p>
              <p className="text-muted-foreground">
                Text-to-HTML Ratio:{" "}
                <span className="text-foreground">{content.textToHtmlRatioPercent}%</span>
              </p>
            </div>

            <div className="rounded-md border bg-muted/30 p-3 space-y-1.5">
              <p className="font-semibold text-foreground">Top Repeated Terms</p>
              {content.topRepeatedWords.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {content.topRepeatedWords.map((item) => (
                    <Badge key={item.word} variant="secondary" className="text-[11px]">
                      {item.word} ({item.count})
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">Not enough text data.</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4 lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Technical Signals</CardTitle>
            <CardDescription>Quick checklist of key HTML signals</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              <StatusChip label="HTTPS" enabled={url.isHttps} />
              <StatusChip label="Indexable" enabled={!technical.isNoIndex} />
              <StatusChip label="Canonical" enabled={technical.hasCanonical} />
              <StatusChip label="Viewport" enabled={technical.hasViewport} />
              <StatusChip label="HTML Lang" enabled={technical.hasHtmlLang} />
              <StatusChip label="Open Graph" enabled={technical.hasOpenGraph} />
              <StatusChip label="Twitter Card" enabled={technical.hasTwitterCard} />
              <StatusChip label="JSON-LD" enabled={technical.jsonLdCount > 0} />
            </div>
          </CardContent>
        </Card>

        {keywords.provided && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Keyword Placement:{" "}
                <span className="font-mono text-sm font-normal text-muted-foreground">
                  &ldquo;{keywords.targetKeyword}&rdquo;
                </span>
              </CardTitle>
              <CardDescription>
                {keywords.occurrencesInBody} body occurrence(s) ·{" "}
                {keywords.frequencyPercent}% frequency indicator
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                <StatusChip label="URL Slug" enabled={keywords.inUrl} />
                <StatusChip label="Title Tag" enabled={keywords.inTitle} />
                <StatusChip
                  label="Meta Desc"
                  enabled={keywords.inMetaDescription}
                />
                <StatusChip label="H1 Heading" enabled={keywords.inH1} />
                <StatusChip label="H2 Heading" enabled={keywords.inH2} />
                <StatusChip
                  label="1st Paragraph"
                  enabled={keywords.inFirstParagraph}
                />
                <StatusChip label="Body Text" enabled={keywords.inBody} />
                <StatusChip label="Image Alt" enabled={keywords.inImageAlt} />
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}