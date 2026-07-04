import { motion } from "framer-motion";
import {
  ArrowRight,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TicketPercent,
  Trash2,
  Truck,
  X
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { formatPrice } from "../components/Price";
import SectionHeader from "../components/SectionHeader";
import { useCart } from "../context/CartContext";

const trustItems = [
  { icon: Truck, label: "Free shipping over $150" },
  { icon: RotateCcw, label: "14-day returns" },
  { icon: ShieldCheck, label: "Secure checkout" }
];

const Cart = () => {
  const {
    items,
    subtotal,
    discount,
    coupon,
    shipping,
    tax,
    total,
    applyCoupon,
    removeCoupon,
    updateQuantity,
    removeItem
  } = useCart();
  const [couponInput, setCouponInput] = useState(coupon?.code || "");

  const submitCoupon = async (event) => {
    event.preventDefault();
    await applyCoupon(couponInput);
  };

  return (
    <PageTransition className="page-shell py-10">
      <SectionHeader eyebrow="Cart" title="Review your order" />

      {items.length === 0 ? (
        <div className="grid min-h-[420px] place-items-center rounded-lg border border-ink/10 bg-white p-8 text-center">
          <div>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cloud text-pine">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <h1 className="mt-5 text-2xl font-black">Your cart is empty</h1>
            <p className="mt-2 text-ink/55">Add a few essentials and come back when you are ready.</p>
            <Link
              to="/shop"
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
            >
              Start Shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="grid gap-4">
            {items.map((item, index) => (
              <motion.article
                key={item.key}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="grid gap-4 rounded-lg border border-ink/10 bg-white p-4 sm:grid-cols-[124px_1fr_auto]"
              >
                <Link to={`/products/${item.product.slug}`} className="block overflow-hidden rounded-lg bg-cloud">
                  <img
                    src={item.product.images?.[0]?.url}
                    alt={item.product.name}
                    className="aspect-square h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                </Link>
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-pine">
                    {item.product.category?.name}
                  </p>
                  <Link to={`/products/${item.product.slug}`} className="mt-1 block text-lg font-black hover:text-denim">
                    {item.product.name}
                  </Link>
                  <p className="mt-2 text-sm font-semibold text-ink/55">
                    {[item.color, item.size].filter(Boolean).join(" / ") || "Standard"}
                  </p>
                  <p className="mt-3 font-black">{formatPrice(item.product.price)}</p>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:justify-between">
                  <div className="flex h-11 items-center rounded-lg border border-ink/10 bg-cloud">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      className="focus-ring grid h-11 w-10 place-items-center"
                      aria-label="Decrease quantity"
                      title="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="grid h-11 w-10 place-items-center font-black">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      className="focus-ring grid h-11 w-10 place-items-center"
                      aria-label="Increase quantity"
                      title="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.key)}
                    className="focus-ring grid h-11 w-11 place-items-center rounded-lg border border-ink/10 text-coral transition hover:bg-coral hover:text-white"
                    aria-label="Remove item"
                    title="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>

          <aside className="h-fit rounded-lg border border-ink/10 bg-white p-5 lg:sticky lg:top-40">
            <h2 className="text-xl font-black">Order summary</h2>
            <form onSubmit={submitCoupon} className="mt-5 rounded-lg border border-ink/10 bg-cloud p-3">
              <label className="text-sm font-black text-ink/64">Coupon code</label>
              <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
                <input
                  value={couponInput}
                  onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                  placeholder="FIRST15"
                  className="focus-ring h-11 min-w-0 rounded-lg border border-ink/10 bg-white px-3 text-sm font-black"
                />
                <button
                  type="submit"
                  className="focus-ring grid h-11 w-11 place-items-center rounded-lg bg-ink text-white transition hover:bg-denim"
                  aria-label="Apply coupon"
                  title="Apply coupon"
                >
                  <TicketPercent className="h-4 w-4" />
                </button>
              </div>
              {coupon && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm font-black text-pine">
                  <span>{coupon.code} applied</span>
                  <button
                    type="button"
                    onClick={() => {
                      removeCoupon();
                      setCouponInput("");
                    }}
                    className="focus-ring grid h-7 w-7 place-items-center rounded-md text-ink/45 hover:bg-cloud hover:text-coral"
                    aria-label="Remove coupon"
                    title="Remove coupon"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </form>
            <div className="mt-5 space-y-3 text-sm font-bold text-ink/65">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-pine">
                  <span>Discount</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{shipping ? formatPrice(shipping) : "Free"}</span>
              </div>
              <div className="flex justify-between">
                <span>Estimated tax</span>
                <span>{formatPrice(tax)}</span>
              </div>
              <div className="border-t border-ink/10 pt-3 text-lg font-black text-ink">
                <div className="flex justify-between">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>
            </div>
            <Link
              to="/checkout"
              className="focus-ring mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
            >
              Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="mt-5 grid gap-2">
              {trustItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center gap-3 rounded-lg bg-cloud px-3 py-3 text-sm font-bold text-ink/62">
                    <Icon className="h-4 w-4 text-pine" />
                    {item.label}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </PageTransition>
  );
};

export default Cart;
