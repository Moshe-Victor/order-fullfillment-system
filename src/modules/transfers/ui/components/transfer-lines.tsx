import type { TransferLine } from "@/modules/transfers/application/dtos/transfer-details.dto";
import { cn } from "@/shared/lib/utils";

// What's in a transfer. Once it has arrived, it also shows how many were counted.
export function TransferLines({
  lines,
  hasArrived,
}: {
  lines: TransferLine[];
  hasArrived: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table
        aria-label="Items in this transfer"
        className="w-full text-left text-sm"
      >
        <thead className="bg-muted whitespace-nowrap">
          <tr>
            <th className="px-4 py-2 font-medium">Item</th>
            <th className="px-4 py-2 text-right font-medium">
              {hasArrived ? "Sent" : "Quantity"}
            </th>
            {hasArrived && (
              <th className="px-4 py-2 text-right font-medium">Arrived</th>
            )}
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
                {line.quantity}
              </td>
              {hasArrived && (
                <td
                  className={cn(
                    "px-4 py-2 text-right tabular-nums",
                    line.receivedQuantity !== line.quantity &&
                      "font-semibold text-destructive",
                  )}
                >
                  {line.receivedQuantity}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
