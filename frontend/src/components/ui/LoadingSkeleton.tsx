export default function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="dv-skeleton-wrapper">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="dv-skeleton mb-3" style={{ height: 80, animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="dv-card p-4">
      <div className="dv-skeleton mb-3" style={{ height: 24, width: '60%' }} />
      <div className="dv-skeleton mb-2" style={{ height: 16, width: '90%' }} />
      <div className="dv-skeleton" style={{ height: 16, width: '70%' }} />
    </div>
  );
}
