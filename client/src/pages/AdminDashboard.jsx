import {
  Activity,
  BadgeDollarSign,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  Edit3,
  History,
  Home,
  ImageUp,
  LogOut,
  Megaphone,
  PackageSearch,
  Percent,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShoppingCart,
  Settings,
  Store,
  Tags,
  TicketPercent,
  Trash2,
  TrendingUp,
  Truck,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { formatPrice } from "../components/Price";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { categories, demoOrders, products } from "../data/mockData";
import { API_URL, api, uploadImage } from "../services/api";
import {
  defaultCoupons,
  defaultShippingSetting,
  readStoredActivity,
  readStoredCoupons,
  readStoredNotifications,
  readStoredReturns,
  readStoredShippingSetting,
  writeStoredActivity,
  writeStoredCoupons,
  writeStoredNotifications,
  writeStoredReturns,
  writeStoredShippingSetting
} from "../services/commerce";
import {
  readStoredCategories,
  readStoredProducts,
  writeStoredCategories,
  writeStoredProducts
} from "../services/localCatalog";
import {
  defaultSaleBanners,
  readStoredSaleBanners,
  saleEventTypes,
  writeStoredSaleBanners
} from "../services/saleBanners";

const orderStatuses = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];
const productStatuses = ["active", "draft"];

const adminNavItems = [
  { key: "sales", path: "/admin", label: "Sales", icon: TrendingUp },
  { key: "profit", path: "/admin/profit", label: "Profit", icon: BadgeDollarSign },
  { key: "banners", path: "/admin/banners", label: "Banners", icon: Megaphone },
  { key: "coupons", path: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { key: "categories", path: "/admin/categories", label: "Categories", icon: Tags },
  { key: "product-form", path: "/admin/products/manage", label: "Add/Edit", icon: Plus },
  { key: "products", path: "/admin/products", label: "Products", icon: PackageSearch },
  { key: "payments", path: "/admin/payments", label: "Payments", icon: CreditCard },
  { key: "orders", path: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { key: "returns", path: "/admin/returns", label: "Returns", icon: RotateCcw },
  { key: "settings", path: "/admin/settings", label: "Settings", icon: Settings },
  { key: "notifications", path: "/admin/notifications", label: "Notices", icon: Bell },
  { key: "activity", path: "/admin/activity", label: "Activity", icon: Activity },
  { key: "history", path: "/admin/history", label: "History", icon: History }
];

const getAdminPageKey = (pathname) => {
  const normalizedPath = pathname.replace(/\/+$/, "");
  const page = adminNavItems.find((item) => item.path === normalizedPath);
  return page?.key || "sales";
};

const fallbackStats = {
  userCount: 2,
  productCount: products.length,
  orderCount: demoOrders.length,
  revenue: demoOrders.reduce((sum, order) => sum + order.totalPrice, 0),
  lowStock: products.filter((product) => product.countInStock <= 12),
  recentOrders: demoOrders
};

const createSlug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const toCsv = (items) => (Array.isArray(items) ? items.join(", ") : "");

const fromCsv = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const fromVariantRows = (value) =>
  value
    .split("\n")
    .map((row) => row.split("|").map((item) => item.trim()))
    .filter(([sku, color, size]) => sku || color || size)
    .map(([sku, color, size, costPrice, price, countInStock]) => ({
      sku,
      color,
      size,
      costPrice: Number(costPrice || 0),
      price: price ? Number(price) : undefined,
      countInStock: Number(countInStock || 0)
    }));

const toVariantRows = (variants = []) =>
  variants
    .map((variant) =>
      [
        variant.sku,
        variant.color,
        variant.size,
        variant.costPrice,
        variant.price,
        variant.countInStock
      ]
        .filter((item) => item !== undefined && item !== null)
        .join(" | ")
    )
    .join("\n");

const downloadCsvFile = (filename, headers, rows) => {
  const escape = (value) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");
  const blob = new window.Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(url);
};

const getDiscount = (product) => {
  if (!product?.originalPrice || product.originalPrice <= product.price) return 0;
  return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
};

const getProductCost = (product) => {
  const explicitCost = Number(product?.costPrice);
  if (Number.isFinite(explicitCost) && explicitCost > 0) return explicitCost;
  return Math.round(Number(product?.price || 0) * 0.58);
};

const getProductUnitProfit = (product) => Number(product?.price || 0) - getProductCost(product);

const getMarginPercent = (profit, revenue) =>
  revenue ? Math.round((Number(profit || 0) / Number(revenue || 0)) * 100) : 0;

const calculateOrderProfit = (order, productById, productByName) =>
  (order.items || []).reduce(
    (summary, item) => {
      const productId = typeof item.product === "object" ? item.product?._id : item.product || item.productId;
      const product = productById.get(productId) || productByName.get(item.name);
      const quantity = Number(item.quantity || 1);
      const sellingPrice = Number(item.price || product?.price || 0);
      const buyingCost = Number(item.costPrice || 0) || (product ? getProductCost(product) : Math.round(sellingPrice * 0.58));

      summary.revenue += sellingPrice * quantity;
      summary.cost += buyingCost * quantity;
      summary.profit += (sellingPrice - buyingCost) * quantity;
      return summary;
    },
    { revenue: 0, cost: 0, profit: 0 }
  );

const buildProfitSummary = (catalog, orders) => {
  const productById = new Map(catalog.map((product) => [product._id, product]));
  const productByName = new Map(catalog.map((product) => [product.name, product]));

  const inventory = catalog.reduce(
    (summary, product) => {
      const stock = Number(product.countInStock || 0);
      const cost = getProductCost(product);
      const revenue = Number(product.price || 0);
      const profit = revenue - cost;

      summary.buyingCost += cost * stock;
      summary.sellingValue += revenue * stock;
      summary.projectedProfit += profit * stock;
      return summary;
    },
    { buyingCost: 0, sellingValue: 0, projectedProfit: 0 }
  );

  const sold = orders.reduce(
    (summary, order) => {
      const orderProfit = calculateOrderProfit(order, productById, productByName);
      summary.revenue += orderProfit.revenue;
      summary.cost += orderProfit.cost;

      return summary;
    },
    { revenue: 0, cost: 0 }
  );

  const lowMarginProducts = [...catalog]
    .map((product) => {
      const profit = getProductUnitProfit(product);
      return {
        ...product,
        unitProfit: profit,
        margin: getMarginPercent(profit, Number(product.price || 0))
      };
    })
    .sort((a, b) => a.margin - b.margin)
    .slice(0, 6);

  return {
    ...inventory,
    soldRevenue: sold.revenue,
    soldCost: sold.cost,
    soldProfit: sold.revenue - sold.cost,
    soldMargin: getMarginPercent(sold.revenue - sold.cost, sold.revenue),
    projectedMargin: getMarginPercent(inventory.projectedProfit, inventory.sellingValue),
    lowMarginProducts
  };
};

const getLocalOrders = () => {
  const storedOrders = JSON.parse(localStorage.getItem("modern-store-orders") || "[]");
  return storedOrders.length ? storedOrders : demoOrders;
};

const getCustomerName = (order) =>
  order.user?.name || order.shippingAddress?.fullName || "Customer";

const getPaymentStatus = (order) =>
  order.isPaid || order.status === "paid" || order.paymentResult?.status === "paid" ? "paid" : "pending";

const getOrderHistory = (order) =>
  order.statusHistory?.length
    ? order.statusHistory
    : [
        {
          status: order.status,
          note: "Latest order status",
          changedAt: order.updatedAt || order.createdAt || new Date().toISOString()
        }
      ];

const defaultCategoryImage =
  "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&q=80";

const createBlankProductForm = (categoryId = "") => ({
  name: "",
  brand: "Northline Menswear",
  sku: "",
  category: categoryId,
  costPrice: "",
  price: "",
  originalPrice: "",
  discountPercent: "",
  countInStock: "",
  status: "active",
  featured: false,
  colors: "Black, White",
  sizes: "S, M, L, XL",
  variants: "",
  tags: "men",
  imageUrl: "",
  description: ""
});

const createBlankProductCategoryForm = () => ({
  enabled: false,
  name: "",
  department: "Clothing",
  description: "",
  image: ""
});

const createBlankSaleBannerForm = () => ({
  eventType: "Summer Sale",
  customEventType: "",
  title: "Summer Sale",
  subtitle: "Lightweight menswear essentials, footwear, and accessories for the season.",
  discountText: "Up to 35% off",
  promoCode: "SUMMER35",
  ctaLabel: "Shop Sale",
  ctaLink: "/shop",
  image: "https://images.unsplash.com/photo-1516826957135-700dedea698c?auto=format&fit=crop&w=1400&q=85",
  startsAt: "",
  endsAt: "",
  isActive: true,
  priority: 1
});

const createBlankCouponForm = () => ({
  code: "FIRST15",
  name: "First Order",
  type: "percent",
  value: 15,
  minSubtotal: 50,
  maxDiscount: 45,
  startsAt: "",
  endsAt: "",
  usageLimit: 500,
  isActive: true
});

const returnStatuses = ["requested", "approved", "received", "refunded", "rejected"];

const getLocalActivitySeed = () => [
  {
    _id: "activity-demo-launch",
    action: "updated",
    entity: "store",
    summary: "Admin workspace initialized",
    adminEmail: "admin@modernstore.dev",
    createdAt: new Date().toISOString()
  }
];

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const buildAnalysis = (orders, days) => {
  const today = new Date();
  const dayMap = new Map();

  Array.from({ length: days }).forEach((_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - index - 1));
    const key = date.toISOString().slice(0, 10);
    dayMap.set(key, {
      key,
      label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      revenue: 0,
      orders: 0
    });
  });

  orders.forEach((order) => {
    const key = new Date(order.createdAt || Date.now()).toISOString().slice(0, 10);
    if (dayMap.has(key)) {
      const entry = dayMap.get(key);
      entry.revenue += Number(order.totalPrice || 0);
      entry.orders += 1;
    }
  });

  const points = [...dayMap.values()];
  return {
    points,
    totalRevenue: points.reduce((sum, point) => sum + point.revenue, 0),
    totalOrders: points.reduce((sum, point) => sum + point.orders, 0),
    maxRevenue: Math.max(...points.map((point) => point.revenue), 1)
  };
};

