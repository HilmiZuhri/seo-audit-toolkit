import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { AuthForm } from "@/components/auth/auth-form";

export const dynamic = "force-dynamic";

interface SignUpPageProps {
  searchParams: Promise<{ callbackUrl?: string }>;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const session = await getServerSession();
  if (session?.user) {
    redirect("/history");
  }

  const { callbackUrl } = await searchParams;

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-10rem)] max-w-5xl items-center justify-center px-4 py-12">
      <AuthForm mode="sign-up" callbackUrl={callbackUrl} />
    </div>
  );
}