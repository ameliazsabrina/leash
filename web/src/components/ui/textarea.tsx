import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-md border-[1.5px] border-ink bg-white px-3 py-2 text-sm outline-none transition-[box-shadow] duration-150 placeholder:text-ink/40 focus-visible:shadow-[3px_3px_0_0_var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:bg-red/15",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
