import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Clock3,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Truck
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import SectionHeader from "../components/SectionHeader";
import { categories, products } from "../data/mockData";
import { api } from "../services/api";
import { readStoredProducts } from "../services/localCatalog";

const heroStats = [
  { value: "162+", label: "Menswear styles" },
  { value: "4.8", label: "Average rating" },
  { value: "24h", label: "Fast dispatch" }
];

const heroBannerItems = [
  "New suits just landed",
  "Tailored trousers",
  "Dress pants",
  "Sneakers",
  "Formal shoes",
  "Watches",
  "Blazers",
  "Heavyweight tees",
  "Premium hoodies",
  "Daily accessories",
  "Free shipping over $150"
];

const heroCoverImage =
  "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1900&q=88";

const servicePromises = [
  {
    icon: Truck,
    title: "Fast delivery",
    text: "Free shipping on qualifying orders with clear fulfillment status."
  },
  {
    icon: RotateCcw,
    title: "Simple returns",
    text: "Customer-friendly returns keep the buying experience confident."
  },
  {
    icon: ShieldCheck,
    title: "Protected checkout",
    text: "Account, cart, wishlist, and order flows stay secure end to end."
  },
  {
    icon: PackageCheck,
    title: "Order tracking",
    text: "Customers can follow order progress from checkout to delivery."
  }
];

const edits = [
  {
    title: "Clean base layers",
    text: "Heavyweight tees, polos, and Oxford shirts built for repeat wear.",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85",
    to: "/shop?category=t-shirts"
  },
  {
    title: "Weekend layers",
    text: "Fleece, overshirts, and jackets with enough structure for daily rotation.",
    image: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&q=85",
    to: "/shop?category=sweatshirts"
  },
  {
    title: "Daily carry",
    text: "Caps, belts, bags, watches, wallets, sunglasses, and tech accessories.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85",
    to: "/shop?category=watches"
  },
  {
    title: "Tailored finish",
    text: "Trousers, dress pants, blazers, and suits for workdays and occasions.",
    image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=85",
    to: "/shop?category=suits"
  }
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 }
};

