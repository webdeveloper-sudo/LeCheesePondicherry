"use client";

import { useState } from "react";
import { Link } from "react-router-dom";
import Icon3D from "@/components/ui/Icon3D";
import DynamicPageBanner from "@/components/DynamicPageBanner";
import {
  MotionContainer,
  MotionHeading,
  MotionText,
} from "@/components/ui/MotionPrimitives";
import { motion } from "framer-motion";
import { fadeUp } from "@/animations/variants";

const faqs = [
  {
    category: "Ordering & Portal",
    questions: [
      {
        q: "How do I create an account on the cheese portal?",
        a: "You can sign in using your Google account or your email address during the checkout process. This will automatically create your profile where you can see order history.",
      },
      {
        q: "Is my payment information secure?",
        a: "Yes, we use Razorpay for all our transactions. We do not store any credit card or banking information on our servers.",
      },
      {
        q: "What if I forget my login email?",
        a: "Please contact us at technicalhead@achariya.org with your order ID or phone number, and we will help you regain access.",
      },
    ],
  },
  {
    category: "Shipping & Delivery",
    questions: [
      {
        q: "How do you ship cheese in the heat?",
        a: "We use high-grade thermal insulation and gel packs. Every box is designed to maintain a safe temperature (2°C-8°C) for up to 72 hours in transit.",
      },
      {
        q: "What are the shipping charges?",
        a: "Shipping is calculated based on total weight and your delivery region. (e.g., TN & Pondicherry starts at ₹50/kg, while other regions vary between ₹70-₹110/kg).",
      },
      {
        q: "Which cities do you deliver to?",
        a: "We deliver PAN India, covering all major metros and most tier-1 cities.",
      },
    ],
  },
  {
    category: "Product & Storage",
    questions: [
      {
        q: "Are your cheeses vegetarian?",
        a: "Yes! 100% of Le Pondicherry cheeses are vegetarian. We use microbial rennet, never animal-derived enzymes.",
      },
      {
        q: "How should I store the cheese once it arrives?",
        a: "Transfer the cheese to your refrigerator immediately. Keep it in its original parchment or breathable wrap. Avoid plastic wrap as it 'suffocates' the cheese.",
      },
      {
        q: "My cheese has a bit of surface mold, is it spoiled?",
        a: "For hard cheeses like Cheddar, surface mold is natural and can be scraped off. For soft cheeses like Brie, white mold is part of the rind and is perfectly edible!",
      },
    ],
  },
  {
    category: "Wholesale & Business",
    questions: [
      {
        q: "Do you supply to hotels and cafes?",
        a: "Absolutely! We partner with premium establishments. Please visit our 'Wholesale' section to submit an inquiry for B2B pricing.",
      },
      {
        q: "Can I customize a gift hamper for my company?",
        a: "Yes, we offer corporate gifting solutions. You can choose specific assortments and add custom notes.",
      },
    ],
  },
];

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-bg-cream-light">
      {/* Dynamic Hero Banner */}
      <DynamicPageBanner
        pageKey="/faq"
        fallbackTitle="Frequently Asked Questions"
        fallbackVariant="BannerAndBreadCrumb"
      />

      <div className="max-w-4xl mx-auto px-4 py-14 md:py-16">
        <MotionContainer className="text-center mb-10" stagger>
          <Icon3D name="cheese" className="w-20 h-20 mx-auto mb-3 drop-shadow-lg" />
          <MotionHeading
            as="h2"
            className="text-3xl md:text-4xl text-text-primary mb-3"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            How can we help?
          </MotionHeading>
          <MotionText className="text-text-secondary max-w-2xl mx-auto">
            Everything you need to know about our handcrafted cheese, shipping
            logistics, and the AGOC portal.
          </MotionText>
        </MotionContainer>

        <div className="space-y-12">
          {faqs.map((cat, catIdx) => (
            <MotionContainer key={catIdx} stagger>
              <MotionHeading
                as="h3"
                className="text-2xl text-brand-green mb-4"
              >
                {cat.category}
              </MotionHeading>
              <MotionContainer className="space-y-4" stagger>
                {cat.questions.map((faq, faqIdx) => {
                  const id = `${catIdx}-${faqIdx}`;
                  const isOpen = openIndex === id;
                  return (
                    <motion.div
                      key={faqIdx}
                      variants={fadeUp}
                      className="soft-card overflow-hidden"
                    >
                      <button
                        onClick={() => setOpenIndex(isOpen ? null : id)}
                        aria-expanded={isOpen}
                        className="w-full flex items-center justify-between !rounded-[20px] p-5 text-left hover:bg-bg-cream-light transition-colors"
                      >
                        <span className="font-semibold text-text-primary pr-8">
                          {faq.q}
                        </span>
                        <svg
                          className={`w-5 h-5 shrink-0 text-brand-gold transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 9l-7 7-7-7"
                          />
                        </svg>
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-5 animate-in fade-in slide-in-from-top-2 duration-300">
                          <p className="text-text-secondary leading-relaxed">
                            {faq.a}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </MotionContainer>
            </MotionContainer>
          ))}
        </div>

        {/* Still have questions? */}
        <div className="mt-14 bg-brand-green rounded-3xl p-8 md:p-12 text-center text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="relative z-10">
            <h3
              className="text-2xl font-bold mb-4"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Still have questions?
            </h3>
            <p className="text-white/80 mb-8 max-w-lg mx-auto">
              Our team is here to help you choose the perfect cheese or assist
              with your portal queries.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/wholesale"
                className="group inline-flex items-center gap-2 bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 shadow-xl hover:-translate-y-0.5"
              >
                Wholesale Inquiry
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
              <a
                href="mailto:technicalhead@achariya.org"
                className="group inline-flex items-center gap-2 border border-white/40 text-white hover:border-brand-gold hover:text-brand-gold font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 backdrop-blur-sm hover:-translate-y-0.5"
              >
                Email Technical Support
                <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
