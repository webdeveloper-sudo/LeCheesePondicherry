// Blog URLs and search details. Also used at build time by vite-plugin-seo.ts,
// so this file must not import images or other assets.
import { SITE_NAME, SITE_URL, type PageSeo } from "./seoConfig";

export const BLOGS_PATH = "/blogs";

export interface BlogSeo extends PageSeo {
  slug: string;
  /** The h1 on the page. */
  headline: string;
  image: string;
  datePublished: string;
}

/** Posts with their own search title and description; they are also prerendered at build time. */
export const BLOG_SEO: BlogSeo[] = [
  {
    slug: "artisanal-cheese-making-process",
    path: `${BLOGS_PATH}/artisanal-cheese-making-process`,
    headline: "How Is Artisanal Cheese Made? Understanding the Cheesemaking Process",
    title: "How Is Artisanal Cheese Made? 8 Steps of Cheesemaking",
    description:
      "Discover the 8 stages of the artisanal cheese making process, from milk selection and fermentation to curd formation and ageing, with Le Pondicherry Cheese.",
    image: "/images/blogs/artisanal-cheese-making-process/cheesemaker-holding-aged-cheese.webp",
    datePublished: "2026-12-23",
  },
];

/** Posts that were rewritten under a new URL: old slug -> new slug. */
export const BLOG_REDIRECTS: Record<string, string> = {
  "farm-to-fromage": "artisanal-cheese-making-process",
};

export const getBlogSeo = (slug?: string) => BLOG_SEO.find((b) => b.slug === slug);

const plainText = (markdown: string) =>
  markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();

/** Reads the "### question" + answer pairs under "## Frequently Asked Questions". */
export function blogFaq(content: string) {
  const section = content.split(/^## Frequently Asked Questions\s*$/im)[1]?.split(/^## /m)[0] || "";
  return section
    .split(/^### /m)
    .slice(1)
    .map((part) => {
      const [question, ...answer] = part.split("\n");
      return { question: question.replace(/^\d+\.\s*/, "").trim(), answer: plainText(answer.join("\n")) };
    })
    .filter((f) => f.question && f.answer);
}

/** Structured data for Google: the article, its breadcrumb and its questions. */
export function blogSchema(seo: BlogSeo, content: string): object[] {
  const url = `${SITE_URL}${seo.path}`;
  const { headline } = seo;
  const organization = { "@type": "Organization", name: SITE_NAME, url: SITE_URL };
  const crumb = (position: number, name: string, item: string) => ({ "@type": "ListItem", position, name, item });
  const faq = blogFaq(content);
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline,
      description: seo.description,
      image: [`${SITE_URL}${seo.image}`],
      datePublished: seo.datePublished,
      author: organization,
      publisher: organization,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [crumb(1, "Home", SITE_URL), crumb(2, "Blogs", `${SITE_URL}${BLOGS_PATH}`), crumb(3, headline, url)],
    },
    ...(faq.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          },
        ]
      : []),
  ];
}
