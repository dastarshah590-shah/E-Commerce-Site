export const PRODUCT_STORAGE_KEY = "modern-store-products";
export const CATEGORY_STORAGE_KEY = "modern-store-categories";

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

const readStoredList = (key, fallback) => {
  if (!canUseStorage()) return fallback;

  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const writeStoredList = (key, value) => {
  if (!canUseStorage()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
};

export const readStoredProducts = (fallback) => readStoredList(PRODUCT_STORAGE_KEY, fallback);

export const writeStoredProducts = (products) => writeStoredList(PRODUCT_STORAGE_KEY, products);

export const readStoredCategories = (fallback) => readStoredList(CATEGORY_STORAGE_KEY, fallback);

export const writeStoredCategories = (categories) => writeStoredList(CATEGORY_STORAGE_KEY, categories);
