import type { Metadata } from "next";
import "@fontsource-variable/source-serif-4/standard.css";
import "@fontsource-variable/source-serif-4/standard-italic.css";
import "@fontsource-variable/inter/standard.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Attack playground · Agent-X",
  description: "Compare the same agent actions with Guard Off and Guard On.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
