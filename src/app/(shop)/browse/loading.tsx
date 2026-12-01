export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 md:px-8" aria-busy="true" aria-label="Loading deals">
      <div className="skeleton h-12 w-72" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_1fr]">
        <div className="hidden lg:block space-y-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-8" />)}</div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="skeleton aspect-[4/5] rounded-2xl" />
              <div className="skeleton mt-3 h-4 w-2/3" />
              <div className="skeleton mt-2 h-4 w-1/3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
