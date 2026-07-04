import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { CreditCard, LockKeyhole, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { formatPrice } from "../components/Price";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useNotifications } from "../context/NotificationContext";
import { api } from "../services/api";
import { readStoredShippingSetting, writeStoredShippingSetting } from "../services/commerce";

const paymentMethods = ["Cash on Delivery", "Bank Transfer", "Card"];

const StripeCardElement = ({ onConfirmReady }) => {
  const stripe = useStripe();
  const elements = useElements();

  useEffect(() => {
    onConfirmReady(async () => {
      if (!stripe || !elements) {
        const error = new Error("Card payment form is not ready yet.");
        error.cardPayment = true;
        throw error;
      }

      const result = await stripe.confirmPayment({
        elements,
        redirect: "if_required",
        confirmParams: {
          return_url: `${window.location.origin}/dashboard`
        }
      });

      if (result.error) {
        const error = new Error(result.error.message || "Card payment could not be confirmed.");
        error.cardPayment = true;
        throw error;
      }

      return result.paymentIntent;
    });

    return () => onConfirmReady(null);
  }, [elements, onConfirmReady, stripe]);

  return (
    <div className="mt-4 rounded-lg border border-denim/20 bg-white p-4">
      <PaymentElement options={{ layout: "tabs" }} />
    </div>
  );
};

