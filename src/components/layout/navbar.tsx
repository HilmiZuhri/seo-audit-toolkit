import Link from "next/link";
import { SearchCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserMenu } from "@/components/auth/user-menu";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <SearchCheck className="h-4 w-4" />
          </div>
          <span>SEO Audit Toolkit</span>
          <Badge variant="secondary" className="hidden text-xs sm:inline-flex">
            Beta
          </Badge>
        </Link>

        <nav className="flex items-center gap-4 text-sm text-muted-foreground sm:gap-6">
          <Link href="/" className="transition-colors hover:text-foreground">
            Audit
          </Link>
          <Link
            href="/history"
            className="transition-colors hover:text-foreground"
          >
            History
          </Link>
          <UserMenu />
        </nav>
      </div>
    </header>
  );
}