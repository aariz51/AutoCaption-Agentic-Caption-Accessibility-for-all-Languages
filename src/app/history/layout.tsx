import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "History",
  description: "View your caption generation history",
};

export default function HistoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