const AnalysisChart = ({ orders, range, setRange }) => {
  const analysis = useMemo(() => buildAnalysis(orders, range), [orders, range]);

  return (
    <section className="rounded-lg border border-ink/10 bg-white p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="text-lg font-black">Sales analysis</p>
            <p className="text-sm text-ink/55">7 days, 15 days, and monthly order revenue</p>
          </div>
        </div>
        <div className="flex rounded-lg border border-ink/10 bg-cloud p-1">
          {[7, 15, 30].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRange(days)}
              className={`focus-ring rounded-md px-3 py-2 text-sm font-black transition ${
                range === days ? "bg-ink text-white" : "text-ink/62 hover:bg-white"
              }`}
            >
              {days === 30 ? "Monthly" : `${days} Days`}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-ink/10 bg-cloud p-4">
          <p className="text-sm font-bold text-ink/55">Revenue</p>
          <p className="mt-1 text-2xl font-black">{formatPrice(analysis.totalRevenue)}</p>
        </div>
        <div className="rounded-lg border border-ink/10 bg-cloud p-4">
          <p className="text-sm font-bold text-ink/55">Orders</p>
          <p className="mt-1 text-2xl font-black">{analysis.totalOrders}</p>
        </div>
        <div className="rounded-lg border border-ink/10 bg-cloud p-4">
          <p className="text-sm font-bold text-ink/55">Average order</p>
          <p className="mt-1 text-2xl font-black">
            {formatPrice(analysis.totalOrders ? analysis.totalRevenue / analysis.totalOrders : 0)}
          </p>
        </div>
      </div>

      <div className="mt-5 h-72 rounded-lg border border-ink/10 bg-cloud p-4">
        <div className="flex h-full items-end gap-1.5 sm:gap-2">
          {analysis.points.map((point, index) => {
            const height = Math.max((point.revenue / analysis.maxRevenue) * 100, point.revenue ? 12 : 4);
            const showLabel = range <= 15 || index % 3 === 0 || index === analysis.points.length - 1;

            return (
              <div key={point.key} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
                <div className="flex min-h-0 flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-pine transition-all"
                    style={{ height: `${height}%` }}
                    title={`${point.label}: ${formatPrice(point.revenue)}`}
                  />
                </div>
                <span className="h-8 truncate text-center text-[10px] font-bold text-ink/45">
                  {showLabel ? point.label : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const AdminDashboard = () => {
  const { notify } = useNotifications();
  const { logout, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeAdminPage = getAdminPageKey(location.pathname);
  const activeNavItem = adminNavItems.find((item) => item.key === activeAdminPage) || adminNavItems[0];
  const showCatalogEditorPage = ["categories", "product-form"].includes(activeAdminPage);
  const showOperationsPage = ["products", "payments", "orders", "history"].includes(activeAdminPage);
  const storedCategories = readStoredCategories(categories);
  const storedProducts = readStoredProducts(products);
  const storedSaleBanners = readStoredSaleBanners(defaultSaleBanners);
  const storedCoupons = readStoredCoupons(defaultCoupons);
  const storedReturns = readStoredReturns();
  const storedNotifications = readStoredNotifications();
  const storedActivity = readStoredActivity();
  const storedShippingSetting = readStoredShippingSetting(defaultShippingSetting);
  const [stats, setStats] = useState({
    ...fallbackStats,
    productCount: storedProducts.length
  });
  const [catalog, setCatalog] = useState(storedProducts);
  const [saleBanners, setSaleBanners] = useState(storedSaleBanners);
  const [saleBannerForm, setSaleBannerForm] = useState(createBlankSaleBannerForm);
  const [editingSaleBannerId, setEditingSaleBannerId] = useState("");
  const [coupons, setCoupons] = useState(storedCoupons);
  const [couponForm, setCouponForm] = useState(createBlankCouponForm);
  const [editingCouponId, setEditingCouponId] = useState("");
  const [returnRequests, setReturnRequests] = useState(storedReturns);
  const [shippingForm, setShippingForm] = useState(storedShippingSetting);
  const [notificationLogs, setNotificationLogs] = useState(storedNotifications);
  const [activityLogs, setActivityLogs] = useState(
    storedActivity.length ? storedActivity : getLocalActivitySeed()
  );
  const [adminCategories, setAdminCategories] = useState(storedCategories);
  const [orders, setOrders] = useState(getLocalOrders);
  const [selectedOrderId, setSelectedOrderId] = useState(getLocalOrders()[0]?._id || "");
  const [analysisRange, setAnalysisRange] = useState(30);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "", department: "Clothing" });
  const [productForm, setProductForm] = useState(() => createBlankProductForm(storedCategories[0]?._id || ""));
  const [productCategoryForm, setProductCategoryForm] = useState(createBlankProductCategoryForm);
  const [editingProductId, setEditingProductId] = useState("");
  const [productImageFile, setProductImageFile] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [productStatusFilter, setProductStatusFilter] = useState("all");

  const setCatalogAndStore = (nextCatalog) => {
    setCatalog(nextCatalog);
    writeStoredProducts(nextCatalog);
    setStats((current) => ({
      ...current,
      productCount: nextCatalog.length,
      lowStock: nextCatalog.filter((product) => Number(product.countInStock || 0) <= 12)
    }));
  };

  const setCategoriesAndStore = (nextCategories) => {
    setAdminCategories(nextCategories);
    writeStoredCategories(nextCategories);
  };

  const setSaleBannersAndStore = (nextBanners) => {
    setSaleBanners(nextBanners);
    writeStoredSaleBanners(nextBanners);
  };

  const setCouponsAndStore = (nextCoupons) => {
    setCoupons(nextCoupons);
    writeStoredCoupons(nextCoupons);
  };

  const setReturnsAndStore = (nextReturns) => {
    setReturnRequests(nextReturns);
    writeStoredReturns(nextReturns);
  };

  const setNotificationsAndStore = (nextNotifications) => {
    setNotificationLogs(nextNotifications);
    writeStoredNotifications(nextNotifications);
  };

  const setActivityAndStore = (nextActivity) => {
    setActivityLogs(nextActivity);
    writeStoredActivity(nextActivity);
  };

  const setShippingAndStore = (nextSetting) => {
    setShippingForm(nextSetting);
    writeStoredShippingSetting(nextSetting);
  };

  const setOrdersAndStore = (nextOrders) => {
    setOrders(nextOrders);
    localStorage.setItem("modern-store-orders", JSON.stringify(nextOrders));
    setStats((current) => ({
      ...current,
      orderCount: nextOrders.length,
      revenue: nextOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
      recentOrders: nextOrders
    }));
  };

  useEffect(() => {
    const loadAdmin = async () => {
      try {
        const [
          statsResponse,
          productsResponse,
          ordersResponse,
          categoriesResponse,
          saleBannersResponse,
          couponsResponse,
          returnsResponse,
          shippingResponse,
          notificationsResponse,
          activityResponse
        ] =
          await Promise.all([
            api.get("/admin/stats"),
            api.get("/products/admin/all"),
            api.get("/orders"),
            api.get("/categories"),
            api.get("/sale-banners"),
            api.get("/coupons"),
            api.get("/returns"),
            api.get("/settings/shipping"),
            api.get("/admin/notifications"),
            api.get("/admin/activity")
          ]);
        setStats(statsResponse.data);
        setCatalog(productsResponse.data.products);
        writeStoredProducts(productsResponse.data.products);
        setOrders(ordersResponse.data);
        localStorage.setItem("modern-store-orders", JSON.stringify(ordersResponse.data));
        setAdminCategories(categoriesResponse.data);
        writeStoredCategories(categoriesResponse.data);
        setSaleBanners(saleBannersResponse.data);
        writeStoredSaleBanners(saleBannersResponse.data);
        setCoupons(couponsResponse.data);
        writeStoredCoupons(couponsResponse.data);
        setReturnRequests(returnsResponse.data);
        writeStoredReturns(returnsResponse.data);
        setShippingAndStore(shippingResponse.data);
        setNotificationsAndStore(notificationsResponse.data);
        setActivityAndStore(activityResponse.data);
        setSelectedOrderId(ordersResponse.data[0]?._id || "");
        setProductForm((current) => ({
          ...current,
          category: current.category || categoriesResponse.data[0]?._id || ""
        }));
      } catch {
        const fallbackOrders = getLocalOrders();
        const fallbackProducts = readStoredProducts(products);
        const fallbackCategories = readStoredCategories(categories);
        const fallbackSaleBanners = readStoredSaleBanners(defaultSaleBanners);
        const fallbackCoupons = readStoredCoupons(defaultCoupons);
        const fallbackReturns = readStoredReturns();
        const fallbackNotifications = readStoredNotifications();
        const fallbackActivity = readStoredActivity();

        setStats({
          ...fallbackStats,
          productCount: fallbackProducts.length,
          orderCount: fallbackOrders.length,
          revenue: fallbackOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
          lowStock: fallbackProducts.filter((product) => Number(product.countInStock || 0) <= 12),
          recentOrders: fallbackOrders
        });
        setCatalog(fallbackProducts);
        setAdminCategories(fallbackCategories);
        setSaleBanners(fallbackSaleBanners);
        setCoupons(fallbackCoupons);
        setReturnRequests(fallbackReturns);
        setShippingForm(readStoredShippingSetting(defaultShippingSetting));
        setNotificationLogs(fallbackNotifications);
        setActivityLogs(fallbackActivity.length ? fallbackActivity : getLocalActivitySeed());
        setOrders(fallbackOrders);
        setSelectedOrderId(fallbackOrders[0]?._id || "");
        setProductForm((current) => ({
          ...current,
          category: current.category || fallbackCategories[0]?._id || ""
        }));
      }
    };

    loadAdmin();
  }, []);

  const statCards = useMemo(
    () => [
      { label: "Revenue", value: formatPrice(stats.revenue), icon: BarChart3, color: "text-pine" },
      { label: "Orders", value: stats.orderCount, icon: ShoppingCart, color: "text-denim" },
      { label: "Products", value: stats.productCount, icon: PackageSearch, color: "text-coral" },
      { label: "Users", value: stats.userCount, icon: Users, color: "text-saffron" }
    ],
    [stats]
  );

  const selectedOrder = orders.find((order) => order._id === selectedOrderId) || orders[0];

  const paymentSummary = useMemo(() => {
    const paidOrders = orders.filter((order) => getPaymentStatus(order) === "paid");
    const pendingOrders = orders.filter((order) => getPaymentStatus(order) !== "paid");

    return {
      paidCount: paidOrders.length,
      pendingCount: pendingOrders.length,
      paidRevenue: paidOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
      pendingRevenue: pendingOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0)
    };
  }, [orders]);

  const profitSummary = useMemo(() => buildProfitSummary(catalog, orders), [catalog, orders]);
  const orderProfitById = useMemo(() => {
    const productById = new Map(catalog.map((product) => [product._id, product]));
    const productByName = new Map(catalog.map((product) => [product.name, product]));

    return new Map(orders.map((order) => [order._id, calculateOrderProfit(order, productById, productByName)]));
  }, [catalog, orders]);
  const formBuyingCost = Number(productForm.costPrice || 0);
  const formSellingPrice = Number(productForm.price || 0);
  const formUnitProfit = formSellingPrice - formBuyingCost;
  const formMargin = getMarginPercent(formUnitProfit, formSellingPrice);

  const filteredCatalog = useMemo(() => {
    const search = productSearch.trim().toLowerCase();

    return catalog.filter((product) => {
      const matchesStatus = productStatusFilter === "all" || (product.status || "active") === productStatusFilter;
      const haystack = [
        product.name,
        product.brand,
        product.category?.name,
        product.status,
        product.tags?.join(" ")
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!search || haystack.includes(search));
    });
  }, [catalog, productSearch, productStatusFilter]);

  const activeSaleBanner = useMemo(
    () => saleBanners.find((banner) => banner.isActive) || null,
    [saleBanners]
  );

  const updateCategoryField = (event) => {
    setCategoryForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const updateProductField = (event) => {
    const { name, value, type, checked } = event.target;
    setProductForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const updateProductCategoryField = (event) => {
    const { name, value } = event.target;
    setProductCategoryForm((current) => ({ ...current, [name]: value }));
  };

  const updateSaleBannerField = (event) => {
    const { name, value, type, checked } = event.target;
    setSaleBannerForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const resetProductForm = () => {
    setEditingProductId("");
    setProductImageFile(null);
    setProductForm(createBlankProductForm(adminCategories[0]?._id || ""));
    setProductCategoryForm(createBlankProductCategoryForm());
  };

  const resetSaleBannerForm = () => {
    setEditingSaleBannerId("");
    setSaleBannerForm(createBlankSaleBannerForm());
  };

  const persistCategory = async (categoryInput) => {
    const payload = {
      name: categoryInput.name,
      description: categoryInput.description || "Men's collection category.",
      department: categoryInput.department,
      departmentSlug: createSlug(categoryInput.department),
      image: categoryInput.image || defaultCategoryImage
    };

    try {
      const response = await api.post("/categories", payload);
      const nextCategories = [...adminCategories, response.data];
      setCategoriesAndStore(nextCategories);
      return response.data;
    } catch {
      const localCategory = {
        _id: `local-category-${Date.now()}`,
        slug: createSlug(categoryInput.name),
        ...payload
      };
      const nextCategories = [...adminCategories, localCategory];
      setCategoriesAndStore(nextCategories);
      return localCategory;
    }
  };

  const createCategory = async (event) => {
    event.preventDefault();

    try {
      await persistCategory(categoryForm);
      notify("Category created.", "success");
    } catch {
      notify("Category could not be created.", "error");
    } finally {
      setCategoryForm({ name: "", description: "", department: "Clothing" });
    }
  };

  const buildSaleBannerPayload = () => {
    const customEventType = saleBannerForm.customEventType.trim();
    const eventType =
      saleBannerForm.eventType === "Custom Event" && customEventType
        ? customEventType
        : saleBannerForm.eventType;

    return {
      eventType,
      title: saleBannerForm.title.trim(),
      subtitle: saleBannerForm.subtitle.trim(),
      discountText: saleBannerForm.discountText.trim(),
      promoCode: saleBannerForm.promoCode.trim().toUpperCase(),
      ctaLabel: saleBannerForm.ctaLabel.trim() || "Shop Sale",
      ctaLink: saleBannerForm.ctaLink.trim() || "/shop",
      image: saleBannerForm.image.trim(),
      startsAt: saleBannerForm.startsAt || "",
      endsAt: saleBannerForm.endsAt || "",
      isActive: Boolean(saleBannerForm.isActive),
      priority: Number(saleBannerForm.priority || 1)
    };
  };

  const mergeSaleBanner = (savedBanner, replaceId) => {
    const nextBanners = replaceId
      ? saleBanners.map((banner) => (banner._id === replaceId ? savedBanner : banner))
      : [savedBanner, ...saleBanners];

    return savedBanner.isActive
      ? nextBanners.map((banner) => ({ ...banner, isActive: banner._id === savedBanner._id }))
      : nextBanners;
  };

  const saveSaleBanner = async (event) => {
    event.preventDefault();

    const payload = buildSaleBannerPayload();
    const existingBanner = saleBanners.find((banner) => banner._id === editingSaleBannerId);

    try {
      const response = editingSaleBannerId
        ? await api.patch(`/sale-banners/${editingSaleBannerId}`, payload)
        : await api.post("/sale-banners", payload);

      setSaleBannersAndStore(mergeSaleBanner(response.data, editingSaleBannerId));
      notify(editingSaleBannerId ? "Sale banner updated." : "Sale banner created.", "success");
      resetSaleBannerForm();
    } catch {
      const localBanner = {
        ...existingBanner,
        ...payload,
        _id: existingBanner?._id || `local-sale-banner-${Date.now()}`,
        createdAt: existingBanner?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      setSaleBannersAndStore(mergeSaleBanner(localBanner, editingSaleBannerId));
      notify(
        editingSaleBannerId ? "Sale banner updated in demo mode." : "Sale banner created in demo mode.",
        "success"
      );
      resetSaleBannerForm();
    }
  };

  const startEditingSaleBanner = (banner) => {
    const hasKnownEventType = saleEventTypes.includes(banner.eventType);

    setEditingSaleBannerId(banner._id);
    setSaleBannerForm({
      eventType: hasKnownEventType ? banner.eventType : "Custom Event",
      customEventType: hasKnownEventType ? "" : banner.eventType || "",
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      discountText: banner.discountText || "",
      promoCode: banner.promoCode || "",
      ctaLabel: banner.ctaLabel || "Shop Sale",
      ctaLink: banner.ctaLink || "/shop",
      image: banner.image || "",
      startsAt: toDateInputValue(banner.startsAt),
      endsAt: toDateInputValue(banner.endsAt),
      isActive: Boolean(banner.isActive),
      priority: banner.priority ?? 1
    });
    document.getElementById("sale-banners")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleSaleBanner = async (banner) => {
    const nextBanner = { ...banner, isActive: !banner.isActive, updatedAt: new Date().toISOString() };
    const nextBanners = saleBanners.map((item) => {
      if (item._id === banner._id) return nextBanner;
      return nextBanner.isActive ? { ...item, isActive: false } : item;
    });

    setSaleBannersAndStore(nextBanners);
    notify(nextBanner.isActive ? "Sale banner activated." : "Sale banner paused.", "success");

    try {
      await api.patch(`/sale-banners/${banner._id}`, { isActive: nextBanner.isActive });
    } catch {
      // Demo mode keeps banner controls available without a live API.
    }
  };

  const deleteSaleBanner = async (banner) => {
    const nextBanners = saleBanners.filter((item) => item._id !== banner._id);
    setSaleBannersAndStore(nextBanners);

    if (editingSaleBannerId === banner._id) {
      resetSaleBannerForm();
    }

    notify("Sale banner deleted.", "success");

    try {
      await api.delete(`/sale-banners/${banner._id}`);
    } catch {
      // Local storage has already been updated for demo mode.
    }
  };

  const recordLocalActivity = (summary, entity = "store") => {
    const nextActivity = [
      {
        _id: `local-activity-${Date.now()}`,
        action: "updated",
        entity,
        summary,
        adminEmail: user?.email || "admin@modernstore.dev",
        createdAt: new Date().toISOString()
      },
      ...activityLogs
    ].slice(0, 100);

    setActivityAndStore(nextActivity);
  };

  const updateCouponField = (event) => {
    const { name, value, type, checked } = event.target;
    setCouponForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const resetCouponForm = () => {
    setEditingCouponId("");
    setCouponForm(createBlankCouponForm());
  };

  const buildCouponPayload = () => ({
    code: couponForm.code.trim().toUpperCase(),
    name: couponForm.name.trim(),
    type: couponForm.type,
    value: Number(couponForm.value || 0),
    minSubtotal: Number(couponForm.minSubtotal || 0),
    maxDiscount: Number(couponForm.maxDiscount || 0),
    startsAt: couponForm.startsAt || "",
    endsAt: couponForm.endsAt || "",
    usageLimit: Number(couponForm.usageLimit || 0),
    isActive: Boolean(couponForm.isActive)
  });

  const saveCoupon = async (event) => {
    event.preventDefault();
    const payload = buildCouponPayload();
    const existingCoupon = coupons.find((coupon) => coupon._id === editingCouponId);

    try {
      const response = editingCouponId
        ? await api.patch(`/coupons/${editingCouponId}`, payload)
        : await api.post("/coupons", payload);
      const nextCoupons = editingCouponId
        ? coupons.map((coupon) => (coupon._id === editingCouponId ? response.data : coupon))
        : [response.data, ...coupons];

      setCouponsAndStore(nextCoupons);
      notify(editingCouponId ? "Coupon updated." : "Coupon created.", "success");
      resetCouponForm();
    } catch {
      const localCoupon = {
        ...existingCoupon,
        ...payload,
        _id: existingCoupon?._id || `local-coupon-${Date.now()}`,
        usedCount: existingCoupon?.usedCount || 0,
        createdAt: existingCoupon?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const nextCoupons = editingCouponId
        ? coupons.map((coupon) => (coupon._id === editingCouponId ? localCoupon : coupon))
        : [localCoupon, ...coupons];

      setCouponsAndStore(nextCoupons);
      recordLocalActivity(`${editingCouponId ? "Updated" : "Created"} coupon ${payload.code}`, "coupon");
      notify(editingCouponId ? "Coupon updated in demo mode." : "Coupon created in demo mode.", "success");
      resetCouponForm();
    }
  };

  const startEditingCoupon = (coupon) => {
    setEditingCouponId(coupon._id);
    setCouponForm({
      code: coupon.code || "",
      name: coupon.name || "",
      type: coupon.type || "percent",
      value: coupon.value ?? "",
      minSubtotal: coupon.minSubtotal ?? "",
      maxDiscount: coupon.maxDiscount ?? "",
      startsAt: toDateInputValue(coupon.startsAt),
      endsAt: toDateInputValue(coupon.endsAt),
      usageLimit: coupon.usageLimit ?? "",
      isActive: Boolean(coupon.isActive)
    });
  };

  const toggleCoupon = async (coupon) => {
    const nextCoupon = { ...coupon, isActive: !coupon.isActive, updatedAt: new Date().toISOString() };
    setCouponsAndStore(coupons.map((item) => (item._id === coupon._id ? nextCoupon : item)));
    notify(nextCoupon.isActive ? "Coupon activated." : "Coupon paused.", "success");

    try {
      await api.patch(`/coupons/${coupon._id}`, { isActive: nextCoupon.isActive });
    } catch {
      recordLocalActivity(`${nextCoupon.isActive ? "Activated" : "Paused"} coupon ${coupon.code}`, "coupon");
    }
  };

  const deleteCoupon = async (coupon) => {
    setCouponsAndStore(coupons.filter((item) => item._id !== coupon._id));
    if (editingCouponId === coupon._id) resetCouponForm();
    notify("Coupon deleted.", "success");

    try {
      await api.delete(`/coupons/${coupon._id}`);
    } catch {
      recordLocalActivity(`Deleted coupon ${coupon.code}`, "coupon");
    }
  };

  const updateShippingField = (event) => {
    const { name, value } = event.target;
    setShippingForm((current) => ({ ...current, [name]: value }));
  };

  const saveShippingSettings = async (event) => {
    event.preventDefault();
    const payload = {
      ...shippingForm,
      baseRate: Number(shippingForm.baseRate || 0),
      freeShippingThreshold: Number(shippingForm.freeShippingThreshold || 0),
      taxRate: Number(shippingForm.taxRate || 0)
    };

    try {
      const response = await api.patch("/settings/shipping", payload);
      setShippingAndStore(response.data);
      notify("Shipping settings saved.", "success");
    } catch {
      setShippingAndStore({ ...payload, _id: payload._id || "local-shipping-setting" });
      recordLocalActivity("Updated shipping and tax settings", "settings");
      notify("Shipping settings saved in demo mode.", "success");
    }
  };

  const updateReturnStatus = async (returnRequest, status) => {
    const updatedAt = new Date().toISOString();
    const nextReturn = { ...returnRequest, status, updatedAt };

    setReturnsAndStore(returnRequests.map((item) => (item._id === returnRequest._id ? nextReturn : item)));
    setOrdersAndStore(
      orders.map((order) =>
        order.orderNumber === returnRequest.orderNumber
          ? { ...order, returnStatus: status, updatedAt }
          : order
      )
    );
    notify(`Return marked ${status}.`, "success");

    try {
      await api.patch(`/returns/${returnRequest._id}`, { status });
    } catch {
      recordLocalActivity(`Updated return ${returnRequest.orderNumber} to ${status}`, "return");
    }
  };

  const exportProductsCsv = async () => {
    try {
      const response = await api.get("/admin/exports/products.csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "modern-store-products.csv";
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch {
      downloadCsvFile(
        "modern-store-products.csv",
        ["SKU", "Name", "Category", "Status", "Stock", "Cost Price", "Selling Price", "Original Price"],
        catalog.map((product) => [
          product.sku || product.slug,
          product.name,
          product.category?.name || "",
          product.status || "active",
          product.countInStock,
          getProductCost(product),
          product.price,
          product.originalPrice || ""
        ])
      );
    }
  };

  const exportOrdersCsv = async () => {
    try {
      const response = await api.get("/admin/exports/orders.csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "modern-store-orders.csv";
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch {
      downloadCsvFile(
        "modern-store-orders.csv",
        ["Order", "Customer", "Status", "Payment", "Items", "Discount", "Shipping", "Tax", "Total", "Created"],
        orders.map((order) => [
          order.orderNumber,
          getCustomerName(order),
          order.status,
          getPaymentStatus(order),
          order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
          order.discountPrice || 0,
          order.shippingPrice || 0,
          order.taxPrice || 0,
          order.totalPrice,
          order.createdAt
        ])
      );
    }
  };

  const buildProductPayload = (
    uploadedImage,
    existingProduct,
    selectedCategoryId = productForm.category,
    selectedCategory = null
  ) => {
    const category =
      selectedCategory || adminCategories.find((item) => item._id === selectedCategoryId) || adminCategories[0];
    const price = Number(productForm.price || 0);
    const discountPercent = Number(productForm.discountPercent || 0);
    const manualOriginalPrice = Number(productForm.originalPrice || 0);
    const derivedOriginalPrice =
      discountPercent > 0 && discountPercent < 95
        ? Math.round(price / (1 - discountPercent / 100))
        : manualOriginalPrice;
    const imageUrl =
      uploadedImage?.url ||
      productForm.imageUrl ||
      existingProduct?.images?.[0]?.url ||
      category?.image ||
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=80";

    return {
      name: productForm.name,
      slug: existingProduct?.slug || createSlug(productForm.name),
      description: productForm.description,
      brand: productForm.brand || "Modern Store",
      sku: productForm.sku || existingProduct?.sku || createSlug(productForm.name).toUpperCase(),
      category: selectedCategoryId,
      costPrice: Number(productForm.costPrice || 0),
      price,
      originalPrice: derivedOriginalPrice > price ? derivedOriginalPrice : 0,
      images: [{ url: imageUrl, publicId: uploadedImage?.publicId, alt: productForm.name }],
      variants: fromVariantRows(productForm.variants),
      countInStock: Number(productForm.countInStock || 0),
      tags: fromCsv(productForm.tags),
      colors: fromCsv(productForm.colors),
      sizes: fromCsv(productForm.sizes),
      featured: productForm.featured,
      status: productForm.status
    };
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setSavingProduct(true);

    const existingProduct = catalog.find((product) => product._id === editingProductId);
    let uploadedImage = null;
    let selectedCategoryId = productForm.category;
    let selectedCategory = adminCategories.find((item) => item._id === productForm.category) || adminCategories[0];

    try {
      if (productCategoryForm.enabled) {
        const createdCategory = await persistCategory(productCategoryForm);
        selectedCategoryId = createdCategory._id;
        selectedCategory = createdCategory;
      }

      if (productImageFile) {
        uploadedImage = await uploadImage(productImageFile);
      }

      const payload = buildProductPayload(uploadedImage, existingProduct, selectedCategoryId, selectedCategory);

      if (editingProductId) {
        const response = await api.patch(`/products/${editingProductId}`, payload);
        setCatalogAndStore(catalog.map((product) => (product._id === editingProductId ? response.data : product)));
        notify("Product updated.", "success");
      } else {
        const response = await api.post("/products", payload);
        setCatalogAndStore([response.data, ...catalog]);
        notify("Product created.", "success");
      }

      resetProductForm();
    } catch {
      const payload = buildProductPayload(null, existingProduct, selectedCategoryId, selectedCategory);
      const localProduct = {
        ...existingProduct,
        ...payload,
        _id: existingProduct?._id || `local-product-${Date.now()}`,
        category: selectedCategory,
        rating: existingProduct?.rating || 0,
        numReviews: existingProduct?.numReviews || 0,
        createdAt: existingProduct?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const nextCatalog = editingProductId
        ? catalog.map((product) => (product._id === editingProductId ? localProduct : product))
        : [localProduct, ...catalog];

      setCatalogAndStore(nextCatalog);
      notify(editingProductId ? "Product updated in demo mode." : "Product added in demo mode.", "success");
      resetProductForm();
    } finally {
      setSavingProduct(false);
    }
  };

  const startEditingProduct = (product) => {
    setEditingProductId(product._id);
    setProductImageFile(null);
    setProductForm({
      name: product.name || "",
      brand: product.brand || "Northline Menswear",
      sku: product.sku || "",
      category: product.category?._id || product.category || adminCategories[0]?._id || "",
      costPrice: product.costPrice ?? getProductCost(product),
      price: product.price || "",
      originalPrice: product.originalPrice || "",
      discountPercent: getDiscount(product) || "",
      countInStock: product.countInStock ?? "",
      status: product.status || "active",
      featured: Boolean(product.featured),
      colors: toCsv(product.colors),
      sizes: toCsv(product.sizes),
      variants: toVariantRows(product.variants),
      tags: toCsv(product.tags),
      imageUrl: product.images?.[0]?.url || "",
      description: product.description || ""
    });
    navigate("/admin/products/manage");
    window.setTimeout(() => {
      document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  };

  const quickUpdateProduct = async (product, patch) => {
    const nextProduct = { ...product, ...patch, updatedAt: new Date().toISOString() };
    const nextCatalog = catalog.map((item) => (item._id === product._id ? nextProduct : item));
    setCatalogAndStore(nextCatalog);

    try {
      await api.patch(`/products/${product._id}`, patch);
    } catch {
      // Demo mode keeps inventory controls working without a live API.
    }
  };

  const deleteProduct = async (product) => {
    const nextCatalog = catalog.filter((item) => item._id !== product._id);
    setCatalogAndStore(nextCatalog);
    notify("Product deleted.", "success");

    try {
      await api.delete(`/products/${product._id}`);
    } catch {
      // Local catalog has already been updated for demo mode.
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    const changedAt = new Date().toISOString();
    const nextOrders = orders.map((order) => {
      if (order._id !== orderId) return order;

      return {
        ...order,
        status,
        isPaid: status === "paid" ? true : order.isPaid,
        paidAt: status === "paid" ? changedAt : order.paidAt,
        deliveredAt: status === "delivered" ? changedAt : order.deliveredAt,
        updatedAt: changedAt,
        statusHistory: [
          ...getOrderHistory(order),
          {
            status,
            note: `Admin marked order as ${status}`,
            changedAt
          }
        ]
      };
    });

    setOrdersAndStore(nextOrders);
    notify(`Order marked ${status}.`, "success");

    try {
      await api.patch(`/orders/${orderId}/status`, { status });
    } catch {
      // Local demo mode keeps order handling available before MongoDB is connected.
    }
  };

  const markOrderPaid = async (order) => {
    const paidAt = new Date().toISOString();
    const transactionId = order.paymentResult?.transactionId || `manual-${Date.now()}`;
    const nextOrders = orders.map((item) => {
      if (item._id !== order._id) return item;

      return {
        ...item,
        status: "paid",
        isPaid: true,
        paidAt,
        paymentResult: {
          provider: item.paymentResult?.provider || "Manual",
          transactionId,
          status: "paid",
          paidAt
        },
        statusHistory: [
          ...getOrderHistory(item),
          {
            status: "paid",
            note: "Payment confirmed by admin",
            changedAt: paidAt
          }
        ]
      };
    });

    setOrdersAndStore(nextOrders);
    notify("Payment marked paid.", "success");

    try {
      await api.patch(`/orders/${order._id}/pay`, { provider: "Manual", transactionId });
    } catch {
      // Demo mode payment handling is stored locally.
    }
  };

  return (
    <PageTransition className="min-h-screen bg-cloud">
      <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-white/10 bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col overflow-y-auto p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg bg-white text-ink">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-black">Admin Portal</p>
                <p className="text-sm text-white/55">Menswear operations</p>
              </div>
            </div>

            <nav className="mt-8 grid gap-2">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeAdminPage === item.key;

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`focus-ring flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-black transition ${
                      isActive ? "bg-white text-ink" : "text-white/72 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-8 grid gap-2 border-t border-white/10 pt-5 lg:mt-auto">
              <Link
                to="/"
                className="focus-ring flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-black text-white/72 transition hover:bg-white/10 hover:text-white"
              >
                <Home className="h-4 w-4" />
                Storefront
              </Link>
              <button
                type="button"
                onClick={logout}
                className="focus-ring flex items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-black text-white/72 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0">
          <header className="border-b border-ink/10 bg-white">
            <div className="mx-auto flex w-[min(1220px,calc(100%-32px))] flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.18em] text-pine">Admin</p>
                <h1 className="mt-2 text-3xl font-black tracking-normal">{activeNavItem.label}</h1>
              </div>
              <div className="rounded-lg border border-ink/10 bg-cloud px-4 py-3 text-sm font-bold text-ink/65">
                {user?.email || "admin@modernstore.dev"}
              </div>
            </div>
          </header>

          <div className="mx-auto w-[min(1220px,calc(100%-32px))] py-6">
            {activeAdminPage === "sales" && (
              <>
            <section id="analytics" className="scroll-mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {statCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div key={card.label} className="rounded-lg border border-ink/10 bg-white p-5">
                    <span className={`grid h-12 w-12 place-items-center rounded-lg bg-cloud ${card.color}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="mt-5 text-2xl font-black">{card.value}</p>
                    <p className="text-sm font-bold text-ink/55">{card.label}</p>
                  </div>
                );
              })}
            </section>

            <section className="mt-6">
              <AnalysisChart orders={orders} range={analysisRange} setRange={setAnalysisRange} />
            </section>
              </>
            )}

            {activeAdminPage === "profit" && (
            <section id="profit-loss" className="mt-6 scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                    <BadgeDollarSign className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black">Profit / loss management</p>
                    <p className="text-sm text-ink/55">Buying cost, selling price, order profit, and margin health</p>
                  </div>
                </div>
                <span
                  className={`w-fit rounded-md px-3 py-1 text-sm font-black ${
                    profitSummary.soldProfit >= 0 ? "bg-pine/10 text-pine" : "bg-coral/10 text-coral"
                  }`}
                >
                  Sold margin {profitSummary.soldMargin}%
                </span>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Buying cost", value: profitSummary.buyingCost, tone: "text-coral" },
                  { label: "Selling value", value: profitSummary.sellingValue, tone: "text-denim" },
                  { label: "Projected profit", value: profitSummary.projectedProfit, tone: "text-pine" },
                  { label: "Sold profit", value: profitSummary.soldProfit, tone: profitSummary.soldProfit >= 0 ? "text-pine" : "text-coral" }
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-ink/10 bg-cloud p-4">
                    <p className="text-sm font-bold text-ink/55">{item.label}</p>
                    <p className={`mt-2 text-2xl font-black ${item.tone}`}>{formatPrice(item.value)}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-[340px_1fr]">
                <div className="rounded-lg border border-ink/10 bg-cloud p-4">
                  <p className="font-black">Order profit</p>
                  <div className="mt-4 grid gap-3 text-sm font-bold">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink/55">Sold revenue</span>
                      <span>{formatPrice(profitSummary.soldRevenue)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink/55">Sold buying cost</span>
                      <span>{formatPrice(profitSummary.soldCost)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink/55">Sold profit / loss</span>
                      <span className={profitSummary.soldProfit >= 0 ? "text-pine" : "text-coral"}>
                        {formatPrice(profitSummary.soldProfit)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-ink/55">Inventory margin</span>
                      <span>{profitSummary.projectedMargin}%</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-ink/10 bg-cloud p-4">
                  <p className="font-black">Lowest margin products</p>
                  <div className="mt-4 grid gap-2">
                    {profitSummary.lowMarginProducts.map((product) => (
                      <div
                        key={product._id}
                        className="flex flex-col gap-2 rounded-lg bg-white p-3 text-sm md:flex-row md:items-center md:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-black">{product.name}</p>
                          <p className="text-xs font-bold text-ink/45">
                            Buy {formatPrice(getProductCost(product))} / Sell {formatPrice(product.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 font-black">
                          <span className={product.unitProfit >= 0 ? "text-pine" : "text-coral"}>
                            {formatPrice(product.unitProfit)}
                          </span>
                          <span className="rounded-md bg-cloud px-2 py-1 text-xs text-ink/55">
                            {product.margin}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
            )}

            {activeAdminPage === "banners" && (
            <section id="sale-banners" className="mt-6 scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-saffron">
                    <Megaphone className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black">Sale/event banners</p>
                    <p className="text-sm text-ink/55">Create Summer, Winter, Spring, or custom event promotions</p>
                  </div>
                </div>
                <span className="w-fit rounded-md bg-cloud px-3 py-1 text-sm font-black text-pine">
                  {activeSaleBanner ? `${activeSaleBanner.eventType} active` : "No active banner"}
                </span>
              </div>

              <div className="mt-5 grid gap-5 xl:grid-cols-[390px_1fr]">
                <form onSubmit={saveSaleBanner} className="rounded-lg border border-ink/10 bg-cloud p-4">
                  <div className="grid gap-4">
                    <label>
                      <span className="text-sm font-bold text-ink/60">Event type</span>
                      <select
                        name="eventType"
                        value={saleBannerForm.eventType}
                        onChange={updateSaleBannerField}
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                      >
                        {saleEventTypes.map((eventType) => (
                          <option key={eventType} value={eventType}>
                            {eventType}
                          </option>
                        ))}
                      </select>
                    </label>

                    {saleBannerForm.eventType === "Custom Event" && (
                      <label>
                        <span className="text-sm font-bold text-ink/60">Custom event name</span>
                        <input
                          name="customEventType"
                          value={saleBannerForm.customEventType}
                          onChange={updateSaleBannerField}
                          required
                          placeholder="Founder Day Sale"
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                    )}

                    <label>
                      <span className="text-sm font-bold text-ink/60">Banner title</span>
                      <input
                        name="title"
                        value={saleBannerForm.title}
                        onChange={updateSaleBannerField}
                        required
                        placeholder="Winter Sale"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                      />
                    </label>

                    <label>
                      <span className="text-sm font-bold text-ink/60">Subtitle</span>
                      <textarea
                        name="subtitle"
                        value={saleBannerForm.subtitle}
                        onChange={updateSaleBannerField}
                        rows="3"
                        className="focus-ring mt-2 w-full rounded-lg border border-ink/10 bg-white p-3 font-semibold"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Discount text</span>
                        <input
                          name="discountText"
                          value={saleBannerForm.discountText}
                          onChange={updateSaleBannerField}
                          placeholder="Up to 40% off"
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Promo code</span>
                        <input
                          name="promoCode"
                          value={saleBannerForm.promoCode}
                          onChange={updateSaleBannerField}
                          placeholder="WINTER40"
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Button label</span>
                        <input
                          name="ctaLabel"
                          value={saleBannerForm.ctaLabel}
                          onChange={updateSaleBannerField}
                          placeholder="Shop Sale"
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Button link</span>
                        <input
                          name="ctaLink"
                          value={saleBannerForm.ctaLink}
                          onChange={updateSaleBannerField}
                          placeholder="/shop?category=suits"
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                    </div>

                    <label>
                      <span className="text-sm font-bold text-ink/60">Banner image URL</span>
                      <input
                        name="image"
                        value={saleBannerForm.image}
                        onChange={updateSaleBannerField}
                        placeholder="https://images.unsplash.com/..."
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Starts</span>
                        <input
                          name="startsAt"
                          type="date"
                          value={saleBannerForm.startsAt}
                          onChange={updateSaleBannerField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Ends</span>
                        <input
                          name="endsAt"
                          type="date"
                          value={saleBannerForm.endsAt}
                          onChange={updateSaleBannerField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-[1fr_120px] gap-3">
                      <label className="flex h-11 items-center gap-2 rounded-lg border border-ink/10 bg-white px-3 font-bold">
                        <input
                          name="isActive"
                          type="checkbox"
                          checked={saleBannerForm.isActive}
                          onChange={updateSaleBannerField}
                          className="h-4 w-4 accent-pine"
                        />
                        Active banner
                      </label>
                      <label>
                        <span className="sr-only">Priority</span>
                        <input
                          name="priority"
                          type="number"
                          min="1"
                          value={saleBannerForm.priority}
                          onChange={updateSaleBannerField}
                          className="focus-ring h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          title="Priority"
                        />
                      </label>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
                      >
                        <Save className="h-4 w-4" />
                        {editingSaleBannerId ? "Update Banner" : "Save Banner"}
                      </button>
                      {editingSaleBannerId && (
                        <button
                          type="button"
                          onClick={resetSaleBannerForm}
                          className="focus-ring grid h-12 w-12 place-items-center rounded-lg bg-white text-ink/55 transition hover:text-coral"
                          title="Cancel banner edit"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </form>

                <div className="grid gap-4">
                  <div className="relative min-h-56 overflow-hidden rounded-lg border border-ink/10 bg-ink text-white">
                    {activeSaleBanner?.image && (
                      <img
                        src={activeSaleBanner.image}
                        alt={activeSaleBanner.title}
                        className="absolute inset-0 h-full w-full object-cover opacity-35"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/45" />
                    <div className="relative flex min-h-56 flex-col justify-end p-5">
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-saffron">
                        {activeSaleBanner?.eventType || "Store promotion"}
                      </p>
                      <p className="mt-2 text-3xl font-black tracking-normal">
                        {activeSaleBanner?.title || "No active sale banner"}
                      </p>
                      <p className="mt-2 max-w-2xl text-sm font-bold leading-6 text-white/70">
                        {activeSaleBanner?.subtitle ||
                          "Create or activate a banner to show a seasonal promotion across the storefront."}
                      </p>
                      {activeSaleBanner && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {activeSaleBanner.discountText && (
                            <span className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-black">
                              {activeSaleBanner.discountText}
                            </span>
                          )}
                          {activeSaleBanner.promoCode && (
                            <span className="rounded-lg bg-white px-3 py-2 text-sm font-black text-ink">
                              {activeSaleBanner.promoCode}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3">
                    {saleBanners.length ? (
                      saleBanners.map((banner) => (
                        <div
                          key={banner._id}
                          className="flex flex-col gap-4 rounded-lg border border-ink/10 bg-cloud p-4 md:flex-row md:items-center md:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {banner.image ? (
                              <img
                                src={banner.image}
                                alt={banner.title}
                                className="h-16 w-20 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <span className="grid h-16 w-20 shrink-0 place-items-center rounded-md bg-white text-ink/40">
                                <ImageUp className="h-5 w-5" />
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate font-black">{banner.title}</p>
                                <span
                                  className={`rounded-md px-2 py-1 text-xs font-black ${
                                    banner.isActive ? "bg-pine/10 text-pine" : "bg-white text-ink/45"
                                  }`}
                                >
                                  {banner.isActive ? "Active" : "Paused"}
                                </span>
                              </div>
                              <p className="mt-1 text-sm font-bold text-ink/55">
                                {banner.eventType} {banner.discountText ? `- ${banner.discountText}` : ""}
                              </p>
                              <p className="mt-1 text-xs font-bold text-ink/40">
                                {banner.startsAt || banner.endsAt
                                  ? `${toDateInputValue(banner.startsAt) || "Anytime"} to ${
                                      toDateInputValue(banner.endsAt) || "No end"
                                    }`
                                  : "Always available"}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2 md:justify-end">
                            <button
                              type="button"
                              onClick={() => toggleSaleBanner(banner)}
                              className={`focus-ring inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-black transition ${
                                banner.isActive
                                  ? "bg-white text-ink/60 hover:text-coral"
                                  : "bg-pine text-white hover:bg-ink"
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {banner.isActive ? "Pause" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditingSaleBanner(banner)}
                              className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-white text-denim hover:bg-denim hover:text-white"
                              title="Edit banner"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSaleBanner(banner)}
                              className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-white text-coral hover:bg-coral hover:text-white"
                              title="Delete banner"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-lg border border-dashed border-ink/15 bg-cloud p-5 text-sm font-bold text-ink/55">
                        No banners yet. Create one for seasonal launches, flash sales, or special events.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
            )}

            {activeAdminPage === "coupons" && (
              <section id="coupons" className="mt-6 rounded-lg border border-ink/10 bg-white p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
                      <TicketPercent className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-lg font-black">Coupons and discounts</p>
                      <p className="text-sm text-ink/55">Create active promo codes with limits and date windows</p>
                    </div>
                  </div>
                  <span className="w-fit rounded-md bg-cloud px-3 py-1 text-sm font-black text-pine">
                    {coupons.filter((coupon) => coupon.isActive).length} active
                  </span>
                </div>

                <div className="mt-5 grid gap-5 xl:grid-cols-[360px_1fr]">
                  <form onSubmit={saveCoupon} className="rounded-lg border border-ink/10 bg-cloud p-4">
                    <div className="grid gap-3">
                      <div className="grid grid-cols-2 gap-3">
                        <label>
                          <span className="text-sm font-bold text-ink/60">Code</span>
                          <input
                            name="code"
                            value={couponForm.code}
                            onChange={(event) =>
                              setCouponForm((current) => ({
                                ...current,
                                code: event.target.value.toUpperCase()
                              }))
                            }
                            required
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-black"
                          />
                        </label>
                        <label>
                          <span className="text-sm font-bold text-ink/60">Type</span>
                          <select
                            name="type"
                            value={couponForm.type}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          >
                            <option value="percent">Percent</option>
                            <option value="fixed">Fixed</option>
                          </select>
                        </label>
                      </div>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Name</span>
                        <input
                          name="name"
                          value={couponForm.name}
                          onChange={updateCouponField}
                          required
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <label>
                          <span className="text-sm font-bold text-ink/60">Value</span>
                          <input
                            name="value"
                            type="number"
                            min="0"
                            step="0.01"
                            value={couponForm.value}
                            onChange={updateCouponField}
                            required
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                        <label>
                          <span className="text-sm font-bold text-ink/60">Max discount</span>
                          <input
                            name="maxDiscount"
                            type="number"
                            min="0"
                            step="0.01"
                            value={couponForm.maxDiscount}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label>
                          <span className="text-sm font-bold text-ink/60">Min subtotal</span>
                          <input
                            name="minSubtotal"
                            type="number"
                            min="0"
                            step="0.01"
                            value={couponForm.minSubtotal}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                        <label>
                          <span className="text-sm font-bold text-ink/60">Usage limit</span>
                          <input
                            name="usageLimit"
                            type="number"
                            min="0"
                            value={couponForm.usageLimit}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <label>
                          <span className="text-sm font-bold text-ink/60">Starts</span>
                          <input
                            name="startsAt"
                            type="date"
                            value={couponForm.startsAt}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                        <label>
                          <span className="text-sm font-bold text-ink/60">Ends</span>
                          <input
                            name="endsAt"
                            type="date"
                            value={couponForm.endsAt}
                            onChange={updateCouponField}
                            className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                          />
                        </label>
                      </div>
                      <label className="flex h-11 items-center gap-2 rounded-lg border border-ink/10 bg-white px-3 font-bold">
                        <input
                          name="isActive"
                          type="checkbox"
                          checked={couponForm.isActive}
                          onChange={updateCouponField}
                          className="h-4 w-4 accent-pine"
                        />
                        Active coupon
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
                        >
                          <Save className="h-4 w-4" />
                          {editingCouponId ? "Update Coupon" : "Save Coupon"}
                        </button>
                        {editingCouponId && (
                          <button
                            type="button"
                            onClick={resetCouponForm}
                            className="focus-ring grid h-12 w-12 place-items-center rounded-lg bg-white text-ink/55 transition hover:text-coral"
                            title="Cancel coupon edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </form>

                  <div className="overflow-x-auto rounded-lg border border-ink/10">
                    <table className="w-full min-w-[860px] text-left">
                      <thead>
                        <tr className="border-b border-ink/10 bg-cloud text-sm text-ink/55">
                          <th className="px-4 py-3 font-black">Code</th>
                          <th className="px-4 py-3 font-black">Discount</th>
                          <th className="px-4 py-3 font-black">Window</th>
                          <th className="px-4 py-3 font-black">Usage</th>
                          <th className="px-4 py-3 font-black">Status</th>
                          <th className="px-4 py-3 font-black">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coupons.map((coupon) => (
                          <tr key={coupon._id} className="border-b border-ink/10 text-sm">
                            <td className="px-4 py-4">
                              <p className="font-black">{coupon.code}</p>
                              <p className="text-xs font-bold text-ink/45">{coupon.name}</p>
                            </td>
                            <td className="px-4 py-4 font-bold">
                              {coupon.type === "fixed" ? formatPrice(coupon.value) : `${coupon.value}%`}
                            </td>
                            <td className="px-4 py-4 text-ink/60">
                              {toDateInputValue(coupon.startsAt) || "Anytime"} to{" "}
                              {toDateInputValue(coupon.endsAt) || "No end"}
                            </td>
                            <td className="px-4 py-4 text-ink/60">
                              {coupon.usedCount || 0}/{coupon.usageLimit || "open"}
                            </td>
                            <td className="px-4 py-4">
                              <span
                                className={`rounded-md px-3 py-1 font-black ${
                                  coupon.isActive ? "bg-pine/10 text-pine" : "bg-coral/10 text-coral"
                                }`}
                              >
                                {coupon.isActive ? "Active" : "Paused"}
                              </span>
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleCoupon(coupon)}
                                  className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-pine hover:bg-pine hover:text-white"
                                  title={coupon.isActive ? "Pause coupon" : "Activate coupon"}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditingCoupon(coupon)}
                                  className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-denim hover:bg-denim hover:text-white"
                                  title="Edit coupon"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteCoupon(coupon)}
                                  className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-coral hover:bg-coral hover:text-white"
                                  title="Delete coupon"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}

            {activeAdminPage === "returns" && (
              <section id="returns" className="mt-6 rounded-lg border border-ink/10 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-coral">
                    <RotateCcw className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black">Returns</p>
                    <p className="text-sm text-ink/55">Review requests, approve returns, and track refunds</p>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[920px] text-left">
                    <thead>
                      <tr className="border-b border-ink/10 text-sm text-ink/55">
                        <th className="py-3 pr-4 font-black">Order</th>
                        <th className="py-3 pr-4 font-black">Customer</th>
                        <th className="py-3 pr-4 font-black">Reason</th>
                        <th className="py-3 pr-4 font-black">Refund</th>
                        <th className="py-3 pr-4 font-black">Status</th>
                        <th className="py-3 font-black">Update</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returnRequests.map((returnRequest) => (
                        <tr key={returnRequest._id} className="border-b border-ink/10 text-sm">
                          <td className="py-4 pr-4 font-black">{returnRequest.orderNumber}</td>
                          <td className="py-4 pr-4 text-ink/60">
                            {returnRequest.customerName || returnRequest.customerEmail || "Customer"}
                          </td>
                          <td className="py-4 pr-4 text-ink/60">{returnRequest.reason || "No reason added"}</td>
                          <td className="py-4 pr-4 font-black">{formatPrice(returnRequest.refundAmount || 0)}</td>
                          <td className="py-4 pr-4">
                            <span className="rounded-md bg-cloud px-3 py-1 font-black capitalize text-pine">
                              {returnRequest.status}
                            </span>
                          </td>
                          <td className="py-4">
                            <select
                              value={returnRequest.status}
                              onChange={(event) => updateReturnStatus(returnRequest, event.target.value)}
                              className="focus-ring h-10 rounded-lg border border-ink/10 bg-white px-3 text-sm font-bold"
                            >
                              {returnStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!returnRequests.length && (
                    <div className="rounded-lg border border-dashed border-ink/15 bg-cloud p-5 text-sm font-bold text-ink/55">
                      No return requests yet. Customer return requests will appear here for approval and refund tracking.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeAdminPage === "settings" && (
              <section id="settings" className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
                <form onSubmit={saveShippingSettings} className="rounded-lg border border-ink/10 bg-white p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                      <Truck className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-lg font-black">Shipping and tax</p>
                      <p className="text-sm text-ink/55">Control checkout delivery fee, free shipping, and tax rate</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[
                      ["name", "Shipping name", "text"],
                      ["estimatedDays", "Estimated delivery", "text"],
                      ["baseRate", "Base shipping", "number"],
                      ["freeShippingThreshold", "Free shipping over", "number"],
                      ["taxRate", "Tax rate", "number"]
                    ].map(([name, label, type]) => (
                      <label key={name} className={name === "taxRate" ? "sm:col-span-2" : ""}>
                        <span className="text-sm font-bold text-ink/60">{label}</span>
                        <input
                          name={name}
                          type={type}
                          step={name === "taxRate" ? "0.01" : "0.01"}
                          value={shippingForm[name] ?? ""}
                          onChange={updateShippingField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="focus-ring mt-5 inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
                  >
                    <Save className="h-4 w-4" />
                    Save Settings
                  </button>
                </form>

                <div className="rounded-lg border border-ink/10 bg-white p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
                      <Download className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-lg font-black">Store exports</p>
                      <p className="text-sm text-ink/55">CSV backups for operations and accounts</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-3">
                    <button
                      type="button"
                      onClick={exportProductsCsv}
                      className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-cloud px-4 py-3 text-sm font-black text-ink transition hover:bg-ink hover:text-white"
                    >
                      <Download className="h-4 w-4" />
                      Export Products
                    </button>
                    <button
                      type="button"
                      onClick={exportOrdersCsv}
                      className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-cloud px-4 py-3 text-sm font-black text-ink transition hover:bg-ink hover:text-white"
                    >
                      <Download className="h-4 w-4" />
                      Export Orders
                    </button>
                  </div>
                  <div className="mt-5 rounded-lg bg-cloud p-4 text-sm font-bold text-ink/55">
                    API base: <span className="text-ink">{API_URL}</span>
                  </div>
                </div>
              </section>
            )}

            {activeAdminPage === "notifications" && (
              <section id="notifications" className="mt-6 rounded-lg border border-ink/10 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-saffron">
                    <Bell className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black">Notification log</p>
                    <p className="text-sm text-ink/55">Order, payment, shipping, delivery, and return messages</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3">
                  {notificationLogs.length ? (
                    notificationLogs.map((log) => (
                      <div key={log._id} className="rounded-lg border border-ink/10 bg-cloud p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-black">{log.subject || log.type}</p>
                          <span className="rounded-md bg-white px-3 py-1 text-xs font-black capitalize text-ink/55">
                            {log.status || "queued"}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-ink/50">{log.recipient}</p>
                        <p className="mt-2 text-sm text-ink/60">{log.message}</p>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-dashed border-ink/15 bg-cloud p-5 text-sm font-bold text-ink/55">
                      Notification records will appear after orders, payments, shipping updates, and returns.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeAdminPage === "activity" && (
              <section id="activity" className="mt-6 rounded-lg border border-ink/10 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
                    <Activity className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-black">Admin activity</p>
                    <p className="text-sm text-ink/55">Audit trail for products, coupons, banners, orders, and settings</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3">
                  {activityLogs.map((activity) => (
                    <div key={activity._id} className="flex gap-3 rounded-lg border border-ink/10 bg-cloud p-4">
                      <span className="mt-1 h-3 w-3 rounded-full bg-pine" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-black">{activity.summary}</p>
                          <p className="text-xs font-bold text-ink/45">
                            {new Date(activity.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <p className="mt-1 text-sm font-bold text-ink/50">
                          {activity.adminEmail || "admin"} - {activity.entity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {(showCatalogEditorPage || showOperationsPage) && (
            <section className="mt-6 grid gap-6">
              <div className={showCatalogEditorPage ? "space-y-6" : "hidden"}>
                <form
                  id="categories"
                  onSubmit={createCategory}
                  className={`scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5 ${
                    activeAdminPage === "categories" ? "" : "hidden"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
                      <Tags className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-lg font-black">Categories</p>
                      <p className="text-sm text-ink/55">Add and assign menswear collections</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-4">
                    <label>
                      <span className="text-sm font-bold text-ink/60">Category name</span>
                      <input
                        name="name"
                        value={categoryForm.name}
                        onChange={updateCategoryField}
                        required
                        placeholder="Dress Pants"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Department</span>
                      <select
                        name="department"
                        value={categoryForm.department}
                        onChange={updateCategoryField}
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      >
                        <option value="Clothing">Clothing</option>
                        <option value="Footwear">Footwear</option>
                        <option value="Accessories">Accessories</option>
                      </select>
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Description</span>
                      <textarea
                        name="description"
                        value={categoryForm.description}
                        onChange={updateCategoryField}
                        rows="3"
                        className="focus-ring mt-2 w-full rounded-lg border border-ink/10 p-3 font-semibold"
                      />
                    </label>
                    <button
                      type="submit"
                      className="focus-ring rounded-lg bg-denim px-5 py-3 text-sm font-black text-white transition hover:bg-ink"
                    >
                      Save Category
                    </button>
                  </div>
                  <div className="mt-5 max-h-36 overflow-y-auto rounded-lg bg-cloud p-3">
                    <div className="flex flex-wrap gap-2">
                      {adminCategories.map((category) => (
                        <span key={category._id} className="rounded-md bg-white px-3 py-1 text-sm font-bold text-ink/65">
                          {category.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </form>

                <form
                  id="product-form"
                  onSubmit={saveProduct}
                  className={`scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5 ${
                    activeAdminPage === "product-form" ? "" : "hidden"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                        {editingProductId ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                      </span>
                      <div>
                        <p className="text-lg font-black">{editingProductId ? "Edit product" : "Add product"}</p>
                        <p className="text-sm text-ink/55">Pricing, discount, stock, images, and status</p>
                      </div>
                    </div>
                    {editingProductId && (
                      <button
                        type="button"
                        onClick={resetProductForm}
                        className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-ink/60 hover:text-coral"
                        title="Cancel edit"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-5 grid gap-4">
                    <label>
                      <span className="text-sm font-bold text-ink/60">Product name</span>
                      <input
                        name="name"
                        value={productForm.name}
                        onChange={updateProductField}
                        required
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Brand</span>
                      <input
                        name="brand"
                        value={productForm.brand}
                        onChange={updateProductField}
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">SKU</span>
                      <input
                        name="sku"
                        value={productForm.sku}
                        onChange={updateProductField}
                        placeholder="MS-BLAZER-NAVY"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Category</span>
                      <select
                        name="category"
                        value={productForm.category}
                        onChange={updateProductField}
                        disabled={productCategoryForm.enabled}
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      >
                        {adminCategories.map((category) => (
                          <option key={category._id} value={category._id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="rounded-lg border border-ink/10 bg-cloud p-4">
                      <button
                        type="button"
                        onClick={() =>
                          setProductCategoryForm((current) => ({
                            ...current,
                            enabled: !current.enabled
                          }))
                        }
                        className={`focus-ring inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-black transition ${
                          productCategoryForm.enabled
                            ? "bg-denim text-white"
                            : "bg-white text-ink hover:bg-ink hover:text-white"
                        }`}
                      >
                        <Tags className="h-4 w-4" />
                        {productCategoryForm.enabled ? "Using new category" : "Create category with product"}
                      </button>

                      {productCategoryForm.enabled && (
                        <div className="mt-4 grid gap-3">
                          <label>
                            <span className="text-sm font-bold text-ink/60">New category name</span>
                            <input
                              name="name"
                              value={productCategoryForm.name}
                              onChange={updateProductCategoryField}
                              required={productCategoryForm.enabled}
                              placeholder="Dress Pants"
                              className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                            />
                          </label>
                          <label>
                            <span className="text-sm font-bold text-ink/60">Department</span>
                            <select
                              name="department"
                              value={productCategoryForm.department}
                              onChange={updateProductCategoryField}
                              className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                            >
                              <option value="Clothing">Clothing</option>
                              <option value="Footwear">Footwear</option>
                              <option value="Accessories">Accessories</option>
                            </select>
                          </label>
                          <label>
                            <span className="text-sm font-bold text-ink/60">Category image URL</span>
                            <input
                              name="image"
                              value={productCategoryForm.image}
                              onChange={updateProductCategoryField}
                              placeholder="https://images.unsplash.com/..."
                              className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 bg-white px-3 font-semibold"
                            />
                          </label>
                          <label>
                            <span className="text-sm font-bold text-ink/60">Category description</span>
                            <textarea
                              name="description"
                              value={productCategoryForm.description}
                              onChange={updateProductCategoryField}
                              rows="3"
                              className="focus-ring mt-2 w-full rounded-lg border border-ink/10 bg-white p-3 font-semibold"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Buying cost</span>
                        <input
                          name="costPrice"
                          type="number"
                          min="0"
                          step="0.01"
                          value={productForm.costPrice}
                          onChange={updateProductField}
                          required
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Selling price</span>
                        <input
                          name="price"
                          type="number"
                          min="0"
                          step="0.01"
                          value={productForm.price}
                          onChange={updateProductField}
                          required
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Stock</span>
                        <input
                          name="countInStock"
                          type="number"
                          min="0"
                          value={productForm.countInStock}
                          onChange={updateProductField}
                          required
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                      <div
                        className={`mt-7 rounded-lg border px-3 py-2 ${
                          formUnitProfit >= 0 ? "border-pine/20 bg-pine/10" : "border-coral/20 bg-coral/10"
                        }`}
                      >
                        <p className="text-xs font-black uppercase text-ink/45">Profit / unit</p>
                        <p className={`text-sm font-black ${formUnitProfit >= 0 ? "text-pine" : "text-coral"}`}>
                          {formatPrice(formUnitProfit)} ({formMargin}%)
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Compare price</span>
                        <input
                          name="originalPrice"
                          type="number"
                          min="0"
                          step="0.01"
                          value={productForm.originalPrice}
                          onChange={updateProductField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                      <label>
                        <span className="text-sm font-bold text-ink/60">Discount %</span>
                        <input
                          name="discountPercent"
                          type="number"
                          min="0"
                          max="90"
                          value={productForm.discountPercent}
                          onChange={updateProductField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <label>
                        <span className="text-sm font-bold text-ink/60">Status</span>
                        <select
                          name="status"
                          value={productForm.status}
                          onChange={updateProductField}
                          className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                        >
                          {productStatuses.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="mt-8 flex h-11 items-center gap-2 rounded-lg border border-ink/10 px-3 font-bold">
                        <input
                          name="featured"
                          type="checkbox"
                          checked={productForm.featured}
                          onChange={updateProductField}
                          className="h-4 w-4 accent-pine"
                        />
                        Featured
                      </label>
                    </div>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Colors</span>
                      <input
                        name="colors"
                        value={productForm.colors}
                        onChange={updateProductField}
                        placeholder="Black, Navy, White"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Sizes</span>
                      <input
                        name="sizes"
                        value={productForm.sizes}
                        onChange={updateProductField}
                        placeholder="S, M, L, XL"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Variants</span>
                      <textarea
                        name="variants"
                        value={productForm.variants}
                        onChange={updateProductField}
                        rows="4"
                        placeholder="SKU | Color | Size | Cost | Price | Stock"
                        className="focus-ring mt-2 w-full rounded-lg border border-ink/10 p-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Tags</span>
                      <input
                        name="tags"
                        value={productForm.tags}
                        onChange={updateProductField}
                        placeholder="men, formal, cotton"
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Image URL</span>
                      <input
                        name="imageUrl"
                        value={productForm.imageUrl}
                        onChange={updateProductField}
                        placeholder="https://images.unsplash.com/..."
                        className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
                      />
                    </label>
                    <label className="rounded-lg border border-dashed border-ink/20 bg-cloud p-4">
                      <span className="flex items-center gap-2 text-sm font-black">
                        <ImageUp className="h-4 w-4 text-denim" />
                        Upload product image
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => setProductImageFile(event.target.files?.[0] || null)}
                        className="mt-3 w-full text-sm font-semibold"
                      />
                    </label>
                    <label>
                      <span className="text-sm font-bold text-ink/60">Description</span>
                      <textarea
                        name="description"
                        value={productForm.description}
                        onChange={updateProductField}
                        required
                        rows="5"
                        className="focus-ring mt-2 w-full rounded-lg border border-ink/10 p-3 font-semibold"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="focus-ring inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {savingProduct ? "Saving..." : editingProductId ? "Update Product" : "Save Product"}
                    </button>
                  </div>
                </form>
              </div>

              <div className={showOperationsPage ? "space-y-6" : "hidden"}>
                <section
                  id="products"
                  className={`scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5 ${
                    activeAdminPage === "products" ? "" : "hidden"
                  }`}
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-coral">
                        <ClipboardList className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-lg font-black">Product inventory</p>
                        <p className="text-sm text-ink/55">Buying cost, selling price, profit, stock, and publishing</p>
                      </div>
                    </div>
                    <span className="w-fit rounded-md bg-cloud px-3 py-1 text-sm font-black text-pine">
                      {catalog.length} SKUs
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-[1fr_180px]">
                    <label className="relative block">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                      <input
                        value={productSearch}
                        onChange={(event) => setProductSearch(event.target.value)}
                        placeholder="Search product, brand, category"
                        className="focus-ring h-11 w-full rounded-lg border border-ink/10 bg-white pl-10 pr-3 font-semibold"
                      />
                    </label>
                    <select
                      value={productStatusFilter}
                      onChange={(event) => setProductStatusFilter(event.target.value)}
                      className="focus-ring h-11 rounded-lg border border-ink/10 bg-white px-3 font-bold"
                    >
                      <option value="all">All statuses</option>
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[1340px] text-left">
                      <thead>
                        <tr className="border-b border-ink/10 text-sm text-ink/55">
                          <th className="py-3 pr-4 font-black">Product</th>
                          <th className="py-3 pr-4 font-black">Category</th>
                          <th className="py-3 pr-4 font-black">Buying cost</th>
                          <th className="py-3 pr-4 font-black">Selling price</th>
                          <th className="py-3 pr-4 font-black">Profit</th>
                          <th className="py-3 pr-4 font-black">Stock</th>
                          <th className="py-3 pr-4 font-black">Status</th>
                          <th className="py-3 pr-4 font-black">Featured</th>
                          <th className="py-3 font-black">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCatalog.map((product) => {
                          const unitProfit = getProductUnitProfit(product);
                          const margin = getMarginPercent(unitProfit, Number(product.price || 0));

                          return (
                          <tr key={product._id} className="border-b border-ink/10 text-sm">
                            <td className="py-4 pr-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={product.images?.[0]?.url}
                                  alt={product.images?.[0]?.alt || product.name}
                                  className="h-14 w-12 rounded-md object-cover"
                                />
                                <div>
                                  <p className="font-black">{product.name}</p>
                                  <p className="text-xs font-bold text-ink/45">{product.brand || "Modern Store"}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 pr-4 text-ink/60">{product.category?.name || "Unassigned"}</td>
                            <td className="py-4 pr-4">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                defaultValue={getProductCost(product)}
                                onBlur={(event) =>
                                  quickUpdateProduct(product, { costPrice: Number(event.target.value || 0) })
                                }
                                className="focus-ring h-10 w-28 rounded-lg border border-ink/10 bg-cloud px-3 font-black text-coral"
                              />
                            </td>
                            <td className="py-4 pr-4">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                defaultValue={product.price}
                                onBlur={(event) =>
                                  quickUpdateProduct(product, { price: Number(event.target.value || 0) })
                                }
                                className="focus-ring h-10 w-28 rounded-lg border border-ink/10 bg-cloud px-3 font-black text-pine"
                              />
                              {getDiscount(product) > 0 && (
                                <div className="mt-1 inline-flex items-center gap-1 rounded-md bg-coral/10 px-2 py-1 text-xs font-black text-coral">
                                  <Percent className="h-3 w-3" />
                                  {getDiscount(product)}% off
                                </div>
                              )}
                            </td>
                            <td className="py-4 pr-4">
                              <div className={unitProfit >= 0 ? "font-black text-pine" : "font-black text-coral"}>
                                {formatPrice(unitProfit)}
                              </div>
                              <div className="mt-1 text-xs font-bold text-ink/45">{margin}% margin</div>
                            </td>
                            <td className="py-4 pr-4">
                              <input
                                type="number"
                                min="0"
                                defaultValue={product.countInStock}
                                onBlur={(event) =>
                                  quickUpdateProduct(product, { countInStock: Number(event.target.value || 0) })
                                }
                                className={`focus-ring h-10 w-24 rounded-lg border px-3 font-black ${
                                  product.countInStock <= 8
                                    ? "border-coral/30 bg-coral/10 text-coral"
                                    : "border-ink/10 bg-cloud text-pine"
                                }`}
                              />
                            </td>
                            <td className="py-4 pr-4">
                              <select
                                value={product.status || "active"}
                                onChange={(event) => quickUpdateProduct(product, { status: event.target.value })}
                                className="focus-ring h-10 rounded-lg border border-ink/10 bg-white px-3 text-sm font-bold capitalize"
                              >
                                {productStatuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-4 pr-4">
                              <button
                                type="button"
                                onClick={() => quickUpdateProduct(product, { featured: !product.featured })}
                                className={`focus-ring inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-black ${
                                  product.featured ? "bg-pine text-white" : "bg-cloud text-ink/55"
                                }`}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {product.featured ? "Yes" : "No"}
                              </button>
                            </td>
                            <td className="py-4">
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEditingProduct(product)}
                                  className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-denim hover:bg-denim hover:text-white"
                                  title="Edit product"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProduct(product)}
                                  className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-coral hover:bg-coral hover:text-white"
                                  title="Delete product"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section
                  id="payments"
                  className={`scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5 ${
                    activeAdminPage === "payments" ? "" : "hidden"
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                        <CreditCard className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-lg font-black">Payments</p>
                        <p className="text-sm text-ink/55">Track payment status and manually confirm paid orders</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm font-black">
                      <span className="rounded-md bg-pine/10 px-3 py-2 text-pine">
                        Paid {paymentSummary.paidCount}: {formatPrice(paymentSummary.paidRevenue)}
                      </span>
                      <span className="rounded-md bg-coral/10 px-3 py-2 text-coral">
                        Pending {paymentSummary.pendingCount}: {formatPrice(paymentSummary.pendingRevenue)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[940px] text-left">
                      <thead>
                        <tr className="border-b border-ink/10 text-sm text-ink/55">
                          <th className="py-3 pr-4 font-black">Order</th>
                          <th className="py-3 pr-4 font-black">Customer</th>
                          <th className="py-3 pr-4 font-black">Method</th>
                          <th className="py-3 pr-4 font-black">Payment</th>
                          <th className="py-3 pr-4 font-black">Transaction</th>
                          <th className="py-3 pr-4 font-black">Total</th>
                          <th className="py-3 font-black">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => {
                          const paid = getPaymentStatus(order) === "paid";

                          return (
                            <tr key={order._id} className="border-b border-ink/10 text-sm">
                              <td className="py-4 pr-4 font-black">{order.orderNumber}</td>
                              <td className="py-4 pr-4 text-ink/60">{getCustomerName(order)}</td>
                              <td className="py-4 pr-4 font-bold">{order.paymentMethod || "Cash on Delivery"}</td>
                              <td className="py-4 pr-4">
                                <span
                                  className={`rounded-md px-3 py-1 font-black capitalize ${
                                    paid ? "bg-pine/10 text-pine" : "bg-coral/10 text-coral"
                                  }`}
                                >
                                  {paid ? "Paid" : "Pending"}
                                </span>
                              </td>
                              <td className="py-4 pr-4 text-ink/60">
                                {order.paymentResult?.transactionId || "Not recorded"}
                              </td>
                              <td className="py-4 pr-4 font-black">{formatPrice(order.totalPrice)}</td>
                              <td className="py-4">
                                <button
                                  type="button"
                                  disabled={paid}
                                  onClick={() => markOrderPaid(order)}
                                  className="focus-ring inline-flex items-center gap-2 rounded-lg bg-ink px-3 py-2 text-xs font-black text-white transition hover:bg-pine disabled:cursor-not-allowed disabled:bg-cloud disabled:text-ink/40"
                                >
                                  <BadgeDollarSign className="h-4 w-4" />
                                  {paid ? "Confirmed" : "Mark paid"}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section
                  id="orders"
                  className={`scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5 ${
                    activeAdminPage === "orders" ? "" : "hidden"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
                        <ShoppingCart className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-lg font-black">Orders</p>
                        <p className="text-sm text-ink/55">Handle orders, status, payment, and fulfillment history</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-cloud px-3 py-1 text-sm font-black text-denim">
                      {orders.length} total
                    </span>
                  </div>
                  <div className="mt-5 overflow-x-auto">
                    <table className="w-full min-w-[1160px] text-left">
                      <thead>
                        <tr className="border-b border-ink/10 text-sm text-ink/55">
                          <th className="py-3 pr-4 font-black">Order</th>
                          <th className="py-3 pr-4 font-black">Customer</th>
                          <th className="py-3 pr-4 font-black">Date</th>
                          <th className="py-3 pr-4 font-black">Items</th>
                          <th className="py-3 pr-4 font-black">Payment</th>
                          <th className="py-3 pr-4 font-black">Status</th>
                          <th className="py-3 pr-4 font-black">Handle</th>
                          <th className="py-3 pr-4 font-black">Total</th>
                          <th className="py-3 font-black">Profit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => {
                          const orderProfit = orderProfitById.get(order._id) || { profit: 0, revenue: 0 };
                          const orderMargin = getMarginPercent(orderProfit.profit, orderProfit.revenue);

                          return (
                          <tr key={order._id} className="border-b border-ink/10 text-sm">
                            <td className="py-4 pr-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrderId(order._id);
                                  navigate("/admin/history");
                                }}
                                className="focus-ring rounded-md px-2 py-1 text-left font-black text-denim hover:bg-cloud"
                              >
                                {order.orderNumber}
                              </button>
                            </td>
                            <td className="py-4 pr-4 text-ink/60">{getCustomerName(order)}</td>
                            <td className="py-4 pr-4 text-ink/60">
                              {new Date(order.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-4 pr-4 font-bold">{order.items?.length || 0}</td>
                            <td className="py-4 pr-4">
                              <span
                                className={`rounded-md px-3 py-1 font-bold capitalize ${
                                  getPaymentStatus(order) === "paid"
                                    ? "bg-pine/10 text-pine"
                                    : "bg-coral/10 text-coral"
                                }`}
                              >
                                {getPaymentStatus(order)}
                              </span>
                            </td>
                            <td className="py-4 pr-4">
                              <span className="rounded-md bg-cloud px-3 py-1 font-bold capitalize text-pine">
                                {order.status}
                              </span>
                            </td>
                            <td className="py-4 pr-4">
                              <select
                                value={order.status}
                                onChange={(event) => updateOrderStatus(order._id, event.target.value)}
                                className="focus-ring h-10 rounded-lg border border-ink/10 bg-white px-3 text-sm font-bold"
                              >
                                {orderStatuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-4 pr-4 font-black">{formatPrice(order.totalPrice)}</td>
                            <td className="py-4">
                              <div className={orderProfit.profit >= 0 ? "font-black text-pine" : "font-black text-coral"}>
                                {formatPrice(orderProfit.profit)}
                              </div>
                              <div className="mt-1 text-xs font-bold text-ink/45">{orderMargin}%</div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {activeAdminPage === "history" && selectedOrder && (
                  <section id="history" className="scroll-mt-6 rounded-lg border border-ink/10 bg-white p-5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                        <History className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-lg font-black">Order history</p>
                        <p className="text-sm text-ink/55">
                          {selectedOrder.orderNumber} - {getCustomerName(selectedOrder)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 grid gap-3">
                      {getOrderHistory(selectedOrder).map((entry, index) => (
                        <div key={`${entry.status}-${entry.changedAt}-${index}`} className="flex gap-3">
                          <span className="mt-1 h-3 w-3 rounded-full bg-pine" />
                          <div className="flex-1 rounded-lg border border-ink/10 bg-cloud p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-black capitalize">{entry.status}</p>
                              <p className="text-xs font-bold text-ink/45">
                                {new Date(entry.changedAt).toLocaleString()}
                              </p>
                            </div>
                            <p className="mt-1 text-sm text-ink/60">{entry.note}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </section>
            )}
          </div>
        </main>
      </div>
    </PageTransition>
  );
};

export default AdminDashboard;
