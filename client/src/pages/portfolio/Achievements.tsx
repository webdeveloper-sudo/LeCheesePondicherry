import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { ArrowRight, Award, ChevronDown, Handshake, Medal } from "lucide-react";
import DynamicPageBanner from "@/components/DynamicPageBanner";
import Seo from "@/components/Seo";
import {
  MotionContainer,
  MotionHeading,
  MotionText,
} from "@/components/ui/MotionPrimitives";
import { fadeUp } from "@/animations/variants";
import { SHOP_PATH, productPath } from "@/seo/seoConfig";
import pondyOrange from "@/assets/images/products/LE PONDICHERRY CHEESE_PACKEGING/CHEDDAR CHEESE/CHEDDAR CHEESE_Front_result.webp";

// Copy from src/assets/content/sneka-achievements.md

const CLOUDINARY = "https://res.cloudinary.com/dn743e2bt/image/upload";
const IMAGES = {
  // Bundled: the Google Drive link for this photo gets blocked in some browsers
  pondyOrange,
  babySwiss: `${CLOUDINARY}/v1792494767/lepondicheese.com/products/BABY_SWISS_Front_result_1792494763871_nhl0vz.webp`,
  grana: `${CLOUDINARY}/v1792494660/lepondicheese.com/products/GRANA_CHERY_Front_result_1792494656206_o3x456.webp`,
  daddySwiss: `${CLOUDINARY}/v1792494727/lepondicheese.com/products/DADDY_SWISS_Front_result_1792494725077_hjt59t.webp`,
};

type AwardLevel = "gold" | "silver" | "bronze" | "finalist";

interface Achievement {
  number: string;
  year: string;
  event: string;
  level: AwardLevel;
  award: string;
  cheese: string;
  eventDetail?: string;
  tagline: string;
  paragraphs: string[];
  closing?: string;
  nudges: string[];
  cta: string;
  productSlug: string;
  image: string;
}

