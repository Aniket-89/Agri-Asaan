import { notFound } from "next/navigation";

// Any address under a language that no page matches: show the app's own
// "not found" page (app/[lang]/not-found.tsx) inside the normal frame.
export default function MissingPage() {
  notFound();
}
