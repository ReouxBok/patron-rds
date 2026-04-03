import { createDevis } from "@/lib/bleez";

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const result = await createDevis(body);
    return Response.json(result);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
