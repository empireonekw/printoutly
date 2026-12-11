const STEPS = [["ON_HOLD", "Order placed"], ["IN_PRODUCTION", "In production"], ["READY_TO_SHIP", "Ready to ship"], ["SHIPPED", "On the way"], ["DELIVERED", "Delivered"]];
export default function OrderTimeline({ status }: { status: string }) {
  if (status === "CANCELED") return <p className="mt-6 rounded-md bg-gray-100 px-4 py-3 text-sm">This order was canceled.</p>;
  const idx = Math.max(0, STEPS.findIndex(([s]) => s === (status === "PAYMENT_NOT_RECEIVED" ? "ON_HOLD" : status)));
  return (
    <ol className="mt-6 grid grid-cols-5 gap-2">
      {STEPS.map(([s, l], i) => (
        <li key={s} className="text-center text-xs">
          <div className={`h-1.5 rounded-full ${i <= idx ? "bg-mint-dark" : "bg-cream-dark"}`} />
          <p className={`mt-2 ${i <= idx ? "font-semibold" : "text-ink-muted"}`}>{l}</p>
        </li>
      ))}
    </ol>
  );
}
