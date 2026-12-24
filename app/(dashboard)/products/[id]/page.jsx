import { notFound } from "next/navigation";
import Editor from "@/components/editor/Editor";
import { plain } from "@/lib/api";
import { requirePageUser } from "@/lib/auth";
import { editorData } from "@/lib/editorData";
import Product from "@/models/Product";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }) {
  const user = await requirePageUser();
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const product = await Product.findOne({ _id: id, user: user._id, archived: false }).lean();
  if (!product) notFound();
  return <Editor {...await editorData(user)} product={plain(product)} />;
}
