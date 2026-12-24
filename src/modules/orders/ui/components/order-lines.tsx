import type { OrderLine } from "@/modules/orders/application/dtos/order-details.dto";
import { formatPence } from "@/shared/domain/money";
import { cn } from "@/shared/lib/utils";

// What's in an order, with the price of each line. For a draft, it also shows how many the sending
// location can still promise.
export function OrderLines({
  lines,
  available,
}: {
  lines: OrderLine[];
  // By variant id. Null once the order is confirmed.
  available: Record<string, number> | null;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted whitespace-nowrap">
          <tr>
            <th className="px-4 py-2 font-medium">Item</th>
            <th className="px-4 py-2 text-right font-medium">Price</th>
            <th className="px-4 py-2 text-right font-medium">Quantity</th>
            {available && (
              <th className="px-4 py-2 text-right font-medium">Available</th>
            )}
            <th className="px-4 py-2 text-right font-medium">Cost</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {lines.map((line) => (
            <tr key={line.variantId}>
              <td className="px-4 py-2">
                <span className="font-medium">{line.productName}</span>
                <span className="block text-muted-foreground">
                  {line.colour}, {line.size} ({line.code})
                </span>
              </td>
              <td className="px-4 py-2 text-right tabular-nums">
                {formatPence(line.unitPricePence)}
              </td>
              <td className="px-4 py-2 text-right tabular-nums">
                {line.quantity}
              </td>
              {available && (
                <td
                  className={cn(
                    "px-4 py-2 text-right tabular-nums",
                    line.quantity > (available[line.variantId] ?? 0) &&
                      "font-semibold text-destructive",
                  )}
                >
                  {available[line.variantId] ?? 0}
                </td>
              )}
              <td className="px-4 py-2 text-right tabular-nums">
                {formatPence(line.unitPricePence * line.quantity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
