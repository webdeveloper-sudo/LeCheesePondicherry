import { Link, useLocation } from "react-router-dom";

// Parent paths that are real pages; anything else in the trail is plain text
const LINKED_PATHS = new Set(["/portfolio/facility", "/blog", "/wholesale", "/contact", "/about"]);

/** Slim trail shown under the page banner, so it never covers the banner artwork. */
export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="relative z-10 bg-bg-cream-light border-b border-bg-cream">
      <ol className="container flex flex-wrap items-center gap-2 py-2.5 text-xs sm:text-sm text-text-secondary">
        <li>
          <Link to="/" className="hover:text-brand-green hover:underline">
            Home
          </Link>
        </li>
        {parts.map((part, index) => {
          const path = "/" + parts.slice(0, index + 1).join("/");
          const label = path === "/blog" ? "Blogs" : part.replace(/-/g, " ");
          const isLast = index === parts.length - 1;
          return (
            <li key={path} className="flex items-center gap-2 capitalize">
              <span aria-hidden="true" className="text-brand-gold">/</span>
              {isLast ? (
                <span aria-current="page" className="font-semibold text-brand-green">{label}</span>
              ) : LINKED_PATHS.has(path) ? (
                <Link to={path} className="hover:text-brand-green hover:underline">{label}</Link>
              ) : (
                <span>{label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
