import { motion } from "framer-motion";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import { categories, categoryGroups, products } from "../data/mockData";
import { api } from "../services/api";
import { readStoredProducts } from "../services/localCatalog";

const sortProducts = (items, sort) => {
  const list = [...items];

  if (sort === "priceAsc") return list.sort((a, b) => a.price - b.price);
  if (sort === "priceDesc") return list.sort((a, b) => b.price - a.price);
  if (sort === "rating") return list.sort((a, b) => b.rating - a.rating);
  if (sort === "popular") return list.sort((a, b) => b.numReviews - a.numReviews);

  return list;
};

const featuredCategories = categories.filter((category) => category.isFeatured);

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const fallbackProducts = useMemo(() => readStoredProducts(products), []);
  const catalogMaxPrice = useMemo(
    () => Math.ceil(Math.max(...fallbackProducts.map((product) => product.price), 400) / 50) * 50,
    [fallbackProducts]
  );
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [sort, setSort] = useState("newest");
  const [maxPrice, setMaxPrice] = useState(catalogMaxPrice);
  const [catalog, setCatalog] = useState(fallbackProducts.filter((product) => (product.status || "active") === "active"));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const nextSearch = searchParams.get("search") || "";
    const nextCategory = searchParams.get("category") || "all";

    setSearch((current) => (current === nextSearch ? current : nextSearch));
    setCategory((current) => (current === nextCategory ? current : nextCategory));
  }, [searchParams]);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (category !== "all") params.category = category;
    setSearchParams(params, { replace: true });
  }, [search, category, setSearchParams]);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const response = await api.get("/products", {
          params: {
            search,
            category,
            maxPrice,
            sort,
            limit: 200
          }
        });
        setCatalog(response.data.products);
      } catch {
        const filtered = fallbackProducts.filter((product) => {
          const matchesSearch =
            !search ||
            [product.name, product.description, product.brand, product.tags?.join(" ")]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase());
          const matchesCategory = category === "all" || product.category.slug === category;
          const matchesPrice = product.price <= maxPrice;
          const isActive = (product.status || "active") === "active";

          return isActive && matchesSearch && matchesCategory && matchesPrice;
        });

        setCatalog(sortProducts(filtered, sort));
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [search, category, sort, maxPrice, fallbackProducts]);

  const activeCategory = useMemo(
    () => categories.find((item) => item.slug === category),
    [category]
  );

  const catalogMeta = useMemo(() => {
    const prices = catalog.map((product) => product.price);
    return {
      inStock: catalog.filter((product) => product.countInStock > 0).length,
      lowPrice: prices.length ? Math.min(...prices) : 0,
      highPrice: prices.length ? Math.max(...prices) : 0
    };
  }, [catalog]);

  const hasFilters = Boolean(search) || category !== "all" || sort !== "newest" || maxPrice < catalogMaxPrice;

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
    setSort("newest");
    setMaxPrice(catalogMaxPrice);
  };

  return (
    <PageTransition>
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0">
          <img
            src={activeCategory?.image || "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1800&q=85"}
            alt={activeCategory?.name || "Menswear collection"}
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/82 to-pine/58" />
        </div>
        <div className="page-shell relative grid min-h-[300px] content-end py-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-3xl"
          >
            <p className="text-sm font-black uppercase tracking-[0.18em] text-saffron">Menswear catalog</p>
            <h1 className="mt-3 text-4xl font-black tracking-normal sm:text-5xl">
              {activeCategory ? activeCategory.name : "Shop all essentials"}
            </h1>
            <p className="mt-4 max-w-2xl leading-8 text-white/72">
              Filter by collection, price, search intent, and customer response to find the right
              piece quickly.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="border-b border-line bg-paper">
        <div className="page-shell flex gap-2 overflow-x-auto py-4">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`focus-ring shrink-0 rounded-lg px-4 py-2 text-sm font-black transition ${
              category === "all" ? "bg-pine text-white" : "bg-cloud text-ink/62 hover:text-ink"
            }`}
          >
            All
          </button>
          {featuredCategories.map((item) => (
            <button
              key={item._id}
              type="button"
              onClick={() => setCategory(item.slug)}
              className={`focus-ring shrink-0 rounded-lg px-4 py-2 text-sm font-black transition ${
                category === item.slug ? "bg-pine text-white" : "bg-cloud text-ink/62 hover:text-ink"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </section>

      <section className="page-shell py-10">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.18em] text-pine">Results</p>
            <h2 className="mt-2 text-3xl font-black tracking-normal">
              {catalog.length} product{catalog.length === 1 ? "" : "s"} found
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 text-sm font-black text-ink/58">
            <span className="rounded-md bg-paper px-4 py-2">{catalogMeta.inStock} in stock</span>
            <span className="rounded-md bg-paper px-4 py-2">
              ${catalogMeta.lowPrice} - ${catalogMeta.highPrice}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="focus-ring inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-white"
              >
                <X className="h-4 w-4" />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <aside className="glass-panel h-fit rounded-md p-5 lg:sticky lg:top-40">
            <div className="flex items-center gap-2 text-lg font-black">
              <SlidersHorizontal className="h-5 w-5 text-pine" />
              Filters
            </div>
            <label className="mt-5 block">
              <span className="text-sm font-bold text-ink/65">Search</span>
              <span className="relative mt-2 block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="focus-ring h-11 w-full rounded-md border border-line bg-paper pl-10 pr-3 font-bold"
                  placeholder="Product, brand, tag"
                />
              </span>
            </label>

            <label className="mt-5 block">
              <span className="text-sm font-bold text-ink/65">Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="focus-ring mt-2 h-11 w-full rounded-md border border-line bg-paper px-3 font-bold"
              >
                <option value="all">All categories</option>
                {categoryGroups.map((group) => (
                  <optgroup key={group.slug} label={group.name}>
                    {categories
                      .filter((item) => item.departmentSlug === group.slug)
                      .map((item) => (
                        <option key={item._id} value={item.slug}>
                          {item.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="mt-5 block">
              <span className="flex items-center justify-between text-sm font-bold text-ink/65">
                Max price
                <span>${maxPrice}</span>
              </span>
              <input
                type="range"
                min="25"
                max={catalogMaxPrice}
                step="5"
                value={maxPrice}
                onChange={(event) => setMaxPrice(Number(event.target.value))}
                className="mt-3 w-full accent-pine"
              />
            </label>

            <label className="mt-5 block">
              <span className="text-sm font-bold text-ink/65">Sort</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="focus-ring mt-2 h-11 w-full rounded-md border border-line bg-paper px-3 font-bold"
              >
                <option value="newest">Newest</option>
                <option value="popular">Most reviewed</option>
                <option value="rating">Top rated</option>
                <option value="priceAsc">Price: low to high</option>
                <option value="priceDesc">Price: high to low</option>
              </select>
            </label>

            <div className="mt-6 rounded-md border border-line bg-paper p-4">
              <p className="font-black">Quick path</p>
              <p className="mt-1 text-sm leading-6 text-ink/58">
                Build a complete outfit with clothing, footwear, accessories, bags, and tech add-ons.
              </p>
            </div>
          </aside>

          <div>
            {loading ? (
              <div className="grid min-h-[420px] place-items-center rounded-md border border-line bg-paper">
                <div className="h-12 w-12 animate-spin rounded-full border-2 border-ink border-t-transparent" />
              </div>
            ) : catalog.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {catalog.map((product, index) => (
                  <ProductCard key={product._id} product={product} index={index} />
                ))}
              </div>
            ) : (
              <div className="grid min-h-[420px] place-items-center rounded-md border border-line bg-paper p-8 text-center">
                <div>
                  <p className="text-2xl font-black">No products found</p>
                  <p className="mt-2 text-ink/55">Try a different category, search term, or price range.</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="focus-ring mt-6 inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-black text-white"
                  >
                    Clear filters
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 rounded-md bg-pine p-6 text-white shadow-soft sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-saffron">Need a complete cart?</p>
              <h2 className="mt-2 text-2xl font-black">Start with clothing, add footwear, finish with accessories and bags.</h2>
            </div>
            <Link
              to="/cart"
              className="focus-ring inline-flex w-fit items-center gap-2 rounded-md bg-paper px-5 py-3 text-sm font-black text-ink transition hover:bg-saffron"
            >
              Review cart
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
};

export default Shop;
