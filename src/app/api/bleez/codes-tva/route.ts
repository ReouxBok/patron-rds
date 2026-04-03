import { getCodesTva } from "@/lib/bleez";

export async function GET() {
  try {
    const codes = await getCodesTva();
    return Response.json(codes);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
