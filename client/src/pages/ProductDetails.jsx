import { motion } from "framer-motion";
import {
  CheckCircle2,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import Price from "../components/Price";
import ProductCard from "../components/ProductCard";
import Rating from "../components/Rating";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useNotifications } from "../context/NotificationContext";
import { products, reviews as mockReviews } from "../data/mockData";
import { api } from "../services/api";
import { readStoredProducts } from "../services/localCatalog";

const promiseItems = [
  { icon: Truck, title: "Fast dispatch", text: "Orders move to fulfillment quickly after checkout." },
  { icon: RotateCcw, title: "14-day returns", text: "Return eligible pieces in clean original condition." },
  { icon: ShieldCheck, title: "Secure account", text: "Wishlist, cart, and order data stay protected." }
];

const ProductDetails = () => {
  const { slug } = useParams();
  const fallbackProducts = useMemo(() => readStoredProducts(products), []);
  const fallbackProduct = fallbackProducts.find((item) => item.slug === slug);
  const { addToCart } = useCart();
  const { user, toggleWishlist } = useAuth();
  const { notify } = useNotifications();
  const [product, setProduct] = useState(fallbackProduct || null);
  const [reviews, setReviews] = useState(mockReviews);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(fallbackProduct?.colors?.[0] || "");
  const [selectedSize, setSelectedSize] = useState(fallbackProduct?.sizes?.[0] || "");
  const [activeImage, setActiveImage] = useState(0);
  const [activePanel, setActivePanel] = useState("details");
  const [reviewText, setReviewText] = useState("");
  const [rating, setRating] = useState(5);
  const [recentlyViewed, setRecentlyViewed] = useState([]);

  useEffect(() => {
    const loadProduct = async () => {
      const localProduct = fallbackProducts.find((item) => item.slug === slug);
      if (localProduct) {
        setProduct(localProduct);
        setReviews(mockReviews);
        setSelectedColor(localProduct.colors?.[0] || "");
        setSelectedSize(localProduct.sizes?.[0] || "");
        setActiveImage(0);
      }

      try {
        const response = await api.get(`/products/${slug}`);
        setProduct(response.data.product);
        setReviews(response.data.reviews);
        setSelectedColor(response.data.product.colors?.[0] || "");
        setSelectedSize(response.data.product.sizes?.[0] || "");
        setActiveImage(0);
      } catch {
        if (!localProduct) setProduct(null);
      }
    };

    loadProduct();
  }, [fallbackProducts, slug]);

  useEffect(() => {
    if (!product) return;

    const stored = JSON.parse(localStorage.getItem("modern-store-recently-viewed") || "[]");
    const nextViewed = [product, ...stored.filter((item) => item._id !== product._id)].slice(0, 8);
    localStorage.setItem("modern-store-recently-viewed", JSON.stringify(nextViewed));
    setRecentlyViewed(nextViewed.filter((item) => item._id !== product._id));
  }, [product]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const images = product.images?.length ? product.images : [];
    const categoryImage = product.category?.image
      ? { url: product.category.image, alt: `${product.category.name} collection` }
      : null;
    return categoryImage ? [...images, categoryImage] : images;
  }, [product]);

  if (!product) {
    return (
      <PageTransition className="page-shell grid min-h-[60vh] place-items-center py-10">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-ink border-t-transparent" />
      </PageTransition>
    );
  }

  const isSaved = user?.wishlist?.some((item) => (item._id || item) === product._id);
  const relatedProducts = fallbackProducts
    .filter((item) => item._id !== product._id && item.category?.slug === product.category?.slug)
    .slice(0, 4);

  const detailPanels = {
    details: [
      product.description,
      `Fabric-focused construction from ${product.brand}.`,
      "Designed for daily wear, repeat styling, and easy outfit building."
    ],
    fit: [
      "Choose your regular size for a clean everyday fit.",
      "Size up for a relaxed streetwear look.",
      `Available sizes: ${product.sizes?.join(", ") || "Standard"}.`
    ],
    care: [
      "Wash cold with similar colors.",
      "Avoid bleach and high heat.",
      "Hang dry or tumble dry low to preserve fabric feel."
    ]
  };

  const submitReview = async (event) => {
    event.preventDefault();

    if (!user) {
      notify("Sign in to review products.", "info");
      return;
    }

    const localReview = {
      _id: `local-review-${Date.now()}`,
      user: { name: user.name },
      rating,
      comment: reviewText
    };

    setReviews([localReview, ...reviews]);
    setReviewText("");
    notify("Review submitted.", "success");

    try {
      await api.post(`/reviews/product/${product._id}`, { rating, comment: reviewText });
    } catch {
      // Local mode keeps reviews responsive without a running API.
    }
  };

  return (
    <PageTransition className="page-shell py-10">
      <div className="mb-6 text-sm font-bold text-ink/55">
        <Link to="/shop" className="hover:text-denim">
          Shop
        </Link>
        <span className="mx-2">/</span>
        <span>{product.name}</span>
      </div>

      <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="grid gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="overflow-hidden rounded-lg bg-white"
          >
            <img
              src={gallery[activeImage]?.url}
              alt={gallery[activeImage]?.alt || product.name}
              className="aspect-[4/3] h-full w-full object-cover lg:aspect-[5/6]"
            />
          </motion.div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.map((image, index) => (
                <button
                  key={`${image.url}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`focus-ring overflow-hidden rounded-lg border ${
                    activeImage === index ? "border-ink" : "border-ink/10"
                  }`}
                  aria-label={`View image ${index + 1}`}
                  title={`View image ${index + 1}`}
                >
                  <img src={image.url} alt={image.alt || product.name} className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-lg p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-black uppercase tracking-[0.18em] text-pine">{product.brand}</p>
            <span className="rounded-md bg-white px-3 py-1 text-sm font-black text-ink/60">
              {product.countInStock} in stock
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-normal sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Rating value={product.rating} count={product.numReviews} />
            <span className="inline-flex items-center gap-2 text-sm font-bold text-ink/55">
              <PackageCheck className="h-4 w-4 text-pine" />
              Ready to ship
            </span>
          </div>
          <div className="mt-5">
            <Price value={product.price} original={product.originalPrice} />
          </div>
          <p className="mt-5 leading-8 text-ink/64">{product.description}</p>

          {product.colors?.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-black">Color</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    className={`focus-ring rounded-lg border px-4 py-2 text-sm font-bold transition ${
                      selectedColor === color ? "border-ink bg-ink text-white" : "border-ink/10 bg-white hover:border-ink/25"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes?.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-black">Size</p>
                <span className="inline-flex items-center gap-1 text-xs font-black text-ink/50">
                  <Ruler className="h-3.5 w-3.5" />
                  True to size
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`focus-ring min-w-12 rounded-lg border px-4 py-2 text-sm font-bold transition ${
                      selectedSize === size ? "border-ink bg-ink text-white" : "border-ink/10 bg-white hover:border-ink/25"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex h-12 items-center rounded-lg border border-ink/10 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(value - 1, 1))}
                className="focus-ring grid h-12 w-12 place-items-center"
                aria-label="Decrease quantity"
                title="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="grid h-12 w-12 place-items-center font-black">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => value + 1)}
                className="focus-ring grid h-12 w-12 place-items-center"
                aria-label="Increase quantity"
                title="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => addToCart(product, quantity, { color: selectedColor, size: selectedSize })}
              className="focus-ring inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-black text-white transition hover:bg-denim sm:flex-none"
            >
              <ShoppingBag className="h-4 w-4" />
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`focus-ring grid h-12 w-12 place-items-center rounded-lg border transition ${
                isSaved ? "border-coral bg-coral text-white" : "border-ink/10 bg-white hover:border-coral"
              }`}
              aria-label="Toggle wishlist"
              title="Toggle wishlist"
            >
              <Heart className={`h-5 w-5 ${isSaved ? "fill-current" : ""}`} />
            </button>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {promiseItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-lg border border-ink/10 bg-white p-4">
                  <Icon className="h-5 w-5 text-pine" />
                  <p className="mt-3 text-sm font-black">{item.title}</p>
                  <p className="mt-1 text-xs leading-5 text-ink/52">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-lg border border-ink/10 bg-white p-5">
          <div className="flex flex-wrap gap-2">
            {[
              ["details", "Details"],
              ["fit", "Fit"],
              ["care", "Care"]
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActivePanel(key)}
                className={`focus-ring rounded-lg px-4 py-2 text-sm font-black transition ${
                  activePanel === key ? "bg-ink text-white" : "bg-cloud text-ink/62 hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-3">
            {detailPanels[activePanel].map((line) => (
              <div key={line} className="flex gap-3 rounded-lg bg-cloud p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-pine" />
                <p className="leading-7 text-ink/64">{line}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="h-fit rounded-lg border border-ink/10 bg-ink p-5 text-white">
          <p className="text-sm font-black uppercase tracking-[0.18em] text-saffron">Complete the look</p>
          <p className="mt-3 text-2xl font-black">Pair this with accessories and a clean outer layer.</p>
          <Link
            to="/shop?category=men-accessories"
            className="focus-ring mt-5 inline-flex rounded-lg bg-white px-5 py-3 text-sm font-black text-ink transition hover:bg-saffron"
          >
            Shop accessories
          </Link>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <SectionHeader eyebrow="Complete the category" title="Related products" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item, index) => (
              <ProductCard key={item._id} product={item} index={index} />
            ))}
          </div>
        </section>
      )}

      {recentlyViewed.length > 0 && (
        <section className="mt-14">
          <SectionHeader eyebrow="Recently viewed" title="Keep browsing" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyViewed.slice(0, 4).map((item, index) => (
              <ProductCard key={item._id} product={item} index={index} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-14">
        <SectionHeader eyebrow="Reviews" title="Customer feedback" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="grid gap-4">
            {reviews.map((review) => (
              <article key={review._id} className="rounded-lg border border-ink/10 bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-black">{review.user?.name || "Customer"}</p>
                  <Rating value={review.rating} compact />
                </div>
                <p className="mt-3 leading-7 text-ink/62">{review.comment}</p>
              </article>
            ))}
          </div>

          <form onSubmit={submitReview} className="h-fit rounded-lg border border-ink/10 bg-white p-5">
            <p className="text-lg font-black">Write a review</p>
            <label className="mt-4 block">
              <span className="text-sm font-bold text-ink/60">Rating</span>
              <select
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} stars
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-bold text-ink/60">Comment</span>
              <textarea
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                required
                rows="4"
                className="focus-ring mt-2 w-full rounded-lg border border-ink/10 p-3 font-semibold"
                placeholder="Share your experience"
              />
            </label>
            <button
              type="submit"
              className="focus-ring mt-4 w-full rounded-lg bg-pine px-5 py-3 text-sm font-black text-white transition hover:bg-ink"
            >
              Submit Review
            </button>
          </form>
        </div>
      </section>
    </PageTransition>
  );
};

export default ProductDetails;
