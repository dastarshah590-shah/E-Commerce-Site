import { Lock, Mail, User } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await register(form);
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition className="page-shell grid min-h-[70vh] place-items-center py-10">
      <div className="w-full max-w-xl rounded-lg border border-ink/10 bg-white p-6 shadow-soft sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Create account</p>
        <h1 className="mt-3 text-3xl font-black">Start shopping smarter</h1>
        <form onSubmit={submit} className="mt-8 space-y-4">
          {[
            ["name", "Full name", "text", User],
            ["email", "Email", "email", Mail],
            ["password", "Password", "password", Lock]
          ].map(([name, label, type, Icon]) => (
            <label key={name} className="block">
              <span className="text-sm font-bold text-ink/60">{label}</span>
              <span className="relative mt-2 block">
                <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input
                  type={type}
                  value={form[name]}
                  onChange={(event) => setForm({ ...form, [name]: event.target.value })}
                  className="focus-ring h-12 w-full rounded-lg border border-ink/10 pl-10 pr-3 font-semibold"
                  required
                  minLength={name === "password" ? 8 : undefined}
                />
              </span>
            </label>
          ))}
          <button
            type="submit"
            disabled={loading}
            className="focus-ring w-full rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>
        <p className="mt-6 text-sm font-semibold text-ink/60">
          Already registered?{" "}
          <Link to="/login" className="font-black text-denim">
            Sign in
          </Link>
        </p>
      </div>
    </PageTransition>
  );
};

export default Register;
