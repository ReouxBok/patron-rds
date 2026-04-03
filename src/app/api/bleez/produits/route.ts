import { getProduits } from "@/lib/bleez";

export async function GET() {
  try {
    const produits = await getProduits();
    return Response.json(produits);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
