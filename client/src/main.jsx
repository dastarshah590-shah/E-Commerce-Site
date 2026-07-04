import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { NotificationProvider } from "./context/NotificationContext.jsx";
import "./index.css";

const catalogVersion = "menswear-v8-production";
if (localStorage.getItem("modern-store-catalog-version") !== catalogVersion) {
  [
    "modern-store-cart",
    "modern-store-cart-coupon",
    "modern-store-categories",
    "modern-store-coupons",
    "modern-store-orders",
    "modern-store-products",
    "modern-store-returns",
    "modern-store-shipping-setting",
    "modern-store-user",
    "modern-store-token"
  ].forEach((key) => localStorage.removeItem(key));
  localStorage.setItem("modern-store-catalog-version", catalogVersion);
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  </React.StrictMode>
);
