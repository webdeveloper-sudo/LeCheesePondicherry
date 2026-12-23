import DynamicPageBanner from "@/components/DynamicPageBanner";
import { BlogsGrid } from "./components/BlogsGrid";

export default function AllBlogs() {
  return (
    <div className="min-h-screen bg-pattern">
      {/* Dynamic Hero Banner */}
      <DynamicPageBanner
        // The banner is saved under this key in the admin panel; it is not the page URL
        pageKey="/stories"
        fallbackTitle="The Cheese Blog"
        fallbackVariant="BannerAndBreadCrumb"
      />

      {/* Post Grid */}
      <div className="py-16">
        <BlogsGrid />
      </div>
    </div>
  );
}
