import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-11 w-full min-w-0 rounded-md border-[1.5px] border-ink bg-white px-3 py-1 text-sm tabular-nums outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink/40 focus-visible:shadow-[3px_3px_0_0_var(--color-ink)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:bg-red/15 aria-invalid:border-ink",
        className
      )}
      {...props}
    />
  )
}

export { Input }
