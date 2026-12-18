import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackVirtualPageView } from "@/lib/gtm";

/**
 * Sends one page view per route change (GTM "virtual_page_view" + Meta PageView).
 * In-app navigation does not reload the page, so without this GTM and Meta never see
 * pages such as /thank-you. Render it after the routes so the page has set its title.
 */
export default function RouteTracker() {
  const { pathname } = useLocation();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    // Same path again (e.g. React StrictMode re-running effects) is not a new page view
    if (lastTracked.current === pathname) return;
    const isInitialLoad = lastTracked.current === null;
    lastTracked.current = pathname;
    trackVirtualPageView(pathname, isInitialLoad);
  }, [pathname]);

  return null;
}
