export const SALE_BANNER_STORAGE_KEY = "modern-store-sale-banners";
export const SALE_BANNER_UPDATE_EVENT = "modern-store-sale-banners-updated";

export const saleEventTypes = [
  "Summer Sale",
  "Winter Sale",
  "Spring Sale",
  "Eid Sale",
  "Black Friday",
  "New Year Sale",
  "Custom Event"
];

export const defaultSaleBanners = [
  {
    _id: "sale-summer-edit",
    eventType: "Summer Sale",
    title: "Summer Sale",
    subtitle: "Lightweight shirts, polos, chinos, sneakers, and warm-weather accessories.",
    discountText: "Up to 35% off",
    promoCode: "SUMMER35",
    ctaLabel: "Shop Summer",
    ctaLink: "/shop?search=summer",
    image: "https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=1400&q=85",
    startsAt: "",
    endsAt: "",
    isActive: true,
    priority: 1,
    createdAt: new Date().toISOString()
  }
];

const canUseStorage = () => typeof window !== "undefined" && Boolean(window.localStorage);

const isBannerLive = (banner) => {
  if (!banner?.isActive) return false;

  const now = Date.now();
  const startsAt = banner.startsAt ? new Date(banner.startsAt).getTime() : null;
  const endsAt = banner.endsAt ? new Date(banner.endsAt).getTime() : null;

  if (startsAt && startsAt > now) return false;
  if (endsAt && endsAt < now) return false;
  return true;
};

export const readStoredSaleBanners = (fallback = defaultSaleBanners) => {
  if (!canUseStorage()) return fallback;

  const raw = window.localStorage.getItem(SALE_BANNER_STORAGE_KEY);
  if (!raw) return fallback;

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export const writeStoredSaleBanners = (banners) => {
  if (!canUseStorage()) return;
  window.localStorage.setItem(SALE_BANNER_STORAGE_KEY, JSON.stringify(banners));
  window.dispatchEvent(new window.Event(SALE_BANNER_UPDATE_EVENT));
};

export const getActiveSaleBanner = (banners = readStoredSaleBanners()) =>
  banners
    .filter(isBannerLive)
    .sort((a, b) => Number(a.priority || 0) - Number(b.priority || 0))[0] || null;
