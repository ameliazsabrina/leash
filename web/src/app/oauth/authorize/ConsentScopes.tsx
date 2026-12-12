import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import type { Scope } from "@/server/db/collections";

export function ConsentScopes({ scopes, text }: { scopes: Scope[]; text: Record<Scope, { title: string; body: string }> }) {
  return (
    <FieldSet>
      <FieldLegend variant="label">It may</FieldLegend>
      {scopes.map((s) => (
        <Field key={s} orientation="horizontal">
          <Checkbox id={`scope-${s}`} name="grant" value={s} defaultChecked disabled={s === "leash:read"} />
          <FieldContent>
            <FieldLabel htmlFor={`scope-${s}`}>{text[s].title}</FieldLabel>
            <FieldDescription>{text[s].body}</FieldDescription>
          </FieldContent>
        </Field>
      ))}
    </FieldSet>
  );
}
