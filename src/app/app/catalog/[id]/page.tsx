import CatalogDetail from "@/components/CatalogDetail";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CatalogDetail id={id} base="/app/catalog" startHref={(pid) => `/editor/${id}?provider=${pid}`} />;
}
