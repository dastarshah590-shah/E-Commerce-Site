import { ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { useParams } from "react-router-dom";
import PageTransition from "../components/PageTransition";
import SectionHeader from "../components/SectionHeader";

const policyContent = {
  shipping: {
    eyebrow: "Shipping",
    title: "Shipping policy",
    intro: "Orders are prepared quickly, packed carefully, and tracked from dispatch to delivery.",
    points: [
      "Standard delivery usually takes 3-5 business days after dispatch.",
      "Free shipping applies when the cart subtotal reaches the active store threshold.",
      "Customers receive order status updates as the order moves through fulfillment.",
      "Shipping rates and tax settings can be managed from the admin dashboard."
    ]
  },
  returns: {
    eyebrow: "Returns",
    title: "Returns policy",
    intro: "Eligible items can be returned within the return window when they are unused and in original condition.",
    points: [
      "Customers can request returns from the user dashboard.",
      "Admins can approve, receive, refund, or reject return requests.",
      "Refund amounts are tracked against the original order total.",
      "Return history remains visible for operations and customer support."
    ]
  },
  privacy: {
    eyebrow: "Privacy",
    title: "Privacy policy",
    intro: "Customer account, order, and checkout data should be handled with care and only used for store operations.",
    points: [
      "JWT authentication protects customer and admin sessions.",
      "Admin-only routes guard product, order, coupon, and reporting controls.",
      "Payment configuration is environment-based for safer deployment.",
      "Uploaded product media is designed to be handled through Cloudinary."
    ]
  }
};

const PolicyPage = () => {
  const { type = "shipping" } = useParams();
  const policy = useMemo(() => policyContent[type] || policyContent.shipping, [type]);

  return (
    <PageTransition className="page-shell py-10">
      <SectionHeader eyebrow={policy.eyebrow} title={policy.title} />
      <section className="rounded-lg border border-ink/10 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-cloud text-pine">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="max-w-3xl text-lg font-bold leading-8 text-ink/65">{policy.intro}</p>
            <div className="mt-6 grid gap-3">
              {policy.points.map((point) => (
                <div key={point} className="rounded-lg bg-cloud p-4 font-semibold leading-7 text-ink/62">
                  {point}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
};

export default PolicyPage;
