export const formatPrice = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(value || 0);

const Price = ({ value, original }) => (
  <div className="flex flex-wrap items-baseline gap-2">
    <span className="text-lg font-black text-ink">{formatPrice(value)}</span>
    {original && original > value && (
      <span className="text-sm font-semibold text-ink/45 line-through">{formatPrice(original)}</span>
    )}
  </div>
);

export default Price;
