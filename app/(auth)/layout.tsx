import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { buttonClasses } from "@/lib/ui/button-classes";
import { ICON_INLINE } from "@/lib/ui/styles";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Link
        href="/"
        className={buttonClasses({ variant: "ghost", size: "sm", className: "absolute left-4 top-4 z-10 sm:left-6 sm:top-6" })}
      >
        <ArrowLeft aria-hidden="true" className={ICON_INLINE} />
        <span>Back to homepage</span>
      </Link>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="mb-8">
          <BrandLogo />
        </div>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
