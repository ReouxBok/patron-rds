import { uploadScan } from "@/lib/bleez";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await uploadScan(body);
    return Response.json(result);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
