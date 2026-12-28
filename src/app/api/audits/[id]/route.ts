import { NextResponse } from "next/server";
import { deleteAuditById, getAuditById } from "@/lib/audit-repository";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const audit = await getAuditById(id);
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
  const { id } = await context.params;

  const deleted = await deleteAuditById(id);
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