const achievements: Achievement[] = [
  {
    number: "01",
    year: "2023",
    event: "International Cheese & Dairy Awards",
    level: "silver",
    award: "Silver Award",
    cheese: "Pondy Orange",
    tagline: "Distinctive character. Thoughtful craftsmanship. International recognition.",
    paragraphs: [
      "Pondy Orange marked a proud milestone for Le Pondicherry Cheese by receiving a Silver Award at the 2023 International Cheese & Dairy Awards in the Farmhouse/Traditional Cheese category.",
      "This recognition celebrates a cheese that represents our passion for developing distinctive varieties while respecting the craft and traditions that make cheese-making an art. It stands as an important moment in our journey of creating cheeses with character and bringing our work to the attention of a wider cheese-loving community.",
      "For us, this Silver Award is not simply a medal. It is a reminder of the dedication behind every stage of our cheese-making journey - from the ingredients we work with to the care that goes into creating the finished cheese.",
    ],
    closing: "A little taste of tradition. A proud moment of recognition.",
    nudges: [
      "Hungry for a taste of award-winning character? Admiring it won't satisfy your cravings!",
      "Stop craving. Start shopping.",
    ],
    cta: "Shop Pondy Orange Cheese Now",
    productSlug: "pondyorange",
    image: IMAGES.pondyOrange,
  },
  {
    number: "02",
    year: "2023",
    event: "International Cheese & Dairy Awards",
    level: "gold",
    award: "Gold Award",
    cheese: "Baby Swiss",
    tagline: "An exceptional milestone for a distinctive favourite.",
    paragraphs: [
      "Baby Swiss earned a Gold Award at the 2023 International Cheese & Dairy Awards, marking a significant achievement in the Le Pondicherry Cheese story.",
      "This recognition added another proud chapter to our pursuit of excellence in cheese-making. Baby Swiss represents our continued exploration of distinctive cheese styles and our commitment to creating products that invite people to experience cheese beyond the ordinary.",
      "The Gold Award remains a memorable milestone in our journey - one that inspires us to continue refining our craft, celebrating the individuality of each variety and introducing more people to the pleasure of discovering exceptional cheese.",
    ],
    closing: "Because sometimes, the most memorable food experiences begin with a single, beautifully crafted bite.",
    nudges: [
      "A gold-winning cheese deserves a place on your plate, not just on your screen.",
      "You've admired the award. Now let your taste buds do the judging.",
    ],
    cta: "Shop Baby Swiss Cheese Now",
    productSlug: "baby-swiss",
    image: IMAGES.babySwiss,
  },
  {
    number: "03",
    year: "2024",
    event: "The Cheese Board Awards",
    level: "silver",
    award: "Silver Award",
    cheese: "Baby Swiss",
    tagline: "Recognition that adds another chapter to our story.",
    paragraphs: [
      "Following its Gold Award recognition in 2023, Baby Swiss received a Silver Award at The Cheese Board Awards 2024.",
      "This achievement added another milestone to the story of Baby Swiss and to the growing collection of recognitions earned by Le Pondicherry Cheese. Each recognition offers an opportunity to celebrate our progress, reflect on our craftsmanship and continue building a collection of cheeses with their own distinctive identities.",
      "We believe that creating exceptional cheese is a continuous journey of learning, dedication and attention to detail. Baby Swiss's recognition in 2024 is another proud reminder of that philosophy.",
    ],
    closing: "One cheese. Two years of recognition. A journey that continues.",
    nudges: ["You've read its award-winning story. Now imagine that first bite. Tempted yet?"],
    cta: "Shop Baby Swiss Cheese Now",
    productSlug: "baby-swiss",
    image: IMAGES.babySwiss,
  },
  {
    number: "04",
    year: "2024",
    event: "The Cheese Board Awards",
    level: "bronze",
    award: "Bronze Award",
    cheese: "Grana Chéry",
    tagline: "Distinctive by nature. Recognised with pride.",
    paragraphs: [
      "Grana Chéry received a Bronze Award at The Cheese Board Awards 2024, marking an important achievement for this distinctive member of our cheese collection.",
      "Every cheese has its own personality, and our journey is about celebrating that individuality through thoughtful craftsmanship. The recognition of Grana Chéry reflects another meaningful step in our effort to create cheeses that offer something different to curious food lovers, passionate home cooks and those who appreciate the finer details of flavour.",
      "This Bronze Award is a proud addition to our journey - and an invitation to discover the character of Grana Chéry for yourself.",
    ],
    nudges: [
      "A cheese with character deserves a place on your plate, not just on your reading list. Don't you think?",
      "Your next cheese favourite could be just a click away",
    ],
    cta: "Shop Grana Chéry Cheese Now",
    productSlug: "grana-chery",
    image: IMAGES.grana,
  },
  {
    number: "05",
    year: "2024",
    event: "The Cheese Board Awards",
    level: "bronze",
    award: "Bronze Award",
    cheese: "Daddy Swiss",
    tagline: "Another proud milestone. Another reason to celebrate our craft.",
    paragraphs: [
      "Daddy Swiss received a Bronze Award at The Cheese Board Awards 2024, adding another achievement to the Le Pondicherry Cheese collection.",
      "We see every recognition as a celebration of the people, processes and passion that contribute to our cheese-making journey. Daddy Swiss's award represents another memorable moment in our continued pursuit of quality and our ambition to create a diverse range of cheeses for people who enjoy exploring new tastes and textures.",
      "From everyday cheese moments to thoughtfully prepared meals and special occasions, we believe that good cheese has a way of making food more memorable.",
    ],
    closing: "Your next cheese discovery could be closer than you think.",
    nudges: ["Let's be honest - your next meal could use a little award-winning company. So, why are you still just reading about it?"],
    cta: "Shop Daddy Swiss Cheese Now",
    productSlug: "daddy-swiss",
    image: IMAGES.daddySwiss,
  },
  {
    number: "06",
    year: "2024",
    event: "The Cheese Board Awards",
    level: "silver",
    award: "Silver Award",
    cheese: "Grana Chéry",
    tagline: "Recognised again. Celebrated for its distinctive identity.",
    paragraphs: [
      "Grana Chéry received a Silver Award at The Cheese Board Awards 2024, adding another proud recognition to its story.",
      "Alongside its Bronze Award recognition at the same awards, this Silver Award is an important entry in the achievements recorded for Grana Chéry. Together, these distinctions make it a notable part of our award gallery and reflect the breadth of recognition associated with our cheese collection.",
      "At Le Pondicherry Cheese, we celebrate these milestones while remaining focused on what matters most: the craft of making cheese, the experience of discovering it and the pleasure of sharing it around the table.",
    ],
    closing: "A recognised name in our journey. A cheese worth exploring on your plate.",
    nudges: [
      "Two awards to admire. One delicious reason to stop scrolling and start exploring.",
      "Let's turn that curiosity into something delicious!",
    ],
    cta: "Shop Grana Chéry Cheese Now",
    productSlug: "grana-chery",
    image: IMAGES.grana,
  },
  {
    number: "07",
    year: "2025",
    event: "The First Indian Cheese Festival",
    eventDetail: "15 September 2025 | National Dairy Development Board, Anand",
    level: "finalist",
    award: "Finalist",
    cheese: "Ripened Baby Swiss Cheese",
    tagline: "Celebrating Indian cheese-making on a national platform.",
    paragraphs: [
      "Ripened Baby Swiss Cheese was named a finalist at The First Indian Cheese Festival 2025, held at the National Dairy Development Board in Anand on 15 September 2025.",
      "This recognition marked a meaningful milestone in our journey, placing Ripened Baby Swiss among the finalists at an event dedicated to celebrating cheese in India.",
      "For Le Pondicherry Cheese, this achievement represents an opportunity to celebrate the growing interest in cheese-making and the creativity, dedication and expertise contributing to the Indian cheese landscape.",
      "Being named a finalist strengthened our pride in the journey we are building - one shaped by a passion for cheese, a commitment to our craft and the ambition to create distinctive products for an evolving community of cheese lovers.",
    ],
    closing: "A national milestone. A proud moment for our journey. A reason to discover the cheese behind the recognition.",
    nudges: ["It's made it to the finals. How long will it remain on your reading list? Go discover it!"],
    cta: "Shop Ripened Baby Swiss Cheese Now",
    productSlug: "baby-swiss",
    image: IMAGES.babySwiss,
  },
];

