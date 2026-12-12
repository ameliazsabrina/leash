import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "btn group/button shrink-0 whitespace-nowrap outline-none select-none aria-invalid:bg-red [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-yellow text-ink",
        outline: "bg-white text-ink",
        secondary: "bg-paper text-ink",
        destructive: "bg-red text-ink",
        ghost: "border-transparent bg-transparent shadow-none hover:translate-0 hover:bg-ink/5 hover:shadow-none active:translate-0",
        link: "min-h-0 border-0 bg-transparent px-0 shadow-none underline underline-offset-4 hover:translate-0 hover:shadow-none active:translate-0",
      },
      size: {
        default: "",
        sm: "min-h-9 px-3 text-xs",
        xs: "min-h-7 px-2 text-xs",
        lg: "min-h-12 px-6",
        icon: "size-11 min-h-0 px-0",
        "icon-sm": "size-9 min-h-0 px-0",
        "icon-xs": "size-7 min-h-0 px-0",
        "icon-lg": "size-12 min-h-0 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
