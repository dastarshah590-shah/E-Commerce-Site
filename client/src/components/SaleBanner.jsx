import { motion } from "framer-motion";
import { ArrowRight, BadgePercent, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  getActiveSaleBanner,
  readStoredSaleBanners,
  SALE_BANNER_UPDATE_EVENT,
  writeStoredSaleBanners
} from "../services/saleBanners";

const SaleBanner = () => {
  const [banner, setBanner] = useState(() => getActiveSaleBanner(readStoredSaleBanners()));

  useEffect(() => {
    const syncBanner = () => setBanner(getActiveSaleBanner(readStoredSaleBanners()));

    const loadBanner = async () => {
      try {
        const response = await api.get("/sale-banners/active");
        if (response.data) {
          writeStoredSaleBanners([response.data]);
          setBanner(response.data);
        }
      } catch {
        syncBanner();
      }
    };

    loadBanner();
    window.addEventListener(SALE_BANNER_UPDATE_EVENT, syncBanner);
    window.addEventListener("storage", syncBanner);

    return () => {
      window.removeEventListener(SALE_BANNER_UPDATE_EVENT, syncBanner);
      window.removeEventListener("storage", syncBanner);
    };
  }, []);

  if (!banner) return null;

  return (
    <section className="relative isolate overflow-hidden bg-pine text-white">
      {banner.image && (
        <img
          src={banner.image}
          alt={banner.title}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-pine/90 to-pine/70" />
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="page-shell relative flex min-h-24 flex-col justify-center gap-4 py-5 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-md bg-saffron text-ink">
            <BadgePercent className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-saffron">
              {banner.eventType || "Store Event"}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-normal md:text-3xl">{banner.title}</h2>
            {banner.subtitle && (
              <p className="mt-1 max-w-2xl text-sm font-bold leading-6 text-white/70">{banner.subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:justify-end">
          {banner.discountText && (
            <span className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-4 py-3 text-sm font-black backdrop-blur">
              <Ticket className="h-4 w-4 text-saffron" />
              {banner.discountText}
            </span>
          )}
          {banner.promoCode && (
            <span className="rounded-md bg-paper px-4 py-3 text-sm font-black text-ink">
              {banner.promoCode}
            </span>
          )}
          <Link
            to={banner.ctaLink || "/shop"}
            className="focus-ring inline-flex items-center gap-2 rounded-md bg-saffron px-4 py-3 text-sm font-black text-ink transition hover:bg-paper"
          >
            {banner.ctaLabel || "Shop Sale"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
};

export default SaleBanner;
