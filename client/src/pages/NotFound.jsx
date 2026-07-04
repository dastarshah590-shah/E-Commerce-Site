import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import PageTransition from "../components/PageTransition";

const NotFound = () => (
  <PageTransition className="page-shell grid min-h-[60vh] place-items-center py-10">
    <div className="rounded-lg border border-ink/10 bg-white p-8 text-center shadow-soft">
      <p className="text-sm font-black uppercase tracking-[0.18em] text-coral">404</p>
      <h1 className="mt-3 text-3xl font-black">Page not found</h1>
      <p className="mt-2 max-w-md text-ink/60">The page you are looking for is not available.</p>
      <Link
        to="/"
        className="focus-ring mt-6 inline-flex items-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-black text-white transition hover:bg-denim"
      >
        <ArrowLeft className="h-4 w-4" />
        Back Home
      </Link>
    </div>
  </PageTransition>
);

export default NotFound;