const Checkout = () => {
  const { user } = useAuth();
  const {
    items,
    subtotal,
    discount,
    coupon,
    shipping,
    tax,
    total,
    shippingSetting,
    setShippingSetting,
    clearCart
  } = useCart();
  const { notify } = useNotifications();
  const navigate = useNavigate();
  const confirmCardPaymentRef = useRef(null);
  const [form, setForm] = useState({
    fullName: user?.name || "",
    email: user?.email || "",
    phone: "",
    street: "",
    city: "",
    postalCode: "",
    country: "United States",
    paymentMethod: "Cash on Delivery"
  });
  const [placing, setPlacing] = useState(false);
  const [paymentIntent, setPaymentIntent] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState({
    stripePublishableKey: "",
    stripeEnabled: false,
    supportedMethods: paymentMethods
  });
  const [preparingPayment, setPreparingPayment] = useState(false);
  const stripePromise = useMemo(
    () =>
      paymentConfig.stripeEnabled && paymentConfig.stripePublishableKey
        ? loadStripe(paymentConfig.stripePublishableKey)
        : null,
    [paymentConfig.stripeEnabled, paymentConfig.stripePublishableKey]
  );
  const setCardConfirmHandler = useCallback((handler) => {
    confirmCardPaymentRef.current = handler;
  }, []);

  useEffect(() => {
    const loadCheckoutSettings = async () => {
      try {
        const [shippingResponse, paymentResponse] = await Promise.all([
          api.get("/settings/shipping"),
          api.get("/payments/config")
        ]);
        setShippingSetting(shippingResponse.data);
        writeStoredShippingSetting(shippingResponse.data);
        setPaymentConfig(paymentResponse.data);
      } catch {
        setShippingSetting(readStoredShippingSetting());
      }
    };

    loadCheckoutSettings();
  }, [setShippingSetting]);

  useEffect(() => {
    let cancelled = false;

    const prepareStripePayment = async () => {
      if (form.paymentMethod !== "Card" || !paymentConfig.stripeEnabled || !total) {
        setPaymentIntent(null);
        return;
      }

      setPreparingPayment(true);
      try {
        const response = await api.post("/payments/intent", { amount: total });
        if (!cancelled) {
          setPaymentIntent(response.data);
        }
      } catch {
        if (!cancelled) {
          setPaymentIntent(null);
          notify("Card payment could not be prepared. Check Stripe settings.", "error");
        }
      } finally {
        if (!cancelled) {
          setPreparingPayment(false);
        }
      }
    };

    prepareStripePayment();

    return () => {
      cancelled = true;
    };
  }, [form.paymentMethod, notify, paymentConfig.stripeEnabled, total]);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setPlacing(true);
    let orderCompleted = false;

    const orderPayload = {
      items: items.map((item) => ({
        product: item.product._id,
        productId: item.product._id,
        quantity: item.quantity,
        size: item.size,
        color: item.color
      })),
      shippingAddress: {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        street: form.street,
        city: form.city,
        postalCode: form.postalCode,
        country: form.country
      },
      paymentMethod: form.paymentMethod,
      couponCode: coupon?.code
    };

    try {
      let preparedPayment = paymentIntent;
      let confirmedPayment = null;

      if (form.paymentMethod === "Card" && paymentConfig.stripeEnabled) {
        if (!confirmCardPaymentRef.current || !paymentIntent?.clientSecret) {
          const error = new Error("Card payment form is still loading.");
          error.cardPayment = true;
          throw error;
        }

        confirmedPayment = await confirmCardPaymentRef.current();
      } else if (form.paymentMethod === "Card") {
        const paymentResponse = await api.post("/payments/intent", { amount: total });
        preparedPayment = paymentResponse.data;
        setPaymentIntent(paymentResponse.data);
      }

      const response = await api.post("/orders", orderPayload);
      const savedOrder =
        confirmedPayment?.status === "succeeded"
          ? (await api.patch(`/orders/${response.data._id}/pay`, {
              provider: "Stripe",
              transactionId: confirmedPayment.id
            })).data
          : response.data;
      const existing = JSON.parse(localStorage.getItem("modern-store-orders") || "[]");
      localStorage.setItem("modern-store-orders", JSON.stringify([savedOrder, ...existing]));
      orderCompleted = true;
      notify(
        preparedPayment?.provider === "demo" ? "Order placed with demo card intent." : "Order placed successfully.",
        "success"
      );
    } catch (error) {
      if (error.cardPayment) {
        notify(error.message, "error");
        setPlacing(false);
        return;
      }

      const createdAt = new Date().toISOString();
      const localOrder = {
        _id: `local-order-${Date.now()}`,
        orderNumber: `MS-${Date.now().toString().slice(-6)}`,
        invoiceNumber: `INV-MS-${Date.now().toString().slice(-6)}`,
        createdAt,
        updatedAt: createdAt,
        status: "pending",
        returnStatus: "none",
        isPaid: false,
        paymentMethod: form.paymentMethod,
        couponCode: coupon?.code,
        discountPrice: discount,
        itemsPrice: subtotal,
        shippingPrice: shipping,
        taxPrice: tax,
        totalPrice: total,
        shippingAddress: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          street: form.street,
          city: form.city,
          postalCode: form.postalCode,
          country: form.country
        },
        statusHistory: [
          {
            status: "pending",
            note: "Order received",
            changedAt: createdAt
          }
        ],
        items: items.map((item) => ({
          product: item.product._id,
          name: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
          costPrice: item.product.costPrice || Math.round(Number(item.product.price || 0) * 0.58),
          size: item.size,
          color: item.color,
          image: item.product.images?.[0]?.url
        }))
      };
      const existing = JSON.parse(localStorage.getItem("modern-store-orders") || "[]");
      localStorage.setItem("modern-store-orders", JSON.stringify([localOrder, ...existing]));
      orderCompleted = true;
      notify("Order placed successfully.", "success");
    } finally {
      setPlacing(false);
      if (orderCompleted) {
        clearCart();
        navigate("/dashboard");
      }
    }
  };

  if (items.length === 0) {
    return (
      <PageTransition className="page-shell grid min-h-[60vh] place-items-center py-10">
        <div className="rounded-lg border border-ink/10 bg-white p-8 text-center">
          <PackageCheck className="mx-auto h-12 w-12 text-pine" />
          <h1 className="mt-4 text-2xl font-black">No items to checkout</h1>
          <Link
            to="/shop"
            className="focus-ring mt-5 inline-flex rounded-lg bg-ink px-5 py-3 text-sm font-black text-white"
          >
            Shop Products
          </Link>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="page-shell py-10">
      <SectionHeader eyebrow="Checkout" title="Shipping and payment" />
      <form onSubmit={placeOrder} className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-ink/10 bg-white p-5 sm:p-6">
          <div className="mb-6 grid gap-3 sm:grid-cols-3">
            {[
              { icon: LockKeyhole, text: "Secure order" },
              { icon: Truck, text: "Tracked delivery" },
              { icon: ShieldCheck, text: "Protected account" }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-2 rounded-lg bg-cloud px-3 py-3 text-sm font-black text-ink/64">
                  <Icon className="h-4 w-4 text-pine" />
                  {item.text}
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["fullName", "Full name"],
              ["email", "Email"],
              ["phone", "Phone"],
              ["street", "Street address"],
              ["city", "City"],
              ["postalCode", "Postal code"],
              ["country", "Country"]
            ].map(([name, label]) => (
              <label key={name} className={name === "street" ? "sm:col-span-2" : ""}>
                <span className="text-sm font-bold text-ink/60">{label}</span>
                <input
                  name={name}
                  value={form[name]}
                  onChange={updateField}
                  required
                  className="focus-ring mt-2 h-12 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                />
              </label>
            ))}
          </div>

          <div className="mt-6 rounded-lg border border-ink/10 bg-cloud p-4">
            <div className="flex items-center gap-2 font-black">
              <CreditCard className="h-5 w-5 text-denim" />
              Payment method
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {paymentMethods.map((method) => (
                <label
                  key={method}
                  className={`flex items-center gap-3 rounded-lg border px-4 py-3 font-bold ${
                    form.paymentMethod === method ? "border-ink bg-white" : "border-ink/10 bg-white/70"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={form.paymentMethod === method}
                    onChange={updateField}
                    className="accent-pine"
                  />
                  {method}
                </label>
              ))}
            </div>
            {form.paymentMethod === "Card" && (
              <div className="mt-4 rounded-lg border border-denim/20 bg-white p-4 text-sm font-bold text-ink/60">
                <p className="font-black text-denim">Card payment ready</p>
                <p className="mt-1">
                  {paymentConfig.stripeEnabled
                    ? "Enter card details below. Stripe confirms the payment before the order is marked paid."
                    : "Demo checkout creates a safe local payment intent. Add Stripe keys for live card charging."}
                </p>
              </div>
            )}
            {form.paymentMethod === "Card" && paymentConfig.stripeEnabled && (
              <>
                {preparingPayment && (
                  <div className="mt-4 rounded-lg border border-ink/10 bg-white p-4 text-sm font-black text-ink/55">
                    Preparing secure card form...
                  </div>
                )}
                {!preparingPayment && stripePromise && paymentIntent?.clientSecret && (
                  <Elements
                    key={paymentIntent.clientSecret}
                    stripe={stripePromise}
                    options={{
                      clientSecret: paymentIntent.clientSecret,
                      appearance: { theme: "stripe" }
                    }}
                  >
                    <StripeCardElement onConfirmReady={setCardConfirmHandler} />
                  </Elements>
                )}
              </>
            )}
          </div>
        </section>

        <aside className="h-fit rounded-lg border border-ink/10 bg-white p-5 lg:sticky lg:top-40">
          <h2 className="text-xl font-black">Order summary</h2>
          <div className="mt-5 grid gap-3">
            {items.map((item) => (
              <div key={item.key} className="flex justify-between gap-4 text-sm font-bold text-ink/65">
                <span>
                  {item.product.name} x {item.quantity}
                </span>
                <span>{formatPrice(item.product.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-3 border-t border-ink/10 pt-4 text-sm font-bold text-ink/65">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-pine">
                <span>Discount {coupon?.code ? `(${coupon.code})` : ""}</span>
                <span>-{formatPrice(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span>{shipping ? formatPrice(shipping) : "Free"}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>{shippingSetting?.estimatedDays || "3-5 business days"}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatPrice(tax)}</span>
            </div>
            <div className="flex justify-between pt-3 text-lg font-black text-ink">
              <span>Total</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={placing}
            className="focus-ring mt-6 w-full rounded-lg bg-pine px-5 py-3 text-sm font-black text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            {placing ? "Placing Order..." : "Place Order"}
          </button>
        </aside>
      </form>
    </PageTransition>
  );
};

export default Checkout;
