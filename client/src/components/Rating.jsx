import { Star } from "lucide-react";

const Rating = ({ value = 0, count, compact = false }) => (
  <div className="flex items-center gap-1.5 text-sm">
    <div className="flex items-center gap-0.5 text-saffron">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={`h-4 w-4 ${index < Math.round(value) ? "fill-current" : "fill-transparent text-ink/20"}`}
        />
      ))}
    </div>
    {!compact && <span className="font-semibold text-ink/65">{value.toFixed(1)}</span>}
    {count !== undefined && <span className="text-ink/45">({count})</span>}
  </div>
);

export default Rating;
