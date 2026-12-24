import Editor from "@/components/editor/Editor";
import { Empty } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { editorData } from "@/lib/editorData";

export const metadata = { title: "New product" };

export default async function NewProduct({ searchParams }) {
  const user = await requirePageUser();
  const { item } = await searchParams;
  const data = await editorData(user);
  if (!data.items.length) return <Empty title="The catalog is empty" text="Run npm run seed in the project folder to load the products." />;
  return <Editor {...data} startSlug={typeof item === "string" ? item : undefined} />;
}
