import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/utils/utils";

const styles = cva(
  "inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-6 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white hover:bg-forest",
        light: "bg-cream text-forest hover:bg-white",
        outline: "border border-current text-forest hover:bg-white",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);
export function Button({
  asChild,
  variant,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "primary" | "light" | "outline";
}) {
  const Tag = asChild ? Slot : "button";
  return <Tag className={cn(styles({ variant }), className)} {...props} />;
}
