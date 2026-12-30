import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in | Bocharov Bureau" };

export default function LoginPage() {
  return (
    <div className="adm grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-20 py-56 max-lg:justify-center md:px-40 lg:pt-[30dvh]">
        <div className="mx-auto flex w-full max-w-adm-form flex-col gap-32">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
          <img src="/icon.svg" alt="Bocharov Bureau" width={48} height={48} className="lg:hidden" />
          <LoginForm />
        </div>
      </main>
      {/* The brand icon, cropped to fill the half. The middle of the crop is between the B and the blue square, so both stay in sight when it is narrow. */}
      <div aria-hidden="true" className="hidden overflow-hidden bg-adm-cream lg:block">
        <svg viewBox="87 137 977 987" preserveAspectRatio="xMidYMax slice" className="size-full">
          <path className="fill-adm-accent" d="M872 137h242v274H872z" />
          <path className="fill-adm-draft" d="M508 964h240v160H508z" />
          <circle cx="1157" cy="1113" r="453" fill="#ea130e" />
          <path d="M-900 943H851v22H-900zM850 137h24v987h-24z" />
          <path
            fillRule="evenodd"
            d="M276 330H598C678 330 740 390 740 465C740 519 712 560 671 581C726 602 763 654 763 714C763 797 697 862 611 862H276ZM392 429V542H565C598 542 620 519 620 486C620 452 598 429 565 429ZM393 633V758H575C611 758 635 733 635 696C635 658 611 633 575 633Z"
          />
        </svg>
      </div>
    </div>
  );
}
