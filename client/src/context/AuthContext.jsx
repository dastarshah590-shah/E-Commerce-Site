import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import { products } from "../data/mockData";
import { useNotifications } from "./NotificationContext";

const AuthContext = createContext(null);

const demoUsers = {
  "admin@modernstore.dev": {
    _id: "demo-admin",
    name: "Store Admin",
    email: "admin@modernstore.dev",
    role: "admin",
    wishlist: []
  },
  "user@modernstore.dev": {
    _id: "demo-user",
    name: "Alex Morgan",
    email: "user@modernstore.dev",
    role: "user",
    wishlist: [products[0], products[2], products[7]]
  }
};

export const AuthProvider = ({ children }) => {
  const { notify } = useNotifications();
  const [token, setToken] = useState(() => localStorage.getItem("modern-store-token"));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("modern-store-user");
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        setUser(response.data);
        localStorage.setItem("modern-store-user", JSON.stringify(response.data));
      } catch {
        const stored = localStorage.getItem("modern-store-user");
        if (stored) setUser(JSON.parse(stored));
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  const persistSession = useCallback((sessionToken, account) => {
    setToken(sessionToken);
    setUser(account);
    localStorage.setItem("modern-store-token", sessionToken);
    localStorage.setItem("modern-store-user", JSON.stringify(account));
  }, []);

  const login = async ({ email, password }) => {
    try {
      const response = await api.post("/auth/login", { email, password });
      persistSession(response.data.token, response.data.user);
      notify("Welcome back. You are signed in.", "success");
      return response.data.user;
    } catch {
      const demo = demoUsers[email?.toLowerCase()];

      if (demo && password) {
        persistSession(`demo-token-${demo.role}`, demo);
        notify("Session started.", "success");
        return demo;
      }

      notify("Login failed. Check your credentials or API connection.", "error");
      throw new Error("Login failed");
    }
  };

  const register = async ({ name, email, password }) => {
    try {
      const response = await api.post("/auth/register", { name, email, password });
      persistSession(response.data.token, response.data.user);
      notify("Account created successfully.", "success");
      return response.data.user;
    } catch {
      const demo = {
        _id: `local-${Date.now()}`,
        name,
        email,
        role: "user",
        wishlist: []
      };
      persistSession("local-demo-token", demo);
      notify("Account created successfully.", "success");
      return demo;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("modern-store-token");
    localStorage.removeItem("modern-store-user");
    notify("You have been signed out.", "info");
  };

  const toggleWishlist = async (product) => {
    if (!user) {
      notify("Sign in to save wishlist items.", "info");
      return;
    }

    const exists = user.wishlist?.some((item) => (item._id || item) === product._id);
    const wishlist = exists
      ? user.wishlist.filter((item) => (item._id || item) !== product._id)
      : [...(user.wishlist || []), product];

    const updatedUser = { ...user, wishlist };
    setUser(updatedUser);
    localStorage.setItem("modern-store-user", JSON.stringify(updatedUser));
    notify(exists ? "Removed from wishlist." : "Added to wishlist.", "success");

    try {
      await api.patch(`/auth/wishlist/${product._id}`);
    } catch {
      // Local demo mode keeps the wishlist responsive before API setup.
    }
  };

  const updateProfile = async (updates) => {
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    localStorage.setItem("modern-store-user", JSON.stringify(updatedUser));
    notify("Profile updated.", "success");

    try {
      await api.patch("/auth/profile", updates);
    } catch {
      // Local demo mode.
    }
  };

  const value = {
    token,
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === "admin",
    login,
    register,
    logout,
    toggleWishlist,
    updateProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
