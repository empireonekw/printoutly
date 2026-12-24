export default function Loading() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading</span>
      <div className="h-9 w-56 rounded-ctl bg-mist" />
      <div className="h-32 rounded-tile bg-mist" />
      <div className="h-72 rounded-tile bg-mist" />
    </div>
  );
}
