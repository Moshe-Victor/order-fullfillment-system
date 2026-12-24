import Link from "next/link";

import type { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";

// Every colour and size a product comes in, with its code. Each code opens its stock.
export function VariantTable({
  variants,
}: {
  variants: readonly ProductVariant[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Colour</th>
            <th className="px-4 py-2 font-medium">Size</th>
            <th className="px-4 py-2 font-medium">Code</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {variants.map(({ id, colour, size, code }) => (
            <tr key={id}>
              <td className="px-4 py-2">{colour}</td>
              <td className="px-4 py-2">{size}</td>
              <td className="px-4 py-2 font-mono">
                <Link
                  href={`/stock/${id}`}
                  className="underline decoration-muted-foreground/50 underline-offset-4 hover:decoration-current"
                >
                  {code}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
