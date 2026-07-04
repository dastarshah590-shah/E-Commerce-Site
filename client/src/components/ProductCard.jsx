import { motion } from "framer-motion";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import Price from "./Price";
import Rating from "./Rating";

const getDiscount = (product) => {
  if (!product.originalPrice || product.originalPrice <= product.price) return null;
  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
};

const ProductCard = ({ product, index = 0 }) => {
  const { addToCart } = useCart();
  const { user, toggleWishlist } = useAuth();
  const isSaved = user?.wishlist?.some((item) => (item._id || item) === product._id);
  const discount = getDiscount(product);
  const lowStock = Number(product.countInStock) > 0 && Number(product.countInStock) <= 12;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.46, delay: Math.min(index * 0.035, 0.18), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group overflow-hidden rounded-md border border-line/90 bg-paper shadow-sm transition hover:border-pine/30 hover:shadow-elevated"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-cloud">
        <Link to={`/products/${product.slug}`} className="block h-full">
          <motion.img
            src={product.images?.[0]?.url}
            alt={product.images?.[0]?.alt || product.name}
            className="h-full w-full object-cover"
            whileHover={{ scale: 1.045 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
        </Link>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/18 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-2">
            {discount && (
              <span className="rounded-md bg-coral px-2.5 py-1 text-xs font-black text-white">
                {discount}% off
              </span>
            )}
            {lowStock && (
              <span className="rounded-md bg-ink px-2.5 py-1 text-xs font-black text-white">
                Low stock
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            className={`focus-ring rounded-full border p-2 transition ${
              isSaved
                ? "border-coral bg-coral text-white"
                : "border-white/70 bg-paper/92 text-ink hover:border-coral hover:text-coral"
            }`}
            aria-label="Toggle wishlist"
            title="Toggle wishlist"
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          </button>
        </div>

        <div className="absolute inset-x-3 bottom-3 flex translate-y-3 gap-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => addToCart(product, 1)}
            className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-pine px-4 py-3 text-sm font-black text-white shadow-soft transition hover:bg-ink"
          >
            <ShoppingBag className="h-4 w-4" />
            Add
          </button>
          <Link
            to={`/products/${product.slug}`}
            className="focus-ring grid h-12 w-12 place-items-center rounded-md bg-paper text-ink shadow-soft transition hover:bg-saffron"
            aria-label={`View ${product.name}`}
            title={`View ${product.name}`}
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-pine">
            {product.category?.name}
          </p>
          <Link
            to={`/products/${product.slug}`}
            className="mt-1 block min-h-[48px] text-base font-black leading-tight transition hover:text-pine"
          >
            {product.name}
          </Link>
        </div>
        <Rating value={product.rating} count={product.numReviews} />
        <div className="flex items-end justify-between gap-3">
          <Price value={product.price} original={product.originalPrice} />
          <span className="rounded-md bg-cloud px-2.5 py-1 text-xs font-black text-ink/55">
            {product.colors?.length || 1} colors
          </span>
        </div>
      </div>
    </motion.article>
  );
};

export default ProductCard;
