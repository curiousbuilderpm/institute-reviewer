import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-page py-12">
      <EmptyState title="We couldn't find that page" action={<Link href="/schools" className="btn-primary">Explore nurseries & schools</Link>}>
        The institution may have been renamed, or the link is incomplete.
      </EmptyState>
    </div>
  );
}
