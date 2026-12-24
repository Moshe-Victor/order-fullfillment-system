import type { OrderLine } from "@/modules/orders/application/dtos/order-details.dto";
import { formatPence } from "@/shared/domain/money";

// What's in an order, with the price of each line.
export function OrderLines({ lines }: { lines: OrderLine[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted whitespace-nowrap">
          <tr>
            <th className="px-4 py-2 font-medium">Item</th>
            <th className="px-4 py-2 text-right font-medium">Price</th>
            <th className="px-4 py-2 text-right font-medium">Quantity</th>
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
