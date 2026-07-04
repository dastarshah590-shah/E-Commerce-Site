export const defaultShippingSetting = {
  name: "Standard shipping",
  baseRate: 12,
  freeShippingThreshold: 150,
  taxRate: 0.08,
  estimatedDays: "3-5 business days",
  isDefault: true
};

export const defaultCoupons = [
  {
    _id: "coupon-summer35",
    code: "SUMMER35",
    name: "Summer Menswear Sale",
    type: "percent",
    value: 35,
    minSubtotal: 120,
    maxDiscount: 90,
    isActive: true,
    usedCount: 0,
    usageLimit: 250,
    startsAt: "",
    endsAt: ""
  },
  {
    _id: "coupon-first15",
    code: "FIRST15",
    name: "First Order",
    type: "percent",
    value: 15,
    minSubtotal: 50,
    maxDiscount: 45,
    isActive: true,
    usedCount: 0,
    usageLimit: 500,
    startsAt: "",
    endsAt: ""
  }
];

const readStorage = (key, fallback) => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
};

export const readStoredCoupons = () => readStorage("modern-store-coupons", defaultCoupons);

export const writeStoredCoupons = (coupons) => {
  localStorage.setItem("modern-store-coupons", JSON.stringify(coupons));
};

export const readStoredShippingSetting = () =>
  readStorage("modern-store-shipping-setting", defaultShippingSetting);

export const writeStoredShippingSetting = (setting) => {
  localStorage.setItem("modern-store-shipping-setting", JSON.stringify(setting));
};

export const readStoredReturns = () => readStorage("modern-store-returns", []);

export const writeStoredReturns = (returns) => {
  localStorage.setItem("modern-store-returns", JSON.stringify(returns));
};

export const readStoredNotifications = () => readStorage("modern-store-notifications", []);

export const writeStoredNotifications = (notifications) => {
  localStorage.setItem("modern-store-notifications", JSON.stringify(notifications));
};

export const readStoredActivity = () => readStorage("modern-store-admin-activity", []);

export const writeStoredActivity = (activity) => {
  localStorage.setItem("modern-store-admin-activity", JSON.stringify(activity));
};

export const normalizeCouponCode = (code) => String(code || "").trim().toUpperCase();

export const calculateCouponDiscount = (coupon, subtotal) => {
  if (!coupon || !subtotal) return 0;
  const value = Number(coupon.value || 0);
  const rawDiscount = coupon.type === "fixed" ? value : (Number(subtotal) * value) / 100;
  const maxDiscount = Number(coupon.maxDiscount || 0);
  const limitedDiscount = maxDiscount > 0 ? Math.min(rawDiscount, maxDiscount) : rawDiscount;
  return Number(Math.min(limitedDiscount, subtotal).toFixed(2));
};

export const validateLocalCoupon = (code, subtotal, coupons = readStoredCoupons()) => {
  const normalizedCode = normalizeCouponCode(code);
  const coupon = coupons.find((item) => normalizeCouponCode(item.code) === normalizedCode);
  const now = new Date();

  if (!coupon || !coupon.isActive) {
    return { valid: false, message: "Coupon is not active." };
  }
  if (coupon.startsAt && new Date(coupon.startsAt) > now) {
    return { valid: false, message: "Coupon has not started yet." };
  }
  if (coupon.endsAt && new Date(coupon.endsAt) < now) {
    return { valid: false, message: "Coupon has expired." };
  }
  if (coupon.usageLimit && Number(coupon.usedCount || 0) >= Number(coupon.usageLimit)) {
    return { valid: false, message: "Coupon usage limit reached." };
  }
  if (Number(subtotal || 0) < Number(coupon.minSubtotal || 0)) {
    return { valid: false, message: `Minimum subtotal is ${coupon.minSubtotal}.` };
  }

  return {
    valid: true,
    message: "Coupon applied.",
    coupon,
    discount: calculateCouponDiscount(coupon, subtotal)
  };
};

export const calculateOrderTotals = (
  subtotal,
  coupon = null,
  shippingSetting = defaultShippingSetting
) => {
  const discount = calculateCouponDiscount(coupon, subtotal);
  const discountedSubtotal = Math.max(Number(subtotal || 0) - discount, 0);
  const shipping =
    discountedSubtotal === 0 || discountedSubtotal >= Number(shippingSetting.freeShippingThreshold || 0)
      ? 0
      : Number(shippingSetting.baseRate || 0);
  const tax = Number((discountedSubtotal * Number(shippingSetting.taxRate || 0)).toFixed(2));
  const total = Number((discountedSubtotal + shipping + tax).toFixed(2));

  return { discount, discountedSubtotal, shipping, tax, total };
};