type Filter = "all" | AwardLevel;

const LEVELS: Record<AwardLevel, { label: string; coin: string; chip: string; ink: string }> = {
  gold: {
    label: "Gold",
    coin: "conic-gradient(from 210deg, #FFF0B8, #FAB519, #B97F06, #FFE08A, #E9A30C, #FFF0B8)",
    chip: "linear-gradient(135deg, #FFE08A, #FAB519)",
    ink: "#051F44",
  },
  silver: {
    label: "Silver",
    coin: "conic-gradient(from 210deg, #F8FAFC, #A8B4C4, #E8EDF3, #7C8BA0, #D5DCE5, #F8FAFC)",
    chip: "linear-gradient(135deg, #F8FAFC, #C5CFDB)",
    ink: "#051F44",
  },
  bronze: {
    label: "Bronze",
    coin: "conic-gradient(from 210deg, #F6CFA6, #B8743A, #EDB583, #8F5423, #D9975F, #F6CFA6)",
    chip: "linear-gradient(135deg, #F6CFA6, #D9975F)",
    ink: "#2A1405",
  },
  finalist: {
    label: "Finalist",
    coin: "conic-gradient(from 210deg, #17407A, #051F44, #1F4F91, #051F44, #17407A)",
    chip: "linear-gradient(135deg, #17407A, #0A2A57)",
    ink: "#FAB519",
  },
};

const FILTERS: Filter[] = ["all", "gold", "silver", "bronze", "finalist"];
const YEARS = [...new Set(achievements.map((item) => item.year))];
const countFor = (filter: Filter) =>
  filter === "all" ? achievements.length : achievements.filter((item) => item.level === filter).length;

const heading = { fontFamily: "var(--font-heading)" };
const EASE = [0.22, 1, 0.36, 1] as const;
const IN_VIEW = { once: true, amount: 0.1 };
const reveal: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};
const revealMedia: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASE } },
};

const primaryButton =
  "group inline-flex items-center justify-center gap-2 bg-brand-gold hover:bg-brand-gold-subtle text-[#1A1A1A] text-center font-semibold text-sm px-6 sm:px-8 py-3.5 rounded-full transition-all duration-300 shadow-xl hover:-translate-y-0.5";
const arrow = <ArrowRight className="w-4 h-4 flex-shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />;

/** The fixed site header changes height by breakpoint, so sticky elements follow its real size. */
const useHeaderOffset = () => {
  const [offset, setOffset] = useState(130);
  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) return;
    const update = () => setOffset(Math.round(header.getBoundingClientRect().bottom));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return offset;
};

