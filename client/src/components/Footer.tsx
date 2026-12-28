import { Link } from "react-router-dom";
import logo from "@/assets/images/logo.webp";
import { File, Mail, Map, Phone } from "lucide-react";
import fssai from "@/assets/document/lpc-fssai-certifcation.pdf";
import { FssaiLogo, HalalLogo } from "./CertLogos";

const HALAL_CERT_URL =
  "https://drive.google.com/file/d/1GWWCalfGQSH-8-eIE00gyp0EMEVkAwig/view?usp=sharing";
export default function Footer() {
  return (
    <footer className="bg-brand-green-subtle text-white">
      {/* Newsletter Section */}
      {/* <div className="bg-[#F5E6D3] py-16">
        <div className="container mx-auto px-4 text-center">
          <h3
            className="text-3xl text-text-primary mb-4 font-bold"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            The Perfect Gift for Cheese Lovers
          </h3>
          <p className="text-text-primary mb-6 max-w-md mx-auto font-medium">
            Get exclusive recipes, pairing guides, and early access to new
            flavors.
            <span className="font-bold text-brand-green">
              {" "}
              10% off your first order!
            </span>
          </p>
          <div className="max-w-md mx-auto">
            <NewsletterForm />
          </div>
        </div>
      </div> */}

      {/* Main Footer */}
      <div className="py-12 md:py-16">
        <div className="container mx-auto px-6 md:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 md:gap-8 text-center md:text-left">
            {/* Brand */}

            <div className="flex flex-col items-center md:items-start">
              <Link to="/">
                <div className="relative w-32 h-32 md:w-36 md:h-36 mb-6 hover:scale-105 transition-transform duration-300 overflow-hidden rounded-full border p-1 bg-white border-gray-100 shadow-sm">
                  <img
                    src={logo}
                    alt="Le Pondicherry Cheese Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
              </Link>
              <p className="text-white/90 text-sm mb-4 leading-relaxed max-w-xs">
                Le Pondicherry Cheese is an artisanal cheese brand born where
                rich dairy heritage meets refined European cheese-making
                traditions—in the historic coastal town of Pondicherry
              </p>
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <a
                  href={fssai}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View Le Pondicherry Cheese FSSAI Certification (PDF)"
                  aria-label="View Le Pondicherry Cheese FSSAI Certification (PDF, opens in a new tab)"
                  className="text-sm flex gap-2 items-center underline underline-offset-4 font-medium text-brand-gold-subtle bg-white/5 py-1 pl-1 pr-3 rounded-full"
                >
                  <FssaiLogo className="w-7 h-7" />
                  FSSAI Certified <File size={15} />
                </a>
                <a
                  href={HALAL_CERT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View Le Pondicherry Cheese Halal Certification"
                  aria-label="View Le Pondicherry Cheese Halal Certification (opens in a new tab)"
                  className="text-sm flex gap-2 items-center underline underline-offset-4 font-medium text-brand-gold-subtle bg-white/5 py-1 pl-1 pr-3 rounded-full"
                >
                  <HalalLogo className="w-7 h-7" />
                  Halal Certified <File size={15} />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h5 className="footer-header font-bold mb-6 text-[#C9A961] uppercase tracking-widest text-sm">
                Shop
              </h5>
              <ul className="space-y-4 text-sm text-white/90">
                <li>
                  <Link
                    to="/buy-cheese-online"
                    className="hover:text-brand-gold-subtle transition-colors"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    All Cheeses
                  </Link>
                </li>
                <li>
                  <Link
                    to="/buy-cheese-online?category=aged"
                    className="hover:text-brand-gold-subtle transition-colors"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    Aged Cheeses
                  </Link>
                </li>
                <li>
                  <Link
                    to="/buy-cheese-online?category=fresh"
                    className="hover:text-brand-gold-subtle transition-colors"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    Fresh Cheeses
                  </Link>
                </li>
                <li>
                  <Link
                    to="/buy-cheese-online?category=specialty"
                    className="hover:text-brand-gold-subtle transition-colors"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    Specialty Cheeses
                  </Link>
                </li>
                <li>
                  <Link
                    to="/buy-cheese-online?category=melting"
                    className="hover:text-brand-gold-subtle transition-colors"
                    onClick={() => window.scrollTo(0, 0)}
                  >
                    Melting & Basics
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h5 className="footer-header font-bold mb-6 text-brand-gold-subtle uppercase tracking-widest text-sm">
                Quick Links
              </h5>
              <ul className="space-y-4 text-sm text-white/90">
                <li>
                  <Link
                    to="/cheese-cooking-challenge"
                    className="text-[#FAB519] font-bold hover:text-white transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Cooking Challenge</span>
                    <span className="px-1.5 py-0.2 bg-[#FAB519] text-[#051F44] text-[10px] font-extrabold rounded">WIN 🛵</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/blog"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    Blogs
                  </Link>
                </li>
                <li>
                  <Link
                    to="/process"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    Our Facility
                  </Link>
                </li>
                <li>
                  <Link
                    to="/gallery"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    Gallery
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    Visit Us
                  </Link>
                </li>
                <li>
                  <Link
                    to="/wholesale"
                    className="hover:text-brand-gold-subtle transition-colors"
                  >
                    Wholesale
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div className="flex flex-col items-center md:items-start">
              <h5 className="footer-header font-bold mb-6 text-brand-gold-subtle uppercase tracking-widest text-sm">
                Contact
              </h5>
              <address className="not-italic space-y-3 text-sm text-white/90">
                <div className="flex items-start gap-3">
                  {" "}
                  {/* Changed to items-center */}
                  <div className="flex items-center justify-center w-8 h-8 p-1.5 rounded-full backdrop-blur-sm border border-white/40 text-brand-gold-subtle hover:bg-brand-gold-subtle hover:text-brand-green hover:border-brand-gold-subtle transition-all duration-300 hover:-translate-y-1 shadow-md hover:shadow-lg group flex-shrink-0">
                    <Map className="w-5 h-5" />{" "}
                    {/* Fixed size, no flex classes */}
                  </div>
                  <div className="min-h-[28px] flex items-center">
                    {" "}
                    {/* Uniform height container */}
                    <p className="leading-relaxed">
                      No: 16/3, Pondy to Vazhudavaur Road, Perambai, Villupuram,
                      Tamilnadu - 605109
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-8 h-8 p-1.5 rounded-full backdrop-blur-sm border border-white/40 text-brand-gold-subtle hover:bg-brand-gold-subtle hover:text-brand-green hover:border-brand-gold-subtle transition-all duration-300 hover:-translate-y-1 shadow-md hover:shadow-lg group flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <a
                    href="mailto:vp.expansions@hopemarket.in"
                    className="hover:text-brand-gold-subtle transition-colors font-medium min-h-[28px] flex items-center"
                  >
                    vp.expansions@hopemarket.in
                  </a>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-8 h-8 p-1.5 rounded-full backdrop-blur-sm border border-white/40 text-brand-gold-subtle hover:bg-brand-gold-subtle hover:text-brand-green hover:border-brand-gold-subtle transition-all duration-300 hover:-translate-y-1 shadow-md hover:shadow-lg group flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="flex gap-1 min-h-[28px] flex items-center flex-wrap">
                    <a href="tel:+918438892532" className="hover:text-brand-gold-subtle transition-colors font-medium">+91 84388 92532</a>
                    <span>,</span>
                    <a href="tel:+917200504628" className="hover:text-brand-gold-subtle transition-colors font-medium">+91 72005 04628</a>
                  </div>
                </div>
              </address>
              {/* Social Icons */}
              <div className="flex justify-center md:justify-start gap-5 mt-8">
                {[
                  {
                    href: "https://www.facebook.com/profile.php?id=61582680524556#",
                    path: "M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z",
                  },
                  {
                    href: "https://www.instagram.com/lepondicherrycheese",
                    path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z",
                  },
                  {
                    href: "https://www.youtube.com/@lepondicherrycheese",
                    path: "M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z",
                  },
                  {
                    href: "https://www.linkedin.com/company/le-pondicherry-cheese",
                    path: "M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z",
                  },
                ].map((social, i) => (
                  <a
                    key={i}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center w-10 h-10 rounded-full backdrop-blur-sm border border-white/40 text-brand-gold-subtle hover:bg-brand-gold-subtle hover:text-brand-green hover:border-brand-gold-subtle transition-all duration-300 hover:-translate-y-1 shadow-md hover:shadow-lg group"
                  >
                    <svg
                      className="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d={social.path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10 py-8 bg-black/10">
        <div className="container mx-auto px-6 md:px-8 flex flex-col md:flex-row justify-between items-center text-sm text-white/80">
          <p>© 2026 Le Pondicherry Cheese. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-6 mt-6 md:mt-0 font-medium">
            <Link
              to="/refund-policy"
              className="hover:text-brand-gold-subtle transition-colors"
            >
              Refund Policy
            </Link>
            <Link
              to="/return-policy"
              className="hover:text-brand-gold-subtle transition-colors"
            >
              Return Policy
            </Link>
            <Link
              to="/shipping-policy"
              className="hover:text-brand-gold-subtle transition-colors"
            >
              Shipping Policy
            </Link>
            <Link
              to="/privacy-policy"
              className="hover:text-brand-gold-subtle transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms-of-service"
              className="hover:text-brand-gold-subtle transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
