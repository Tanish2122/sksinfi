import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { supabase, supabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const TABLE_MAP: Record<"contact" | "partner" | "loan", string> = {
  contact: "contact_enquiries",
  partner: "partner_enquiries",
  loan: "loan_enquiries",
};

export async function GET(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (auth.response) return auth.response;

  const sbClient = supabaseAdmin || supabase;
  if (!isSupabaseConfigured() || !sbClient) {
    return NextResponse.json(
      { configured: false, contacts: [], partners: [], loans: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const [contactsRes, partnersRes, loansRes] = await Promise.all([
      sbClient.from("contact_enquiries").select("*").order("created_at", { ascending: false }),
      sbClient.from("partner_enquiries").select("*").order("created_at", { ascending: false }),
      sbClient.from("loan_enquiries").select("*").order("created_at", { ascending: false }),
    ]);

    return NextResponse.json(
      {
        configured: true,
        contacts: contactsRes.data || [],
        partners: partnersRes.data || [],
        loans: loansRes.data || [],
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: any) {
    console.error("Failed to fetch admin leads:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load leads" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (auth.response) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") as "contact" | "partner" | "loan" | null;
    const id = searchParams.get("id");

    if (!type || !TABLE_MAP[type] || !id) {
      return NextResponse.json({ error: "Valid type and id are required." }, { status: 400 });
    }

    const sbClient = supabaseAdmin || supabase;
    if (!isSupabaseConfigured() || !sbClient) {
      return NextResponse.json({ success: true, isLocalMock: true });
    }

    const { error } = await sbClient.from(TABLE_MAP[type]).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Failed to delete lead:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to delete record" },
      { status: 500 }
    );
  }
}
