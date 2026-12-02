import Link from "next/link";
import { buttonClasses } from "@/lib/ui/button-classes";
import { BORDER, SUBTEXT, TITLE } from "@/lib/ui/styles";
import { cn } from "@/lib/utils/cn";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <div className={cn("rounded-md p-6", BORDER)}>
        <p className={cn(SUBTEXT, "font-mono text-xs")}>404</p>
        <h1 className={cn(TITLE, "mt-1 text-2xl")}>Page not found</h1>
        <p className={cn(SUBTEXT, "mt-2 leading-6")}>
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
        <Link href="/" className={buttonClasses({ className: "mt-6" })}>
          Go to home
        </Link>
      </div>
    </div>
  );
}
