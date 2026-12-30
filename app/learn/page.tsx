import type { Metadata } from "next";
import { Lessons } from "@/components/Lessons";

export const metadata: Metadata = { title: "Before you sign" };

export default function Page() {
  return <Lessons />;
}
