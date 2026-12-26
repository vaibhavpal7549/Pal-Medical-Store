import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    user: {
      id: auth.user.sub,
      name: auth.user.name,
      email: auth.user.email,
      role: auth.user.role,
    },
  });
}
