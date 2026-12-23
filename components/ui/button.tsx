import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
export function Button({
  asChild,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      className={cn(
        "inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline",
        className,
      )}
      {...props}
    />
  );
}
