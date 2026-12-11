export default function BarChart({ data, prefix = "" }: { data: { label: string; value: number }[]; prefix?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="mt-4 flex h-56 items-end gap-1.5">
      {data.map((d) => (
        <div key={d.label} className="group flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] text-ink-muted opacity-0 group-hover:opacity-100">{prefix}{d.value.toFixed(0)}</span>
          <div className="w-full rounded-t bg-mint-dark transition group-hover:bg-ink" style={{ height: `${Math.max(2, (d.value / max) * 180)}px` }} />
          <span className="text-[10px] text-ink-muted">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
