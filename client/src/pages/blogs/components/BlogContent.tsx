import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Video id of a YouTube link, or "" for any other link. */
export function youtubeId(url = ""): string {
  return url.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1] || "";
}

const OWN_SITE = /^https?:\/\/(?:www\.)?lepondicheese\.com(?=\/|$)/i;

function ContentLink({ href = "", children }: { href?: string; children?: ReactNode }) {
  const className = "text-brand-green underline break-words hover:text-[#C9A961] transition-colors";
  const path = href.replace(OWN_SITE, "") || "/";
  if (path.startsWith("/")) return <Link to={path} className={className}>{children}</Link>;
  if (path.startsWith("#")) return <a href={path} className={className}>{children}</a>;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}

/**
 * Blog text (markdown). The page shows the post title as its only h1, so a "#" heading in the text
 * becomes an h2. A YouTube link on a line of its own becomes a video player.
 */
export default function BlogContent({ content, title }: { content: string; title: string }) {
  const h2 = ({ children }: { children?: ReactNode }) => (
    <h2 className="text-2xl md:text-3xl font-bold text-[#1A1A1A] mt-10 mb-4 pb-2 border-b border-gray-100">{children}</h2>
  );
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: h2,
        h2,
        h3: ({ children }) => <h3 className="text-xl font-bold text-[#1A1A1A] mt-8 mb-3">{children}</h3>,
        h4: ({ children }) => <h4 className="text-lg font-bold text-[#1A1A1A] mt-6 mb-2">{children}</h4>,
        p: ({ node, children }) => {
          const only = node?.children.length === 1 ? node.children[0] : undefined;
          const video = only?.type === "element" && only.tagName === "a" ? youtubeId(String(only.properties.href || "")) : "";
          if (video) {
            return (
              <div className="my-8 aspect-video overflow-hidden rounded-xl bg-black shadow-lg">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${video}`}
                  title={`Video: ${title}`}
                  className="h-full w-full border-0"
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            );
          }
          return <p className="text-gray-600 leading-relaxed mb-6">{children}</p>;
        },
        ul: ({ children }) => <ul className="list-disc list-outside pl-6 mb-6 space-y-2 text-gray-600">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal list-outside pl-6 mb-6 space-y-2 text-gray-600">{children}</ol>,
        li: ({ children }) => <li className="text-gray-600 leading-relaxed">{children}</li>,
        strong: ({ children }) => <strong className="font-bold text-[#1A1A1A]">{children}</strong>,
        em: ({ children }) => <em className="italic text-gray-600">{children}</em>,
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-[#C9A961] pl-6 my-6 italic text-gray-500">{children}</blockquote>
        ),
        hr: () => <hr className="my-8 border-t border-gray-100" />,
        img: ({ src, alt }) => (
          <img
            src={typeof src === "string" ? src : undefined}
            alt={alt || title}
            className="my-8 aspect-[3/2] w-full rounded-xl object-cover shadow-lg"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ),
        // Wide tables scroll sideways inside their own box on phones
        table: ({ children }) => (
          <div className="my-8 overflow-x-auto rounded-xl border border-[#E8DFC8]" tabIndex={0} role="region" aria-label="Table">
            <table className="w-full border-collapse [&:has(th:nth-child(3))]:min-w-[520px] text-left text-sm">{children}</table>
          </div>
        ),
        th: ({ children }) => <th className="bg-brand-green px-4 py-3 font-semibold text-white">{children}</th>,
        td: ({ children }) => (
          <td className="border-t border-[#E8DFC8] bg-white px-4 py-3 align-top text-gray-600 first:font-semibold first:text-[#1A1A1A]">
            {children}
          </td>
        ),
        a: ({ href, children }) => <ContentLink href={href}>{children}</ContentLink>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