const AwardSeal: React.FC<{ item: Achievement }> = ({ item }) => {
  const { coin, ink } = LEVELS[item.level];
  const pathId = `award-seal-${item.number}`;
  return (
    <div
      className="relative w-24 h-24 md:w-28 md:h-28 rounded-full shadow-[0_14px_34px_rgba(0,0,0,0.45)] ring-2 ring-white/40"
      style={{ background: coin }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-[spin_24s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id={pathId} d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text fill={ink} fontSize="7.5" fontWeight="700" fontFamily="var(--font-body)">
          <textPath href={`#${pathId}`} textLength="234" lengthAdjust="spacing">
            {`${item.award.toUpperCase()} • ${item.year} • `.repeat(2)}
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center" style={{ color: ink }}>
        {item.level === "finalist" ? <Award size={30} /> : <Medal size={30} />}
      </span>
    </div>
  );
};

/** Product photo that tilts toward a mouse pointer, with a soft gold light following it. */
const AwardMedia: React.FC<{ item: Achievement; flip: boolean }> = ({ item, flip }) => {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const tilt = { stiffness: 160, damping: 18 };
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [6, -6]), tilt);
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-6, 6]), tilt);
  const lightX = useTransform(pointerX, [0, 1], ["0%", "100%"]);
  const lightY = useTransform(pointerY, [0, 1], ["0%", "100%"]);
  const light = useMotionTemplate`radial-gradient(380px circle at ${lightX} ${lightY}, rgba(250,181,25,0.3), transparent 65%)`;

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - box.left) / box.width);
    pointerY.set((event.clientY - box.top) / box.height);
  };
  const handleLeave = () => {
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  return (
    <div className="group/media" style={{ perspective: 1100 }} onPointerMove={handleMove} onPointerLeave={handleLeave}>
      <motion.div className="relative" style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-bg-cream-light shadow-[0_30px_70px_rgba(0,0,0,0.45)]">
          <img
            src={item.image}
            alt={`${item.cheese} - ${item.award}, ${item.event} ${item.year}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-transform duration-700 group-hover/media:scale-105 motion-reduce:transform-none"
          />
          <motion.div
            className="absolute inset-0 opacity-0 group-hover/media:opacity-100 transition-opacity duration-300 pointer-events-none"
            style={{ background: light }}
          />
        </div>
        <div
          className={`absolute -bottom-6 right-3 ${flip ? "lg:right-auto lg:-left-6" : "lg:-right-6"}`}
          style={{ transform: "translateZ(45px)" }}
        >
          <AwardSeal item={item} />
        </div>
      </motion.div>
    </div>
  );
};

const YearMarker: React.FC<{ item: Achievement }> = ({ item }) => (
  <motion.div
    id={`award-year-${item.year}`}
    variants={reveal}
    initial="hidden"
    whileInView="visible"
    viewport={IN_VIEW}
    className="relative mb-10 lg:mb-14 lg:text-center"
  >
    <span
      className="hidden lg:block absolute left-1/2 -translate-x-1/2 -top-14 text-[11rem] leading-none text-white/[0.05] select-none pointer-events-none"
      style={heading}
      aria-hidden="true"
    >
      {item.year}
    </span>
    <p
      className="relative -ml-12 lg:ml-0 inline-block bg-brand-gold text-brand-green text-xl md:text-2xl font-bold px-5 py-1.5 rounded-full shadow-[0_0_30px_rgba(250,181,25,0.35)]"
      style={heading}
    >
      {item.year}
    </p>
    <p className="relative mt-3 lg:mx-auto lg:w-fit lg:px-4 lg:rounded-full lg:bg-brand-green text-white/80 text-sm uppercase tracking-wider font-medium">
      {item.event}
    </p>
  </motion.div>
);

const TimelineEntry: React.FC<{
  item: Achievement;
  index: number;
  reached: boolean;
  active: boolean;
  startsYear: boolean;
}> = ({ item, index, reached, active, startsYear }) => {
  const [open, setOpen] = useState(false);
  const flip = index % 2 === 1;
  const [lead, ...rest] = item.paragraphs;
  const storyId = `award-story-${item.number}`;

  return (
    <li data-award={item.number} aria-current={active ? "step" : undefined} className="relative pl-12 lg:pl-0 pb-16 lg:pb-24">
      {startsYear && <YearMarker item={item} />}

      <div className="relative lg:grid lg:grid-cols-2 lg:gap-x-24 lg:items-start">
        {/* Spine node */}
        <span className="absolute -left-7 lg:left-1/2 top-6 -translate-x-1/2 z-10 flex items-center justify-center" aria-hidden="true">
          {active && <span className="absolute w-10 h-10 rounded-full bg-brand-gold/40 animate-ping motion-reduce:hidden" />}
          <span
            className={`relative w-10 h-10 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-colors duration-500 ${
              reached ? "bg-brand-gold border-brand-gold text-brand-green" : "bg-brand-green border-white/25 text-white/70"
            }`}
          >
            {item.number}
          </span>
        </span>

        <motion.div
          variants={revealMedia}
          initial="hidden"
          whileInView="visible"
          viewport={IN_VIEW}
          className={`mb-12 lg:mb-0 max-w-md lg:max-w-none ${flip ? "lg:order-2" : ""}`}
        >
          <AwardMedia item={item} flip={flip} />
        </motion.div>

        <motion.article
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={IN_VIEW}
          className={`min-w-0 rounded-3xl border bg-white/[0.04] p-6 md:p-8 transition-colors duration-500 ${
            active ? "border-brand-gold/50" : "border-white/10"
          } ${flip ? "lg:order-1" : ""}`}
        >
          <p className="text-brand-gold uppercase tracking-wider font-semibold text-xs md:text-sm mb-2">
            {item.year} | {item.event}
          </p>
          {item.eventDetail && <p className="text-white/70 text-sm mb-2">{item.eventDetail}</p>}
          <span
            className="inline-flex items-center gap-1.5 mt-2 mb-4 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
            style={{ background: LEVELS[item.level].chip, color: LEVELS[item.level].ink }}
          >
            {item.level === "finalist" ? <Award size={14} aria-hidden="true" /> : <Medal size={14} aria-hidden="true" />}
            {item.award}
          </span>
          <h3 className="text-3xl md:text-4xl text-white mb-3" style={heading}>
            {item.cheese}
          </h3>
          <p className="text-brand-gold text-lg font-medium mb-5">{item.tagline}</p>
          <p className="text-white/80 leading-relaxed">{lead}</p>

          {/* Stays in the DOM when collapsed so the full story is still in the page source */}
          <div
            id={storyId}
            inert={!open}
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${
              open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              {rest.map((text) => (
                <p key={text} className="text-white/80 leading-relaxed mt-4">
                  {text}
                </p>
              ))}
            </div>
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={storyId}
            onClick={() => setOpen((value) => !value)}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-gold hover:text-white transition-colors"
          >
            {open ? "Show Less" : "Read the Full Story"}
            <ChevronDown size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>

          {item.closing && (
            <p className="border-l-4 border-brand-gold pl-4 mt-6 text-white text-lg" style={heading}>
              {item.closing}
            </p>
          )}
          <div className="mt-6 pt-6 border-t border-white/10 space-y-1">
            {item.nudges.map((text) => (
              <p key={text} className="text-white font-medium">
                {text}
              </p>
            ))}
          </div>
          <Link to={productPath(item.productSlug)} className={`${primaryButton} mt-6`}>
            {item.cta}
            {arrow}
          </Link>
        </motion.article>
      </div>
    </li>
  );
};

const Achievements: React.FC = () => {
  const headerOffset = useHeaderOffset();
  const [filter, setFilter] = useState<Filter>("all");
  const [activeNumber, setActiveNumber] = useState(achievements[0].number);
  const [navShown, setNavShown] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const visible = achievements.filter((item) => filter === "all" || item.level === filter);
  const activeIndex = Math.max(0, visible.findIndex((item) => item.number === activeNumber));
  const activeItem = visible[activeIndex];

  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 60%", "end 60%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const cometTop = useTransform(progress, [0, 1], ["0%", "100%"]);

  // The entry crossing the middle of the screen is the active one
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNumber((entry.target as HTMLElement).dataset.award!);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    list.querySelectorAll("[data-award]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [filter]);

  // CSS sticky can't work on this site (html and body both set overflow), so the
  // year navigator is fixed and only shown while the timeline is under the header
  useEffect(() => {
    const update = () => {
      const list = listRef.current;
      if (!list) return;
      const box = list.getBoundingClientRect();
      const line = headerOffset + 80;
      setNavShown(box.top < line && box.bottom > line);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headerOffset, filter]);

  const scrollToElement = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY - headerOffset - 80;
    window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const chooseFilter = (next: Filter) => {
    setFilter(next);
    const first = achievements.find((item) => next === "all" || item.level === next);
    if (first) setActiveNumber(first.number);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-white min-h-screen" style={{ "--award-header": `${headerOffset}px` } as React.CSSProperties}>
        <Seo
          title="Our Achievements | Le Pondicherry Cheese"
          description="Explore the awards and recognition earned by Le Pondicherry Cheese, from international cheese competitions to The First Indian Cheese Festival."
          path="/portfolio/achievements"
        />

        <DynamicPageBanner
          pageKey="/portfolio/achievements"
          fallbackTitle="Our Achievements"
          fallbackVariant="BannerAndBreadCrumb"
        />

        {/* ── Introduction ─────────────────────────────────────────────────── */}
        <div className="bg-pattern">
          <section className="py-16 md:py-24">
            <div className="container mx-auto px-4 max-w-6xl grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <MotionContainer className="lg:col-span-7" stagger>
                <MotionText className="text-brand-gold uppercase tracking-wider mb-3 font-medium text-sm">
                  Le Pondicherry Cheese
                </MotionText>
                <MotionHeading as="h2" className="text-4xl md:text-5xl text-brand-green mb-4" style={heading}>
                  Our Achievements. Our Pride. Our Journey.
                </MotionHeading>
                <MotionText className="text-brand-green text-xl font-medium mb-7">
                  Crafted with Passion. Recognised with Pride.
                </MotionText>
                <MotionText className="text-text-primary text-lg mb-4 leading-relaxed">
                  Great cheese is crafted with patience. Exceptional cheese earns recognition.
                </MotionText>
                <MotionText className="text-text-primary mb-4 leading-relaxed">
                  At Le Pondicherry Cheese, every award tells a story - a story of dedication, attention to detail and an unwavering passion for the art of cheese-making.
                </MotionText>
                <MotionText className="text-text-primary mb-4 leading-relaxed">
                  Our journey has taken our cheeses from our own craft-led production to the stage of international cheese competitions, industry awards and national recognition. Each milestone celebrates the distinctive character of our cheeses and inspires us to keep exploring the possibilities of flavour, texture and craftsmanship.
                </MotionText>
                <MotionText className="text-text-primary mb-4 leading-relaxed">
                  From the celebrated character of Pondy Orange to the distinctive appeal of Baby Swiss and Grana Chéry, these recognitions represent meaningful moments in our continuing journey.
                </MotionText>
                <MotionText className="text-text-primary mb-4 leading-relaxed">
                  For us, awards are more than accolades. They are milestones that encourage us to keep creating cheeses worth discovering, sharing and remembering.
                </MotionText>
                <MotionText className="text-brand-green text-lg font-medium mb-8 leading-relaxed">
                  Every recognition has a story. Every cheese has a character. And every bite has something extraordinary to offer.
                </MotionText>
                <motion.div variants={fadeUp}>
                  <a
                    href="#awards"
                    className={primaryButton}
                    onClick={(event) => {
                      event.preventDefault();
                      chooseFilter("all");
                      scrollToElement("awards");
                    }}
                  >
                    Explore Our Awards
                    {arrow}
                  </a>
                </motion.div>
              </MotionContainer>

              {/* Award summary: choosing a medal jumps to those awards on the timeline */}
              <motion.div
                variants={revealMedia}
                initial="hidden"
                whileInView="visible"
                viewport={IN_VIEW}
                className="lg:col-span-5 rounded-3xl bg-brand-green text-white p-6 md:p-8 shadow-2xl"
              >
                <p className="text-5xl md:text-6xl text-brand-gold" style={heading}>
                  {YEARS[0]} - {YEARS[YEARS.length - 1]}
                </p>
                <p className="mt-2 mb-6 text-white/80">{achievements.length} recognitions across {YEARS.length} years</p>
                <ul className="divide-y divide-white/10 border-t border-white/10">
                  {(["gold", "silver", "bronze", "finalist"] as AwardLevel[]).map((level) => (
                    <li key={level}>
                      <button
                        type="button"
                        onClick={() => {
                          chooseFilter(level);
                          scrollToElement("awards");
                        }}
                        className="group w-full flex items-center gap-4 py-3.5 text-left hover:bg-white/5 focus-visible:bg-white/5 transition-colors"
                      >
                        <span
                          className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center ring-1 ring-white/30 transition-transform duration-500 group-hover:rotate-[20deg]"
                          style={{ background: LEVELS[level].coin, color: LEVELS[level].ink }}
                        >
                          {level === "finalist" ? <Award size={18} aria-hidden="true" /> : <Medal size={18} aria-hidden="true" />}
                        </span>
                        <span className="flex-1 font-medium">{LEVELS[level].label}</span>
                        <span className="text-2xl text-brand-gold" style={heading}>
                          {countFor(level)}
                        </span>
                        <ArrowRight size={16} className="text-white/60 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </section>
        </div>

        {/* ── Award timeline ───────────────────────────────────────────────── */}
        <section id="awards" className="relative bg-brand-green text-white pt-16 md:pt-24 pb-20 md:pb-28 overflow-x-clip scroll-mt-36 md:scroll-mt-44">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(700px 500px at 85% 8%, rgba(250,181,25,0.13), transparent 70%), radial-gradient(700px 600px at 10% 55%, rgba(250,181,25,0.08), transparent 70%)",
            }}
            aria-hidden="true"
          />

          <div className="relative container mx-auto px-4 max-w-6xl">
            <motion.div variants={reveal} initial="hidden" whileInView="visible" viewport={IN_VIEW} className="text-center">
              <h2 className="text-3xl md:text-5xl text-white mb-4" style={heading}>
                Our Award-Winning Journey
              </h2>
              <div className="w-24 h-1 bg-brand-gold mx-auto" />
            </motion.div>

            {/* Medal filter */}
            <div role="group" aria-label="Filter achievements by award" className="mt-8 flex flex-wrap justify-center gap-2">
              {FILTERS.map((option) => {
                const selected = filter === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => chooseFilter(option)}
                    className={`relative px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                      selected ? "border-brand-gold text-brand-green" : "border-white/20 text-white hover:border-white/50"
                    }`}
                  >
                    {selected && (
                      <motion.span layoutId="award-filter" className="absolute inset-0 rounded-full bg-brand-gold" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                    )}
                    <span className="relative">
                      {option === "all" ? "All" : LEVELS[option].label} ({countFor(option)})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Year navigator: follows the visitor down the timeline */}
            <AnimatePresence>
              {navShown && (
              // Left-aligned on desktop, where the round header logo hangs over the centre
              <motion.nav
                aria-label="Jump to award year"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="fixed z-30 inset-x-4 lg:right-auto lg:left-6 mx-auto lg:mx-0 w-fit top-[calc(var(--award-header)+0.75rem)] overflow-hidden flex items-center gap-1 rounded-full bg-brand-green/90 backdrop-blur-md border border-white/20 p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
              >
                {YEARS.map((year) => {
                  const available = visible.some((item) => item.year === year);
                  const current = activeItem?.year === year;
                  return (
                    <button
                      key={year}
                      type="button"
                      disabled={!available}
                      aria-current={current ? "true" : undefined}
                      onClick={() => scrollToElement(`award-year-${year}`)}
                      className={`px-3 sm:px-4 py-1.5 rounded-full text-sm font-bold transition-colors ${
                        current ? "bg-brand-gold text-brand-green" : "text-white hover:bg-white/10"
                      } disabled:opacity-30 disabled:hover:bg-transparent`}
                    >
                      {year}
                    </button>
                  );
                })}
                <span className="px-3 text-xs sm:text-sm text-white/80 border-l border-white/20 whitespace-nowrap">
                  <span className="font-bold text-white">{String(activeIndex + 1).padStart(2, "0")}</span> / {String(visible.length).padStart(2, "0")}
                  <span className="hidden md:inline"> &nbsp;{activeItem?.cheese}</span>
                </span>
                <motion.span
                  className="absolute left-0 right-0 bottom-0 h-0.5 bg-brand-gold origin-left"
                  style={{ scaleX: scrollYProgress }}
                  aria-hidden="true"
                />
              </motion.nav>
              )}
            </AnimatePresence>

            <div ref={listRef} className="relative mt-12 lg:mt-16">
              {/* Spine: fills with gold as the visitor scrolls */}
              <div className="absolute left-5 lg:left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-white/15 rounded-full" aria-hidden="true">
                <motion.div className="absolute inset-0 origin-top rounded-full bg-gradient-to-b from-brand-gold-subtle to-brand-gold" style={{ scaleY: progress }} />
                <motion.div
                  className="absolute left-1/2 w-3.5 h-3.5 -ml-[7px] -mt-[7px] rounded-full bg-brand-gold shadow-[0_0_18px_6px_rgba(250,181,25,0.55)]"
                  style={{ top: cometTop }}
                />
              </div>

              <motion.ol key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="relative">
                {visible.map((item, index) => (
                  <TimelineEntry
                    key={item.number}
                    item={item}
                    index={index}
                    reached={index <= activeIndex}
                    active={index === activeIndex}
                    startsYear={index === 0 || visible[index - 1].year !== item.year}
                  />
                ))}
              </motion.ol>

              {/* The spine ends at the partnership that follows the awards */}
              <div className="relative h-8" aria-hidden="true">
                <span className="absolute left-5 lg:left-1/2 -bottom-6 -translate-x-1/2 z-10 w-12 h-12 rounded-full bg-brand-gold text-brand-green flex items-center justify-center shadow-[0_0_30px_rgba(250,181,25,0.45)]">
                  <Handshake size={22} />
                </span>
              </div>
            </div>

            {/* ── Partnerships ─────────────────────────────────────────────── */}
            <MotionContainer
              stagger
              className="rounded-3xl border border-brand-gold/40 bg-[#0A2A57] px-6 pt-12 pb-8 md:px-10 md:pb-10 lg:grid lg:grid-cols-2 lg:gap-x-16"
            >
              <div>
                <MotionText className="text-brand-gold uppercase tracking-wider font-semibold text-sm mb-4">
                  Partnerships &amp; Industry Recognition
                </MotionText>
                <MotionHeading as="h2" className="text-3xl md:text-5xl mb-6" style={heading}>
                  NOICE | A Partnership Built on Shared Values
                </MotionHeading>
                <motion.div variants={fadeUp} className="mb-5">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-gold text-brand-green">
                    <Handshake size={14} aria-hidden="true" />
                    Proud Partner Recognition
                  </span>
                </motion.div>
                <MotionText className="text-white font-medium mb-6 lg:mb-0">
                  Recognised Organisation: Comatha Agro and Dairy Enterprises Private Limited
                </MotionText>
              </div>
              <div>
                <MotionText className="text-white text-lg mb-4 leading-relaxed">
                  Meaningful partnerships are built on trust, shared values and a common vision for the future.
                </MotionText>
                <MotionText className="text-white/80 mb-4 leading-relaxed">
                  Our partnership recognition from NOICE represents an important part of our wider industry journey. Beyond awards and competition results, we value the relationships that support collaboration, innovation and reliability.
                </MotionText>
                <MotionText className="text-white/80 mb-6 leading-relaxed">
                  At Le Pondicherry Cheese, we believe that progress comes from building strong connections with organisations that share our commitment to quality and a better food future. This recognition reflects the importance we place on partnerships as we continue to grow, develop our capabilities and create more opportunities for people to discover our products.
                </MotionText>
                <MotionText className="border-l-4 border-brand-gold pl-4 my-6 text-white text-lg" style={heading}>
                  Good things are crafted with care. Greater things grow through collaboration.
                </MotionText>
                <MotionText className="text-white font-medium mb-6">
                  You've discovered our partnerships. Now discover what we're passionate about making.
                </MotionText>
                <motion.div variants={fadeUp}>
                  <Link to="/about" className={primaryButton}>
                    Discover Our Story
                    {arrow}
                  </Link>
                </motion.div>
              </div>
            </MotionContainer>
          </div>
        </section>

        {/* ── Closing CTA ──────────────────────────────────────────────────── */}
        <section className="py-20 md:py-24 bg-yellow-gradient">
          <div className="container mx-auto px-4 max-w-6xl grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <MotionContainer stagger>
              <MotionText className="text-brand-green uppercase tracking-widest text-sm font-semibold mb-4">
                Every Award Tells a Story. Every Cheese Invites a Discovery.
              </MotionText>
              <MotionHeading as="h2" className="text-4xl md:text-6xl text-brand-green mb-8" style={heading}>
                Now, Here's the Delicious Part.
              </MotionHeading>
              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row lg:flex-col gap-4 items-stretch sm:items-center lg:items-start">
                <Link to={SHOP_PATH} className="group inline-flex items-center justify-center gap-2 bg-brand-green text-white hover:bg-brand-green/90 font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 shadow-xl hover:-translate-y-0.5">
                  Explore Our Cheese Collection
                  {arrow}
                </Link>
                <Link to={SHOP_PATH} className="group inline-flex items-center justify-center gap-2 border-2 border-brand-green text-brand-green hover:bg-brand-green hover:text-white font-semibold text-sm px-8 py-3.5 rounded-full transition-all duration-300 hover:-translate-y-0.5">
                  Find Your Next Favourite Cheese
                  {arrow}
                </Link>
              </motion.div>
            </MotionContainer>
            <MotionContainer stagger>
              <MotionText className="text-brand-green mb-4 leading-relaxed">
                You've explored the awards, discovered the milestones and met some of the cheeses that have shaped our journey.
              </MotionText>
              <MotionText className="text-brand-green mb-4 leading-relaxed">
                But reading about great cheese is only half the pleasure. The other half begins with that first bite.
              </MotionText>
              <MotionText className="text-brand-green mb-4 leading-relaxed">
                Imagine the possibilities: a thoughtfully prepared cheeseboard, a favourite recipe made more memorable, or a new cheese discovered and shared with the people you love.
              </MotionText>
              <MotionText className="text-brand-green mb-4 leading-relaxed">
                Let's face it - cheese looks tempting on a screen, but your taste buds deserve the real thing!
              </MotionText>
              <MotionText className="text-brand-green mb-6 leading-relaxed">
                You've read the stories. You've seen the awards. Now, isn't it time to put your curiosity on a plate?
              </MotionText>
              <MotionText className="text-brand-green text-2xl mb-6" style={heading}>
                Your next delicious discovery is waiting.
              </MotionText>
              <MotionText className="text-brand-green/80 text-sm">
                Le Pondicherry Cheese - Crafted with passion. Recognised with pride. Made to be discovered.
              </MotionText>
            </MotionContainer>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
};

export default Achievements;
