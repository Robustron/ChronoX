import { Star } from "lucide-react";
import type { ReviewRecord } from "@/types/domain";

export function ReviewList({ reviews }: { reviews: ReviewRecord[] }) {
  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div
          key={review.id}
          className="rounded-[24px] border border-white/10 bg-[rgba(11,16,29,0.68)] p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-medium text-white">{review.seekerName}</div>
            <div className="inline-flex items-center gap-1 text-sm text-[#f6c177]">
              <Star className="h-4 w-4 fill-current" />
              {review.rating.toFixed(1)}
            </div>
          </div>
          <p className="mt-3 text-sm leading-7 text-[var(--foreground-soft)]">{review.text}</p>
          <div className="mt-3 text-xs uppercase tracking-[0.18em] text-[var(--foreground-soft)]">
            {new Date(review.createdAt).toLocaleDateString()}
          </div>
        </div>
      ))}
    </div>
  );
}
