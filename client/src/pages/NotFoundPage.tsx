import { Link } from "react-router-dom";
import EmptyState from "@/components/ui/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] bg-pattern flex items-center justify-center py-16 px-4">
      <EmptyState
        as="h1"
        icon="mouse"
        title="Lost in the Caves?"
        text="Looks like a mouse got to this page first. It has moved on, or never existed."
        className="soft-card w-full max-w-lg px-6 py-12"
      >
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
        <Link to="/buy-cheese-online" className="btn btn-secondary">
          Browse Our Cheeses
        </Link>
      </EmptyState>
    </div>
  );
}
