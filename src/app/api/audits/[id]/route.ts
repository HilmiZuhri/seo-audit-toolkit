import { NextResponse } from "next/server";
import {
  deleteAuditByIdForUser,
  getAuditByIdForUser,
} from "@/lib/audit-repository";
import { getServerSession } from "@/lib/session";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const audit = await getAuditByIdForUser(id, session.user.id);
  if (!audit) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Audit report not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, data: audit }, { status: 200 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const deleted = await deleteAuditByIdForUser(id, session.user.id);
  if (!deleted) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "NOT_FOUND", message: "Audit report not found." },
      },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true }, { status: 200 });
}