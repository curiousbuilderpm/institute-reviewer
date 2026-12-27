/** Feed skeleton: keeps the 3-column shell steady while a sub-view loads. */
export default function GuildLoading() {
  return (
    <div className="space-y-3" aria-busy aria-label="Loading posts">
      <div className="card h-28 animate-pulse" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="card space-y-3 p-4">
          <div className="flex items-center gap-3">
            <div className="bg-line size-11 animate-pulse rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="bg-line h-3 w-40 animate-pulse rounded" />
              <div className="bg-line/70 h-3 w-24 animate-pulse rounded" />
            </div>
          </div>
          <div className="bg-line h-4 w-3/4 animate-pulse rounded" />
          <div className="bg-line/60 h-16 animate-pulse rounded-xl" />
        </div>
      ))}
    </div>
  );
}
