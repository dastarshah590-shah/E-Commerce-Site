import { Instagram, Mail, MapPin, RotateCcw, ShieldCheck, Truck, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { categories, categoryGroups } from "../data/mockData";

const serviceItems = [
  { icon: Truck, title: "Fast shipping", text: "Free delivery over $150" },
  { icon: RotateCcw, title: "Easy returns", text: "14-day return window" },
  { icon: ShieldCheck, title: "Secure checkout", text: "Protected accounts and orders" }
];

const scrollToPageTop = () => {
  if (typeof window === "undefined") return;

  window.setTimeout(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, 0);
};

const Footer = () => (
  <footer className="mt-20 border-t border-ink/10 bg-white">
    <div className="page-shell grid gap-4 py-8 md:grid-cols-3">
      {serviceItems.map((item) => {
        const Icon = item.icon;

        return (
          <div key={item.title} className="flex items-center gap-4 rounded-lg border border-ink/10 p-4">
            <span className="grid h-11 w-11 place-items-center rounded-lg bg-cloud text-pine">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-black">{item.title}</p>
              <p className="text-sm text-ink/55">{item.text}</p>
            </div>
          </div>
        );
      })}
    </div>

    <div className="border-t border-ink/10">
      <div className="page-shell grid gap-8 py-10 lg:grid-cols-[1fr_1.4fr_0.7fr]">
        <div>
          <Link to="/" onClick={scrollToPageTop} className="text-xl font-black">
            Modern Store
          </Link>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink/60">
            Premium menswear essentials built around clean fits, dependable fabric, and a checkout
            flow that stays quick on every screen.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-bold text-ink/60">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              United States
            </span>
            <span className="inline-flex items-center gap-2">
              <Mail className="h-4 w-4" />
              support@modernstore.dev
            </span>
          </div>
        </div>

        <div>
          <p className="font-black">Collections</p>
          <div className="mt-3 grid gap-5 sm:grid-cols-3">
            {categoryGroups.map((group) => (
              <div key={group.slug}>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-pine">{group.name}</p>
                <div className="mt-2 grid gap-1.5 text-sm font-bold text-ink/58">
                  {categories
                    .filter((category) => category.departmentSlug === group.slug)
                    .slice(0, 10)
                    .map((category) => (
                      <Link
                        key={category._id}
                        to={`/shop?category=${category.slug}`}
                        onClick={scrollToPageTop}
                        className="hover:text-ink"
                      >
                        {category.name}
                      </Link>
                    ))}
                  <Link to="/shop" onClick={scrollToPageTop} className="text-denim hover:text-ink">
                    View all
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="font-black">Store</p>
          <div className="mt-3 grid gap-2 text-sm font-bold text-ink/58">
            <Link to="/shop" onClick={scrollToPageTop} className="hover:text-ink">
              Shop all
            </Link>
            <Link to="/wishlist" onClick={scrollToPageTop} className="hover:text-ink">
              Wishlist
            </Link>
            <Link to="/cart" onClick={scrollToPageTop} className="hover:text-ink">
              Cart
            </Link>
            <Link to="/policies/shipping" onClick={scrollToPageTop} className="hover:text-ink">
              Shipping policy
            </Link>
            <Link to="/policies/returns" onClick={scrollToPageTop} className="hover:text-ink">
              Returns policy
            </Link>
            <Link to="/policies/privacy" onClick={scrollToPageTop} className="hover:text-ink">
              Privacy policy
            </Link>
            <span className="inline-flex items-center gap-2 pt-2 text-ink/50">
              <WalletCards className="h-4 w-4" />
              COD, bank transfer, and card-ready
            </span>
            <span className="inline-flex items-center gap-2 text-ink/50">
              <Instagram className="h-4 w-4" />
              @modernstore
            </span>
          </div>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
