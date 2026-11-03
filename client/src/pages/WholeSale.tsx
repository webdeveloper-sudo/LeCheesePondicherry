"use client";

import SubmissionSuccessModal from "@/components/ui/SubmissionSuccessModal";
import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  MotionContainer,
  MotionHeading,
  MotionText,
} from "@/components/ui/MotionPrimitives";
import { fadeUp } from "@/animations/variants";
import DynamicPageBanner from "@/components/DynamicPageBanner";
import Seo from "@/components/Seo";
import CountryList from "country-list-with-dial-code-and-flag";
import {
  Send,
  Loader2,
  Phone,
  MessageCircle,
  Snowflake,
  Truck,
  ShieldCheck,
  Factory,
} from "lucide-react";
import { API_BASE_URL } from "@/config";

const PHONE_PRIMARY = { display: "+91 84388 92532", tel: "+918438892532" };
const PHONE_SECONDARY = { display: "+91 72005 04628", tel: "+917200504628" };
const WHATSAPP_URL = `https://wa.me/917200504628?text=${encodeURIComponent(
  "Hi, I'd like to know more about Le Pondicherry Cheese wholesale."
)}`;

const SEO_TITLE = "Wholesale Artisan Cheese for Restaurants | Le Pondicherry";
const SEO_DESCRIPTION =
  "Award-winning artisan cheese for restaurants, hotels, cafés and caterers across India. Fresh and aged cheeses, bulk pricing, cold-chain delivery. Request samples.";

const customerTypes = [
  "Restaurants and pizzerias",
  "Hotels and resorts",
  "Cafés and sandwich shops",
  "Cloud kitchens and caterers",
  "Bakeries",
  "Gourmet and retail stores",
];

const range = [
  { name: "Pizzaella", style: "Built for high-heat cooking", bestFor: "Pizzas and bakes" },
  { name: "Fresh Mozzarella", style: "Soft, fresh and gently melting", bestFor: "Pizzas, salads, caprese" },
  { name: "Burrata", style: "Creamy inside, glossy outside", bestFor: "Plating, salads, starters" },
  { name: "Bocconcini", style: "Small, fresh and mild", bestFor: "Salads, skewers, antipasti" },
  { name: "Ricotta", style: "Light and whey-based", bestFor: "Pasta, baking, desserts" },
  { name: "Halloumi", style: "The grilling cheese, high-heat stable", bestFor: "Grills, wraps, brunch" },
  { name: "Fetta", style: "Crumbly and brined", bestFor: "Salads, Mediterranean dishes" },
  { name: "Baby Swiss", style: "Mild and gently sweet", bestFor: "Sandwiches, melts, cheese boards" },
  { name: "Daddy Swiss", style: "Rich, mature Swiss-style", bestFor: "Sandwiches, cheese boards" },
  { name: "Pondy Orange", style: "Smooth, mature and versatile", bestFor: "Grilled cheese, mac and cheese" },
  { name: "Grana Chéry", style: "Hard, aged and grate-ready", bestFor: "Grating, finishing, pasta" },
  { name: "Paneer", style: "Non-melting cooking cheese", bestFor: "Curries, grills, tikkas" },
  { name: "Skyr", style: "Thick, high-protein cultured dairy", bestFor: "Breakfast, bowls, healthy menus" },
];

const reasons = [
  { title: "Small-batch craft", text: "Consistent, handmade quality in every order." },
  { title: "Fresh and aged under one roof", text: "One supplier for your whole cheese list." },
  { title: "Made for your menu", text: "Custom portions and maturation profiles." },
  { title: "Bulk pricing tiers", text: "Better rates as your volume grows." },
  { title: "A responsive team", text: "Reach us by phone or WhatsApp and hear back within 24 hours." },
];

const steps = [
  "Send your request using the form or WhatsApp.",
  "Receive your price list and free samples.",
  "Place your first order. We share minimum order quantities with your price list.",
  "Move to recurring deliveries on a schedule that suits your kitchen.",
];

const compliance = [
  {
    icon: Snowflake,
    title: "Cold chain",
    text: "Every batch is dispatched to arrive at your kitchen between 2°C and 4°C.",
  },
  {
    icon: Truck,
    title: "Delivery",
    text: "Across India. Our team confirms your delivery timeline and order cut-off when we share your price list.",
  },
  {
    icon: ShieldCheck,
    title: "Food safety",
    text: "FSSAI State Licence No. 12424031000219, valid until 16 March 2029.",
  },
  {
    icon: Factory,
    title: "Made by",
    text: "Comatha Agro and Dairy Enterprises Pvt. Ltd., R.S. No. 16/3, Pondy to Vazhudavur Road, Perambai, Villupuram, Tamil Nadu 605109.",
  },
];

