import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  Menu,
  PackageCheck,
  Search,
  ShoppingBag,
  User,
  X
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { categories, categoryGroups } from "../data/mockData";

const navItems = [
  { label: "Home", to: "/" },
  { label: "Shop", to: "/shop" }
];

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-black transition ${
    isActive ? "bg-pine text-white" : "text-ink/68 hover:bg-pine/10 hover:text-ink"
  }`;

const featuredCategories = categories.filter((category) => category.isFeatured);

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { count } = useCart();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/shop${query ? `?search=${encodeURIComponent(query)}` : ""}`);
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/92 backdrop-blur-xl">
      <div className="border-b border-white/10 bg-pine text-white">
        <div className="page-shell flex min-h-9 items-center justify-between gap-4 py-2 text-xs font-black uppercase tracking-[0.12em]">
          <span className="inline-flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-saffron" />
            Free shipping over $150
          </span>
          <span className="hidden text-white/68 sm:inline">Premium menswear, daily essentials, fast checkout</span>
        </div>
      </div>

      <div className="page-shell flex h-20 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3" aria-label="Modern Store home">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-ink text-lg font-black text-white">
            MS
          </span>
          <span className="hidden text-base font-black leading-tight sm:block">
            Modern
            <br />
            Store
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              {item.label}
            </NavLink>
          ))}
          {user && (
            <NavLink to="/dashboard" className={navClass}>
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <form onSubmit={submitSearch} className="hidden min-w-[280px] max-w-sm flex-1 lg:block">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search clothing, shoes, accessories"
              className="focus-ring h-11 w-full rounded-md border border-line bg-paper pl-10 pr-4 text-sm font-bold outline-none transition placeholder:text-ink/35 hover:border-pine/35"
            />
          </label>
        </form>

        <div className="flex items-center gap-2">
          <Link
            to="/wishlist"
            className="focus-ring hidden rounded-full border border-line bg-paper p-3 text-ink transition hover:border-coral hover:text-coral sm:inline-flex"
            aria-label="Wishlist"
            title="Wishlist"
          >
            <Heart className="h-5 w-5" />
          </Link>
          <Link
            to="/cart"
            className="focus-ring relative rounded-full border border-line bg-paper p-3 text-ink transition hover:border-pine hover:text-pine"
            aria-label="Cart"
            title="Cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-xs font-black text-white">
                {count}
              </span>
            )}
          </Link>
          {user ? (
            <button
              type="button"
              onClick={logout}
              className="focus-ring hidden rounded-md bg-ink px-4 py-3 text-sm font-black text-white transition hover:bg-pine md:inline-flex"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="focus-ring hidden rounded-md bg-ink px-4 py-3 text-sm font-black text-white transition hover:bg-pine md:inline-flex"
            >
              Sign In
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="focus-ring rounded-full border border-line bg-paper p-3 md:hidden"
            aria-label="Open menu"
            title="Open menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div className="hidden border-t border-line/80 bg-paper/80 md:block">
        <div className="page-shell flex h-11 items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-black text-ink/62">
            Collections
            <ChevronDown className="h-4 w-4" />
          </div>
          <nav className="flex min-w-0 flex-1 items-center justify-start gap-1 overflow-x-auto">
            {featuredCategories.map((category) => (
              <Link
                key={category._id}
                to={`/shop?category=${category.slug}`}
                className="shrink-0 rounded-md px-3 py-2 text-sm font-bold text-ink/58 transition hover:bg-cloud hover:text-ink"
              >
                {category.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-cloud md:hidden"
          >
            <div className="page-shell space-y-4 py-4">
              <form onSubmit={submitSearch}>
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search products"
                    className="focus-ring h-11 w-full rounded-md border border-line bg-paper pl-10 pr-4 text-sm font-bold outline-none"
                  />
                </label>
              </form>
              <nav className="grid gap-2">
                {[...navItems, user && { label: "Dashboard", to: "/dashboard" }, isAdmin && { label: "Admin", to: "/admin" }]
                  .filter(Boolean)
                  .map((item) => (
                    <NavLink key={item.to} to={item.to} className={navClass} onClick={() => setOpen(false)}>
                      {item.label}
                    </NavLink>
                  ))}
              </nav>
              <div className="grid max-h-[50vh] gap-4 overflow-y-auto rounded-md border border-line bg-paper p-3">
                {categoryGroups.map((group) => (
                  <div key={group.slug}>
                    <p className="px-3 text-xs font-black uppercase tracking-[0.16em] text-pine">
                      {group.name}
                    </p>
                    <div className="mt-2 grid gap-1">
                      {categories
                        .filter((category) => category.departmentSlug === group.slug)
                        .map((category) => (
                          <Link
                            key={category._id}
                            to={`/shop?category=${category.slug}`}
                            onClick={() => setOpen(false)}
                            className="rounded-md px-3 py-2 text-sm font-black text-ink/65 transition hover:bg-cloud hover:text-ink"
                          >
                            {category.name}
                          </Link>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/wishlist"
                  onClick={() => setOpen(false)}
                  className="focus-ring flex items-center justify-center gap-2 rounded-md border border-line bg-paper px-4 py-3 text-sm font-black"
                >
                  <Heart className="h-4 w-4" />
                  Wishlist
                </Link>
                <Link
                  to={user ? "/dashboard" : "/login"}
                  onClick={() => setOpen(false)}
                  className="focus-ring flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-black text-white"
                >
                  {user ? <LayoutDashboard className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  {user ? "Account" : "Sign In"}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
