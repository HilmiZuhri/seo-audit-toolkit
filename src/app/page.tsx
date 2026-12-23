import {
  FileText,
  Heading,
  Image as ImageIcon,
  Link2,
  ShieldCheck,
  BarChart3,
} from "lucide-react";
import { AuditWorkspace } from "@/components/audit/audit-workspace";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const AUDIT_CAPABILITIES = [
  {
    title: "Title & Meta",
    description:
      "Check tag availability, optimal character length, and target keyword presence.",
    icon: FileText,
  },
  {
    title: "Heading Hierarchy",
    description:
      "Validate H1, H2, and H3 structure and detect missing or multiple H1 tags.",
    icon: Heading,
  },
  {
    title: "Content Quality",
    description:
      "Inspect word count, paragraph structure, sentence length, and readability signals.",
    icon: BarChart3,
  },
  {
    title: "Image SEO",
    description:
      "Identify images with missing or empty alt attributes and check dimension hints.",
    icon: ImageIcon,
  },
  {
    title: "Link Analysis",
    description:
      "Audit internal and external links along with their anchor text distribution.",
    icon: Link2,
  },
  {
    title: "Technical SEO",
    description:
      "Inspect canonical tags, robots meta, viewport, lang attribute, Open Graph, and JSON-LD.",
    icon: ShieldCheck,
  },
];

export default function HomePage() {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-12 md:py-16">
      <section className="space-y-6">
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <Badge variant="outline" className="px-3 py-1 text-xs">
            Rule-Based On-Page &amp; Content SEO Analyzer
          </Badge>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Audit Webpage SEO Health with Transparent Evidence
          </h1>

          <p className="text-base text-muted-foreground sm:text-lg">
            Enter any public URL to evaluate metadata, heading structure, content
            metrics, images, links, and technical SEO—complete with actionable
            recommendations.
          </p>
        </div>

        <AuditWorkspace />
      </section>

      <section className="mt-16 space-y-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold tracking-tight">
            Audit Coverage
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Findings strictly separate extracted facts, rule evaluations, and a
            heuristic audit score.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIT_CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardHeader className="space-y-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <CardTitle className="text-base">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}