const Home = () => {
  const fallbackProducts = useMemo(() => readStoredProducts(products), []);
  const activeFallbackProducts = useMemo(
    () => fallbackProducts.filter((product) => (product.status || "active") === "active"),
    [fallbackProducts]
  );
  const [featured, setFeatured] = useState(activeFallbackProducts.filter((product) => product.featured));

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const response = await api.get("/products/featured");
        setFeatured(response.data);
      } catch {
        setFeatured(activeFallbackProducts.filter((product) => product.featured));
      }
    };

    loadFeatured();
  }, [activeFallbackProducts]);

  const heroProduct = useMemo(
    () =>
      featured.find((product) => product.slug === "tailored-navy-blazer") ||
      featured.find((product) => product.slug === "classic-two-piece-suit") ||
      featured[0] ||
      activeFallbackProducts[0],
    [activeFallbackProducts, featured]
  );
  const featuredCategories = useMemo(
    () => categories.filter((category) => category.isFeatured),
    []
  );

  return (
    <PageTransition>
      <section className="relative isolate overflow-hidden bg-ink text-white">
        <motion.div
          className="absolute inset-0"
          animate={{ scale: [1, 1.04, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        >
          <img
            src={heroCoverImage}
            alt="Classic tailored menswear"
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/76 to-ink/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-pine/25" />

        <div className="page-shell relative grid min-h-[calc(100vh-145px)] content-end gap-10 pb-14 pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            transition={{ duration: 0.6, ease: "easeOut" }}
          className="max-w-3xl"
        >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-black backdrop-blur">
              <BadgeCheck className="h-4 w-4 text-saffron" />
              Classic menswear edit
            </span>
            <h1 className="mt-6 text-5xl font-black leading-[0.98] tracking-normal sm:text-6xl lg:text-7xl">
              Modern Store
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80">
              Timeless tailoring, clean daily layers, and polished accessories made for quick shopping
              without losing the premium classic feel.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="focus-ring inline-flex items-center gap-2 rounded-md bg-paper px-5 py-3 text-sm font-black text-ink transition hover:bg-saffron"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={`/products/${heroProduct.slug}`}
                className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/30 px-5 py-3 text-sm font-black text-white transition hover:bg-white/15"
              >
                View Featured
              </Link>
            </div>

            <div className="mt-12 grid max-w-2xl grid-cols-3 gap-3 border-t border-white/15 pt-6">
              {heroStats.map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-black text-white sm:text-3xl">{stat.value}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-white/55">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 34 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: "easeOut" }}
            className="hidden justify-end lg:flex"
          >
            <Link
              to={`/products/${heroProduct.slug}`}
              className="group w-full max-w-sm overflow-hidden rounded-md border border-white/20 bg-white/10 shadow-soft backdrop-blur"
            >
              <div className="relative aspect-[4/5] overflow-hidden">
                <img
                  src={heroProduct.images?.[0]?.url}
                  alt={heroProduct.images?.[0]?.alt || heroProduct.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-saffron">
                    Featured drop
                  </p>
                  <p className="mt-2 text-2xl font-black">{heroProduct.name}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-white/80">
                    Shop now
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: "easeOut" }}
            className="col-span-full min-w-0 max-w-full overflow-hidden rounded-md border border-white/15 bg-white/10 py-3 backdrop-blur"
          >
            <motion.div
              className="flex w-max items-center gap-3 will-change-transform"
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            >
              {[...heroBannerItems, ...heroBannerItems].map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="inline-flex shrink-0 items-center gap-3 px-3 text-sm font-black uppercase tracking-[0.16em] text-white/82"
                >
                  <span className="h-2 w-2 rounded-full bg-saffron" />
                  {item}
                </span>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="bg-cloud py-12">
        <div className="page-shell">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {featuredCategories.map((category, index) => (
              <motion.div
                key={category._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: index * 0.05 }}
              >
                <Link
                  to={`/shop?category=${category.slug}`}
                  className="group relative block h-56 overflow-hidden rounded-md border border-line/70 bg-ink shadow-sm"
                >
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full object-cover opacity-78 transition duration-700 group-hover:scale-[1.07] group-hover:opacity-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/78 via-ink/16 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="text-lg font-black">{category.name}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-white/72">{category.description}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-16">
        <SectionHeader
          eyebrow="Featured"
          title="Best-selling pieces for a sharper daily rotation"
          action={
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm font-black text-denim transition hover:text-ink"
            >
              Browse all
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.slice(0, 8).map((product, index) => (
            <ProductCard key={product._id} product={product} index={index} />
          ))}
        </div>
      </section>

      <section className="bg-paper py-16">
        <div className="page-shell">
          <SectionHeader eyebrow="Shop the edit" title="Built around real menswear moments" />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {edits.map((edit, index) => (
              <motion.article
                key={edit.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: index * 0.08 }}
                className="group overflow-hidden rounded-md border border-line/90 bg-cloud shadow-sm transition hover:shadow-soft"
              >
                <Link to={edit.to} className="block">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={edit.image}
                      alt={edit.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xl font-black">{edit.title}</p>
                    <p className="mt-2 leading-7 text-ink/60">{edit.text}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-pine">
                      Explore edit
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell py-16">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-sm font-black uppercase tracking-[0.18em] text-coral">Store experience</p>
            <h2 className="mt-3 text-3xl font-black tracking-normal sm:text-4xl">
              Fast browsing, confident product choices, and smooth checkout on every screen.
            </h2>
            <p className="mt-4 leading-8 text-ink/62">
              The storefront supports category browsing, search, filters, wishlist, cart persistence,
              customer reviews, checkout, customer dashboard, and a separate admin operation area.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {["Search + filters", "Wishlist", "Order history", "Admin managed"].map((label) => (
                <span key={label} className="rounded-md border border-line bg-paper px-4 py-3 text-sm font-black">
                  {label}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {servicePromises.map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="rounded-md border border-line/90 bg-paper p-5 shadow-sm transition hover:shadow-soft">
                  <span className="grid h-12 w-12 place-items-center rounded-md bg-cloud text-pine">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="mt-5 text-lg font-black">{item.title}</p>
                  <p className="mt-2 leading-7 text-ink/58">{item.text}</p>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      <section className="bg-pine py-14 text-white">
        <div className="page-shell flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-[0.18em] text-saffron">
              <Clock3 className="h-4 w-4" />
              New drop is live
            </p>
            <h2 className="mt-3 text-3xl font-black tracking-normal sm:text-4xl">
              Build a full outfit in under five minutes.
            </h2>
          </div>
          <Link
            to="/shop"
            className="focus-ring inline-flex w-fit items-center gap-2 rounded-md bg-paper px-5 py-3 text-sm font-black text-ink transition hover:bg-saffron"
          >
            Start shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PageTransition>
  );
};

export default Home;
