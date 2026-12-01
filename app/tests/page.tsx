import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { TestLabClient } from "@/components/tests/TestLabClient";

export const metadata: Metadata = {
  title: "Test Lab — Timed Coding Mock Tests & Placement Quizzes",
  description:
    "Create and take timed coding mock tests from the verified CodeForge problem bank, or practice aptitude, DSA, CS fundamentals, and code output quizzes.",
  alternates: {
    canonical: "/tests",
  },
  openGraph: {
    title: `Test Lab | ${siteConfig.name}`,
    description:
      "Timed coding mock tests and placement-pattern MCQs with instant local execution and detailed analytics.",
    url: `${siteConfig.url}/tests`,
  },
};

export default function TestsPage() {
  return <TestLabClient />;
}
