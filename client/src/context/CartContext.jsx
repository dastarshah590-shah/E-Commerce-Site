import { createContext, useCallback, useContext, useState } from "react";
import { useNotifications } from "./NotificationContext";
import { api } from "../services/api";
import {
  calculateOrderTotals,
  defaultShippingSetting,
  readStoredShippingSetting,
  validateLocalCoupon
} from "../services/commerce";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { notify } = useNotifications();
  const [items, setItems] = useState(() => {
    const stored = localStorage.getItem("modern-store-cart");
    return stored ? JSON.parse(stored) : [];
  });
  const [coupon, setCoupon] = useState(() => {
    const stored = localStorage.getItem("modern-store-cart-coupon");
    return stored ? JSON.parse(stored) : null;
  });
  const [shippingSetting, setShippingSettingState] = useState(() => readStoredShippingSetting());

  const saveItems = (nextItems) => {
    setItems(nextItems);
    localStorage.setItem("modern-store-cart", JSON.stringify(nextItems));
  };

  const addToCart = (product, quantity = 1, options = {}) => {
    const key = `${product._id}-${options.size || "standard"}-${options.color || "default"}`;
    const current = items.find((item) => item.key === key);
    const nextItems = current
      ? items.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + Number(quantity) } : item
        )
      : [
          ...items,
          {
            key,
            product,
            quantity: Number(quantity),
            size: options.size,
            color: options.color
          }
        ];

    saveItems(nextItems);
    notify("Added to cart.", "success");
  };

  const updateQuantity = (key, quantity) => {
    const nextQuantity = Math.max(Number(quantity), 1);
    saveItems(items.map((item) => (item.key === key ? { ...item, quantity: nextQuantity } : item)));
  };

  const removeItem = (key) => {
    saveItems(items.filter((item) => item.key !== key));
    notify("Item removed from cart.", "info");
  };

  const clearCart = () => {
    saveItems([]);
    removeCoupon();
  };

  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const totals = calculateOrderTotals(subtotal, coupon, shippingSetting || defaultShippingSetting);
  const discount = totals.discount;
  const discountedSubtotal = totals.discountedSubtotal;
  const shipping = totals.shipping;
  const tax = totals.tax;
  const total = totals.total;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  const saveCoupon = (nextCoupon) => {
    setCoupon(nextCoupon);
    if (nextCoupon) {
      localStorage.setItem("modern-store-cart-coupon", JSON.stringify(nextCoupon));
    } else {
      localStorage.removeItem("modern-store-cart-coupon");
    }
  };

  const applyCoupon = async (code) => {
    if (!code) {
      notify("Enter a coupon code.", "info");
      return null;
    }

    try {
      const response = await api.post("/coupons/validate", { code, subtotal });
      saveCoupon(response.data.coupon);
      notify(response.data.message || "Coupon applied.", "success");
      return response.data;
    } catch {
      const validation = validateLocalCoupon(code, subtotal);

      if (!validation.valid) {
        notify(validation.message, "error");
        return null;
      }

      saveCoupon(validation.coupon);
      notify(validation.message, "success");
      return validation;
    }
  };

  const removeCoupon = () => {
    saveCoupon(null);
  };

  const setShippingSetting = useCallback((nextSetting) => {
    setShippingSettingState(nextSetting);
  }, []);

  const value = {
    items,
    count,
    subtotal,
    discount,
    discountedSubtotal,
    coupon,
    shippingSetting,
    shipping,
    tax,
    total,
    addToCart,
    applyCoupon,
    removeCoupon,
    setShippingSetting,
    updateQuantity,
    removeItem,
    clearCart
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
