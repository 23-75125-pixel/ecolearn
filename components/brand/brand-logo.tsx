import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { INTERACTIVE } from "@/lib/ui/styles";

export function BrandLogo({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 rounded-md", INTERACTIVE)}
      aria-label="Eco Learn home"
    >
      <Image
        src="/ecolearn-logo.png"
        alt="Eco Learn"
        width={1536}
        height={1024}
        quality={90}
        className="h-9 w-auto object-contain"
        priority
      />
    </Link>
  );
}
