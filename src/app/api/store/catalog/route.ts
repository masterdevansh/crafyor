import { jsonOk } from "@/lib/api-helpers";
import { getCategories, getProducts, getSiteSettings } from "@/lib/catalog-server";

export async function GET() {
  const [cats, prods, settings] = await Promise.all([
    getCategories(false),
    getProducts(false),
    getSiteSettings(),
  ]);
  return jsonOk({ categories: cats, products: prods, settings });
}
