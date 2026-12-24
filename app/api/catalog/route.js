import { route } from "@/lib/api";
import { connectDb } from "@/lib/db";
import CatalogItem from "@/models/CatalogItem";

export const GET = route(async () => {
  await connectDb();
  return { items: await CatalogItem.find().sort({ sort: 1 }).lean() };
});