const faqs = [
  {
    q: "What is Le Pondicherry Cheese wholesale?",
    a: "It is bulk supply of our artisan cheeses to businesses. Restaurants, hotels, cafés, caterers, bakeries and retailers get wholesale pricing, cold-chain delivery and free samples before their first order.",
  },
  {
    q: "Which cheeses can I order?",
    a: "You can order all 13 cheeses in our range: Pizzaella, Fresh Mozzarella, Burrata, Bocconcini, Ricotta, Halloumi, Fetta, Baby Swiss, Daddy Swiss, Pondy Orange, Grana Chéry, Paneer and Skyr. Your price list shows pack sizes and bulk tiers.",
  },
  {
    q: "What is the minimum order?",
    a: "Minimum order quantities depend on the cheese and are shared with your price list. Our team will help you plan your first order around your menu and monthly volume.",
  },
  {
    q: "Do you deliver across India?",
    a: "Yes. We supply businesses across India and confirm your delivery timeline and order cut-off with your price list.",
  },
  {
    q: "How do you keep the cheese cold in transit?",
    a: "Our cold-chain logistics keep every order between 2°C and 4°C until it reaches your kitchen.",
  },
  {
    q: "How do free samples work?",
    a: "Submit the form and our team will contact you within 24 hours to arrange samples of the cheeses that suit your menu. Samples are available to food businesses.",
  },
  {
    q: "How is wholesale pricing set, and do you provide GST invoices?",
    a: "Pricing follows bulk tiers based on your monthly volume and is shared with your price list. Orders are invoiced as per applicable GST rules, and payment terms are agreed with our team based on your order volume.",
  },
  {
    q: "Are you FSSAI licensed?",
    a: "Yes. Our manufacturing unit holds FSSAI State Licence No. 12424031000219, valid until 16 March 2029.",
  },
  {
    q: "Can I buy a single pack for personal use?",
    a: "Yes. Single packs are sold in our online shop at lepondicheese.com/shop. Wholesale is for business orders.",
  },
  {
    q: "Can I customise portions or maturation?",
    a: "Yes. We can cut and pack cheese in portion sizes that suit your kitchen and, on selected cheeses, supply it at the maturity you prefer. Tell us your menu and monthly volume, and our team will confirm what we can arrange for you.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

const headingFont = { fontFamily: "var(--font-heading)" };

export default function WholesalePage() {
  const [status, setStatus] = useState<"idle" | "loading">("idle");
  const [modalOpen, setModalOpen] = useState(false);
  const [referenceId, setReferenceId] = useState("");
  const [dialCode, setDialCode] = useState("+91");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const allCountries = CountryList.getAll();
  const filteredCountries = search
    ? allCountries.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.dialCode.includes(search)
      )
    : allCountries;
  const selectedCountry = allCountries.find((c) => c.dialCode === dialCode);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");

    const formData = new FormData(e.target as HTMLFormElement);
    const payload = {
      businessName: formData.get("businessName"),
      businessType: formData.get("businessType"),
      email: formData.get("email"),
      dialCode: dialCode,
      mobile: formData.get("mobile") || "",
      volume: formData.get("volume") || "",
    };

    try {
      const res = await fetch(`${API_BASE_URL}/api/enquiries/wholesale`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("idle");
        setReferenceId(data.referenceId || "");
        setModalOpen(true);
        (e.target as HTMLFormElement).reset();
        setDialCode("+91");
      } else {
        console.error("Enquiry submission error:", data.message);
        setStatus("idle");
      }
    } catch (err) {
      console.error("Submit error:", err);
      setStatus("idle");
    }
  };

  const scrollToForm = () =>
    document
      .getElementById("wholesale-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <Seo
        title={SEO_TITLE}
        description={SEO_DESCRIPTION}
        path="/wholesale"
        schema={faqSchema}
      />
      <div className="min-h-screen bg-bg-cream-light pb-20 md:pb-0">
      {/* Dynamic Hero Banner */}
      <DynamicPageBanner
        pageKey="/wholesale"
        fallbackTitle="Wholesale & Partnerships"
        fallbackVariant="BannerAndBreadCrumb"
      />

      {/* Wholesale enquiries bar */}
      <div className="bg-brand-green text-white">
        <div className="container mx-auto px-4 py-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-center">
          <span className="font-semibold uppercase tracking-wide text-brand-gold">
            Wholesale enquiries:
          </span>
          <a href={`tel:${PHONE_PRIMARY.tel}`} className="hover:text-brand-gold-subtle transition-colors font-medium">
            {PHONE_PRIMARY.display}
          </a>
          <span className="text-white/40">·</span>
          <a href={`tel:${PHONE_SECONDARY.tel}`} className="hover:text-brand-gold-subtle transition-colors font-medium">
            {PHONE_SECONDARY.display}
          </a>
          <span className="text-white/40">·</span>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-brand-gold-subtle transition-colors font-medium"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {/* Hero + Form */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand-gold-subtle mb-4">
                Wholesale &amp; Partnerships
              </p>
              <h1
                className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6 text-text-primary leading-tight"
                style={headingFont}
              >
                Award-Winning Artisan Cheese, Born in Pondicherry
              </h1>
              <p className="text-text-secondary mb-8 leading-relaxed">
                Handcrafted in small batches and trusted by chefs. We supply
                restaurants, hotels, cafés, caterers and retail partners across
                India with fresh and aged cheeses, bulk pricing and cold-chain
                delivery.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="group inline-flex items-center justify-center gap-2 bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 shadow-xl hover:-translate-y-0.5"
                >
                  Request Free Samples
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </button>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 border-2 border-brand-green text-brand-green hover:bg-brand-green hover:text-white font-semibold text-sm px-8 py-3 rounded-full transition-all duration-300 hover:-translate-y-0.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              </div>
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-primary">
                {["Free samples", "Reply within 24 hours", "Delivery across India"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="text-brand-gold-subtle font-bold">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div id="wholesale-form" className="scroll-mt-28">
              <div className="bg-white p-8 md:p-10 rounded-sm shadow-xl border border-gray-200 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-gold-subtle to-transparent opacity-50"></div>
  
                <h3
                  className="text-3xl font-bold mb-2 text-brand-green"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Wholesale Inquiry
                </h3>
                <p className="text-md py-2 mb-6 text-text-secondary">
                  Fill out the form and our wholesale team will reach out within 24 hours.
                </p>
  
                <form className="space-y-6" onSubmit={handleSubmit}>
                  {/* Business Name + Type */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-text-primary/80 uppercase tracking-wide">
                        Business Name
                      </label>
                      <input
                        name="businessName"
                        type="text"
                        required
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 focus:border-brand-gold-subtle transition-all"
                        placeholder="Your business name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-text-primary/80 uppercase tracking-wide">
                        Business Type
                      </label>
                      <select
                        name="businessType"
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 focus:border-brand-gold-subtle transition-all text-gray-700"
                      >
                        <option>Restaurant / Cafe</option>
                        <option>Hotel / Resort</option>
                        <option>Retail Store</option>
                        <option>Event / Catering</option>
                      </select>
                    </div>
                  </div>
  
                  {/* Email */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-text-primary/80 uppercase tracking-wide">
                      Contact Email
                    </label>
                    <input
                      name="email"
                      type="email"
                      required
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 focus:border-brand-gold-subtle transition-all"
                      placeholder="vp.expansions@hopemarket.in"
                    />
                  </div>
  
                  {/* Mobile Number with Country Code */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-text-primary/80 uppercase tracking-wide">
                      Mobile Number
                    </label>
                    <div className="flex gap-2">
                      {/* Country code dropdown */}
                      <div className="relative shrink-0" ref={dropdownRef}>
                        <button
                          type="button"
                          onClick={() => { setDropdownOpen(!dropdownOpen); setSearch(""); }}
                          className="flex items-center gap-1.5 px-3 py-3 bg-gray-50 border border-gray-200 rounded-lg hover:border-brand-gold-subtle focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 transition-all text-sm h-full"
                          style={{ minWidth: "92px" }}
                        >
                          <span className="text-xl leading-none">{selectedCountry?.flag}</span>
                          <span className="font-medium text-gray-700">{dialCode}</span>
                          <svg className={`w-3 h-3 text-gray-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
  
                        {dropdownOpen && (
                          <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden">
                            <div className="p-2 border-b border-gray-100">
                              <input
                                autoFocus
                                type="text"
                                placeholder="Search country or code..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50"
                              />
                            </div>
                            <ul className="max-h-56 overflow-y-auto divide-y divide-gray-50">
                              {filteredCountries.length === 0 ? (
                                <li className="px-4 py-3 text-sm text-gray-400 text-center">No results found</li>
                              ) : (
                                filteredCountries.map((country, i) => (
                                  <li key={`${country.code}-${i}`}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDialCode(country.dialCode);
                                        setDropdownOpen(false);
                                        setSearch("");
                                      }}
                                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors text-left ${
                                        dialCode === country.dialCode ? "bg-brand-gold-subtle/10 font-semibold" : ""
                                      }`}
                                    >
                                      <span className="text-xl leading-none w-7 text-center">{country.flag}</span>
                                      <span className="flex-1 truncate text-gray-700">{country.name}</span>
                                      <span className="text-gray-400 font-mono text-xs">{country.dialCode}</span>
                                    </button>
                                  </li>
                                ))
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
  
                      <input
                        name="mobile"
                        type="tel"
                        maxLength={15}
                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 focus:border-brand-gold-subtle transition-all"
                        placeholder="9876543210"
                        pattern="[0-9\s\-()]+"
                      />
                    </div>
                  </div>
  
                  {/* Volume */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-text-primary/80 uppercase tracking-wide">
                      Expected Monthly Volume
                    </label>
                    <input
                      name="volume"
                      type="text"
                      placeholder="e.g., 10kg – 25kg"
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-gold-subtle/50 focus:border-brand-gold-subtle transition-all"
                    />
                  </div>
  
  
                  <button
                    type="submit"
                    className={`group inline-flex items-center justify-center gap-2 bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 shadow-xl hover:-translate-y-0.5 w-full md:w-auto min-w-[200px] ${status === "loading" ? "opacity-80 cursor-wait" : ""}`}
                    disabled={status === "loading"}
                  >
                    {status === "loading" ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="animate-spin h-5 w-5" />
                        Sending...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Submit Inquiry
                        <Send className="w-4 h-4" />
                      </span>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Intro */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <MotionContainer className="max-w-4xl mx-auto text-center" stagger>
            <MotionHeading
              className="text-3xl md:text-4xl font-bold mb-6 text-text-primary"
              style={headingFont}
            >
              Wholesale artisan cheese for restaurants, hotels and cafés
            </MotionHeading>
            <MotionText className="text-text-secondary mb-10 leading-relaxed">
              Le Pondicherry Cheese supplies wholesale artisan cheese to
              restaurants, hotels, cafés, caterers, bakeries and retailers
              across India. A Pondicherry-born brand, it handcrafts 13 fresh and
              aged cheeses in small batches in Tamil Nadu and delivers them
              cold-chain with bulk pricing tiers. For the recognition our
              cheeses have won, see our Awards &amp; Achievements page.
            </MotionText>
            <motion.div variants={fadeUp}>
              <h3 className="text-sm font-bold text-brand-green uppercase tracking-wider mb-4">
                We supply
              </h3>
              <ul className="flex flex-wrap justify-center gap-3">
                {customerTypes.map((type) => (
                  <li
                    key={type}
                    className="bg-white border border-gray-200 rounded-full px-5 py-2 text-sm text-text-primary shadow-sm"
                  >
                    {type}
                  </li>
                ))}
              </ul>
            </motion.div>
          </MotionContainer>
        </div>
      </section>

      {/* Wholesale range */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <MotionContainer className="text-center mb-10" stagger>
            <MotionHeading
              className="text-3xl md:text-4xl font-bold mb-4 text-text-primary"
              style={headingFont}
            >
              Our wholesale range
            </MotionHeading>
            <MotionText className="text-text-secondary">
              Prices are shared with your price list.
            </MotionText>
          </MotionContainer>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-brand-green text-white">
                  <tr>
                    <th scope="col" className="px-6 py-4 font-semibold uppercase tracking-wide">Cheese</th>
                    <th scope="col" className="px-6 py-4 font-semibold uppercase tracking-wide">Style</th>
                    <th scope="col" className="px-6 py-4 font-semibold uppercase tracking-wide">Best for</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {range.map((cheese) => (
                    <tr key={cheese.name} className="hover:bg-gray-50 transition-colors">
                      <th scope="row" className="px-6 py-4 font-bold text-text-primary whitespace-nowrap">
                        {cheese.name}
                      </th>
                      <td className="px-6 py-4 text-text-secondary">{cheese.style}</td>
                      <td className="px-6 py-4 text-text-secondary">{cheese.bestFor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Why kitchens choose */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <MotionHeading
            className="text-3xl md:text-4xl font-bold mb-10 text-text-primary text-center"
            style={headingFont}
          >
            Why kitchens choose Le Pondicherry
          </MotionHeading>
          <MotionContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" stagger>
            {reasons.map((reason) => (
              <motion.div
                key={reason.title}
                variants={fadeUp}
                className="flex items-start gap-3 border border-gray-200 p-6 bg-white rounded-lg shadow-sm"
              >
                <span className="text-brand-gold-subtle font-bold">✓</span>
                <div>
                  <h3 className="font-bold mb-1 text-text-primary">{reason.title}</h3>
                  <p className="text-sm text-text-secondary">{reason.text}</p>
                </div>
              </motion.div>
            ))}
          </MotionContainer>
        </div>
      </section>

      {/* How ordering works */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <MotionHeading
            className="text-3xl md:text-4xl font-bold mb-10 text-text-primary text-center"
            style={headingFont}
          >
            How ordering works
          </MotionHeading>
          <motion.ol
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}
          >
            {steps.map((step, i) => (
              <motion.li
                key={step}
                variants={fadeUp}
                className="text-center border border-gray-200 p-6 bg-white rounded-lg shadow-sm"
              >
                <span
                  className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-brand-gold text-[#1A1A1A] text-xl font-bold"
                  style={headingFont}
                >
                  {i + 1}
                </span>
                <p className="text-sm text-text-secondary">{step}</p>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </section>

      {/* Delivery, quality and compliance */}
      <section className="pb-20">
        <div className="container mx-auto px-4">
          <MotionHeading
            className="text-3xl md:text-4xl font-bold mb-10 text-text-primary text-center"
            style={headingFont}
          >
            Delivery, quality and compliance
          </MotionHeading>
          <MotionContainer className="grid grid-cols-1 md:grid-cols-2 gap-6" stagger>
            {compliance.map(({ icon: Icon, title, text }) => (
              <motion.div
                key={title}
                variants={fadeUp}
                className="flex items-start gap-4 border border-gray-200 p-6 bg-white rounded-lg shadow-sm"
              >
                <span className="shrink-0 flex items-center justify-center w-12 h-12 rounded-full bg-brand-gold-subtle/10 text-brand-gold-subtle">
                  <Icon className="w-6 h-6" />
                </span>
                <div>
                  <h3 className="font-bold mb-1 text-text-primary">{title}</h3>
                  <p className="text-sm text-text-secondary">{text}</p>
                </div>
              </motion.div>
            ))}
          </MotionContainer>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <MotionHeading
            className="text-3xl md:text-4xl font-bold mb-10 text-text-primary text-center"
            style={headingFont}
          >
            Frequently asked questions
          </MotionHeading>
          <MotionContainer className="space-y-4" stagger>
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <motion.div
                  key={faq.q}
                  variants={fadeUp}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden transition-all duration-300"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
                  >
                    <h3 className="font-semibold text-text-primary pr-8">{faq.q}</h3>
                    <svg
                      className={`w-5 h-5 shrink-0 text-brand-gold-subtle transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 animate-in fade-in slide-in-from-top-2 duration-300">
                      <p className="text-text-secondary leading-relaxed">{faq.a}</p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </MotionContainer>

          {/* Closing contact line */}
          <div className="mt-20 bg-brand-green rounded-2xl p-8 md:p-12 text-center text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
            <div className="relative z-10">
              <h3 className="text-2xl font-bold mb-4" style={headingFont}>
                Questions before you order?
              </h3>
              <p className="text-white/80 max-w-lg mx-auto leading-relaxed">
                Call{" "}
                <a href={`tel:${PHONE_PRIMARY.tel}`} className="font-semibold text-white hover:text-brand-gold-subtle transition-colors">
                  {PHONE_PRIMARY.display}
                </a>{" "}
                or{" "}
                <a href={`tel:${PHONE_SECONDARY.tel}`} className="font-semibold text-white hover:text-brand-gold-subtle transition-colors">
                  {PHONE_SECONDARY.display}
                </a>
                , or message us on{" "}
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-white underline underline-offset-4 hover:text-brand-gold-subtle transition-colors"
                >
                  WhatsApp
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
      </div>

      {/* Mobile sticky call / WhatsApp bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-[70] bg-white border-t border-gray-200 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] px-4 py-3 grid grid-cols-2 gap-3">
        <a
          href={`tel:${PHONE_PRIMARY.tel}`}
          className="inline-flex items-center justify-center gap-2 bg-brand-gold text-[#1A1A1A] font-semibold text-sm py-3 rounded-full"
        >
          <Phone className="w-4 h-4" />
          Call
        </a>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-brand-green text-white font-semibold text-sm py-3 rounded-full"
        >
          <MessageCircle className="w-4 h-4" />
          WhatsApp
        </a>
      </div>

      {/* Success Modal */}
      <SubmissionSuccessModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Inquiry Submitted!"
        message="Thank you for your wholesale inquiry. Our team will reach out to you within 24 hours."
        referenceId={referenceId}
      />
    </>
  );
}
