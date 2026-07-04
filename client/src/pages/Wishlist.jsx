import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import ProductCard from "../components/ProductCard";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";

const Wishlist = () => {
  const { user } = useAuth();
  const wishlist = user?.wishlist || [];

  return (
    <PageTransition className="page-shell py-10">
      <SectionHeader eyebrow="Wishlist" title="Saved products" />
      {wishlist.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.map((product, index) => (
            <ProductCard key={product._id || product} product={product} index={index} />
          ))}
        </div>
      ) : (
        <div className="grid min-h-[420px] place-items-center rounded-lg border border-ink/10 bg-white p-8 text-center">
          <div>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cloud text-coral">
              <Heart className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-black">No saved products yet</h1>
            <p className="mt-2 text-ink/55">Use the heart button on product cards to build your shortlist.</p>
            <Link
              to="/shop"
              className="focus-ring mt-6 inline-flex rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
            >
              Browse Products
            </Link>
          </div>
        </div>
      )}
    </PageTransition>
  );
};

export default Wishlist;
