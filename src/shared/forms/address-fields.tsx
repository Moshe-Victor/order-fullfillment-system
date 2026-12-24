import type { AddressInput } from "@/shared/domain/address";
import { Input } from "@/shared/ui/input";

const fields: {
  name: keyof AddressInput;
  label: string;
  className?: string;
}[] = [
  { name: "line1", label: "Address line 1" },
  { name: "line2", label: "Address line 2 (optional)" },
  { name: "town", label: "Town or city" },
  {
    name: "postcode",
    label: "Postcode",
    className: "max-w-32",
  },
];

// The boxes for a UK address. Read them back with `readAddress`.
export function AddressFields({ address }: { address: AddressInput | null }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ name, label, className }) => (
        <div key={name} className="space-y-1.5">
          <label htmlFor={name} className="block text-sm font-medium">
            {label}
          </label>
          <Input
            id={name}
            name={name}
            defaultValue={address?.[name]}
            autoComplete="off"
            maxLength={100}
            className={className}
          />
        </div>
      ))}
    </div>
  );
}

export function readAddress(form: FormData): AddressInput {
  const read = (name: keyof AddressInput) => String(form.get(name) ?? "");

  return {
    line1: read("line1"),
    line2: read("line2"),
    town: read("town"),
    postcode: read("postcode"),
  };
}
