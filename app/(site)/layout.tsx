import { FloatingCta } from "@/components/ds";

/** Public site: every page gets the floating «Book a call». /admin has its own layout without it. */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <FloatingCta />
    </>
  );
}
