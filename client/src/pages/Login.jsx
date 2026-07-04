import { Lock, Mail } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "admin@modernstore.dev", password: "Admin1234!" });
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const account = await login(form);
      navigate(account.role === "admin" ? "/admin" : location.state?.from || "/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="page-shell grid min-h-[70vh] place-items-center py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-ink/10 bg-white shadow-soft lg:grid-cols-[0.9fr_1.1fr]">
        <div className="hidden bg-ink lg:block">
          <img
            src="https://images.unsplash.com/photo-1607082350899-7e105aa886ae?auto=format&fit=crop&w=1200&q=85"
            alt="Online shopping packaging"
            className="h-full w-full object-cover opacity-80"
          />
        </div>
        <div className="p-6 sm:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-pine">Welcome back</p>
          <h1 className="mt-3 text-3xl font-black">Sign in to your account</h1>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-sm font-bold text-ink/60">Email</span>
              <span className="relative mt-2 block">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })}
                  className="focus-ring h-12 w-full rounded-lg border border-ink/10 pl-10 pr-3 font-semibold"
                  required
                />
              </span>
            </label>
            <label className="block">
              <span className="text-sm font-bold text-ink/60">Password</span>
              <span className="relative mt-2 block">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  className="focus-ring h-12 w-full rounded-lg border border-ink/10 pl-10 pr-3 font-semibold"
                  required
                />
              </span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="focus-ring w-full rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim disabled:opacity-60"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
          <div className="mt-5 rounded-lg bg-cloud p-4 text-sm font-semibold text-ink/64">
            <p>Customer: user@modernstore.dev / User1234!</p>
            <p className="mt-1">Admin: admin@modernstore.dev / Admin1234!</p>
          </div>
          <p className="mt-6 text-sm font-semibold text-ink/60">
            New here?{" "}
            <Link to="/register" className="font-black text-denim">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
};

export default Login;
