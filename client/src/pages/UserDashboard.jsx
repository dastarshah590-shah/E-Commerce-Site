import { Heart, Package, ReceiptText, RotateCcw, Save, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { formatPrice } from "../components/Price";
import SectionHeader from "../components/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { demoOrders } from "../data/mockData";
import { api } from "../services/api";
import { readStoredReturns, writeStoredReturns } from "../services/commerce";

const UserDashboard = () => {
  const { user, updateProfile } = useAuth();
  const { notify } = useNotifications();
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState({ name: user?.name || "", email: user?.email || "" });
  const [returnReasons, setReturnReasons] = useState({});

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const response = await api.get("/orders/mine");
        setOrders(response.data);
      } catch {
        const stored = JSON.parse(localStorage.getItem("modern-store-orders") || "[]");
        setOrders(stored.length ? stored : demoOrders);
      }
    };

    loadOrders();
  }, []);

  const submitProfile = (event) => {
    event.preventDefault();
    updateProfile(profile);
  };

  const requestReturn = async (order) => {
    const reason = returnReasons[order._id] || "Customer requested a return.";
    const localReturn = {
      _id: `local-return-${Date.now()}`,
      order: order._id,
      orderNumber: order.orderNumber,
      customerName: user?.name || order.shippingAddress?.fullName,
      customerEmail: user?.email || order.shippingAddress?.email,
      items: order.items,
      reason,
      refundAmount: order.totalPrice,
      status: "requested",
      createdAt: new Date().toISOString()
    };

    setOrders((current) =>
      current.map((item) => (item._id === order._id ? { ...item, returnStatus: "requested" } : item))
    );

    try {
      await api.post("/returns", { orderId: order._id, reason, refundAmount: order.totalPrice });
    } catch {
      const existingReturns = readStoredReturns();
      writeStoredReturns([localReturn, ...existingReturns]);
    }

    notify("Return request submitted.", "success");
  };

  const downloadInvoice = async (order) => {
    try {
      const response = await api.get(`/orders/${order._id}/invoice`);
      const blob = new window.Blob([JSON.stringify(response.data, null, 2)], {
        type: "application/json"
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${order.invoiceNumber || order.orderNumber}-invoice.json`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch {
      const blob = new window.Blob([JSON.stringify(order, null, 2)], {
        type: "application/json"
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${order.invoiceNumber || order.orderNumber}-invoice.json`;
      anchor.click();
      window.URL.revokeObjectURL(url);
    }
  };

  return (
    <PageTransition className="page-shell py-10">
      <SectionHeader eyebrow="Dashboard" title={`Welcome, ${user?.name || "Customer"}`} />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-6">
          <form onSubmit={submitProfile} className="rounded-lg border border-ink/10 bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-pine">
                <UserRound className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-black">Profile</p>
                <p className="text-sm text-ink/55">{user?.role}</p>
              </div>
            </div>
            <label className="mt-5 block">
              <span className="text-sm font-bold text-ink/60">Name</span>
              <input
                value={profile.name}
                onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
              />
            </label>
            <label className="mt-4 block">
              <span className="text-sm font-bold text-ink/60">Email</span>
              <input
                type="email"
                value={profile.email}
                onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                className="focus-ring mt-2 h-11 w-full rounded-lg border border-ink/10 px-3 font-semibold"
              />
            </label>
            <button
              type="submit"
              className="focus-ring mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-black text-white transition hover:bg-denim"
            >
              <Save className="h-4 w-4" />
              Save Profile
            </button>
          </form>

          <Link to="/wishlist" className="flex items-center gap-4 rounded-lg border border-ink/10 bg-white p-5">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-coral">
              <Heart className="h-5 w-5" />
            </span>
            <div>
              <p className="font-black">{user?.wishlist?.length || 0} saved products</p>
              <p className="text-sm text-ink/55">Open wishlist</p>
            </div>
          </Link>
        </aside>

        <section className="rounded-lg border border-ink/10 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-cloud text-denim">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black">Orders</p>
              <p className="text-sm text-ink/55">Track recent purchases</p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-ink/10 text-sm text-ink/55">
                  <th className="py-3 pr-4 font-black">Order</th>
                  <th className="py-3 pr-4 font-black">Date</th>
                  <th className="py-3 pr-4 font-black">Status</th>
                  <th className="py-3 pr-4 font-black">Items</th>
                  <th className="py-3 pr-4 font-black">Total</th>
                  <th className="py-3 font-black">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id} className="border-b border-ink/10 text-sm">
                    <td className="py-4 pr-4 font-black">{order.orderNumber}</td>
                    <td className="py-4 pr-4 text-ink/60">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 pr-4">
                      <span className="rounded-md bg-cloud px-3 py-1 font-bold capitalize text-pine">
                        {order.status}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-ink/60">{order.items?.length || 0}</td>
                    <td className="py-4 pr-4 font-black">{formatPrice(order.totalPrice)}</td>
                    <td className="py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => downloadInvoice(order)}
                          className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-denim hover:bg-denim hover:text-white"
                          aria-label="Download invoice"
                          title="Download invoice"
                        >
                          <ReceiptText className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestReturn(order)}
                          disabled={order.returnStatus === "requested"}
                          className="focus-ring grid h-10 w-10 place-items-center rounded-lg bg-cloud text-coral hover:bg-coral hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label="Request return"
                          title={order.returnStatus === "requested" ? "Return requested" : "Request return"}
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        value={returnReasons[order._id] || ""}
                        onChange={(event) =>
                          setReturnReasons((current) => ({ ...current, [order._id]: event.target.value }))
                        }
                        placeholder="Return reason"
                        className="focus-ring mt-2 h-9 w-44 rounded-lg border border-ink/10 px-3 text-xs font-semibold"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PageTransition>
  );
};

export default UserDashboard;
