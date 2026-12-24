"use client";

import { Trash2 } from "lucide-react";
import { startTransition, useActionState, useState } from "react";

import type {
  TransferChoices,
  TransferInput,
} from "@/modules/transfers/application/dtos/transfer-form.dto";
import { searchItemChoices } from "@/modules/transfers/application/search-transfers";
import { largestQuantity } from "@/modules/transfers/domain/entities/transfer-request.entity";
import { transferReasons } from "@/modules/transfers/domain/transfer-status";
import { reasonLabels } from "@/modules/transfers/ui/labels";
import { SearchPicker } from "@/shared/forms/search-picker";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface TransferFormState {
  error?: string;
}

interface FormLine {
  variantId: string;
  // What's in the box, which can be empty while someone is typing.
  quantity: string;
}

function toNumber(quantity: string): number {
  return /^\d+$/.test(quantity.trim()) ? Number(quantity) : 0;
}

// Asks for stock to move from one location to another.
export function TransferForm({
  choices,
  toLocationId,
  variantId,
  action,
}: {
  choices: TransferChoices;
  // Where the stock is going, if that's already known.
  toLocationId?: string;
  // An item to start with, when the form was opened from the low-stock list.
  variantId?: string;
  action: (
    state: TransferFormState,
    input: TransferInput,
  ) => Promise<TransferFormState>;
}) {
  const { locations } = choices;
  const [state, submit, isPending] = useActionState(action, {});
  const [to, setTo] = useState(
    locations.find(({ id }) => id === toLocationId)?.id ?? "",
  );
  // The warehouse comes first, so it's the usual place to send from.
  const [from, setFrom] = useState(
    locations.find(({ id }) => id !== to)?.id ?? "",
  );
  const [reason, setReason] = useState(
    variantId && locations.find(({ id }) => id === to)?.kind === "shop"
      ? "shop-running-low"
      : "",
  );
  const [lines, setLines] = useState<FormLine[]>(
    choices.items.some((item) => item.variantId === variantId)
      ? [{ variantId: variantId!, quantity: "1" }]
      : [],
  );
  const itemsById = new Map(
    choices.items.map((item) => [item.variantId, item]),
  );
  const fromName = locations.find(({ id }) => id === from)?.name;

  // Choosing something that's already there adds one more of it.
  function addItem(added: { variantId: string }) {
    setLines((current) =>
      current.some((line) => line.variantId === added.variantId)
        ? current.map((line) =>
            line.variantId === added.variantId
              ? { ...line, quantity: String(toNumber(line.quantity) + 1) }
              : line,
          )
        : [...current, { variantId: added.variantId, quantity: "1" }],
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const input: TransferInput = {
          fromLocationId: from,
          toLocationId: to,
          reason,
          items: lines.map((line) => ({
            variantId: line.variantId,
            quantity: toNumber(line.quantity),
          })),
        };
        startTransition(() => submit(input));
      }}
      className="space-y-6"
    >
      <section className="flex flex-wrap gap-x-6 gap-y-4 rounded-lg border p-4">
        <div className="space-y-1.5">
          <label htmlFor="from" className="block text-sm font-medium">
            From
          </label>
          <NativeSelect
            id="from"
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              if (event.target.value === to) setTo("");
            }}
          >
            {locations.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="to" className="block text-sm font-medium">
            To
          </label>
          <NativeSelect
            id="to"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            required
          >
            <NativeSelectOption value="" disabled>
              Choose a location
            </NativeSelectOption>
            {locations
              .filter(({ id }) => id !== from)
              .map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="reason" className="block text-sm font-medium">
            Reason
          </label>
          <NativeSelect
            id="reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
          >
            <NativeSelectOption value="" disabled>
              Choose a reason
            </NativeSelectOption>
            {transferReasons.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {reasonLabels[value]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-4">
        <h2 className="text-lg font-medium">Items</h2>
        <SearchPicker
          label="Find an item to add"
          placeholder="Search by name, colour, size or code"
          find={(search) => searchItemChoices(choices.items, search)}
          getKey={(item) => item.variantId}
          renderChoice={(item) => (
            <>
              <span>
                <span className="font-medium">{item.productName}</span>,{" "}
                {item.colour}, {item.size}
              </span>
              <span className="tabular-nums">
                {item.available[from] ?? 0} available
              </span>
            </>
          )}
          onChoose={addItem}
        />
        {lines.length > 0 ? (
          <ul aria-label="Items in this transfer" className="divide-y border-y">
            {lines.map((line) => {
              const item = itemsById.get(line.variantId);
              if (!item) return null;
              const name = `${item.productName}, ${item.colour}, ${item.size}`;
              const available = item.available[from] ?? 0;

              return (
                <li
                  key={line.variantId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm"
                >
                  <div className="basis-full sm:flex-1 sm:basis-0">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-muted-foreground">
                      {item.colour}, {item.size}
                    </p>
                  </div>
                  <p
                    className={cn(
                      toNumber(line.quantity) > available
                        ? "font-semibold text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {available} available at {fromName}
                  </p>
                  <Input
                    type="number"
                    aria-label={`Quantity of ${name}`}
                    min={1}
                    max={largestQuantity}
                    required
                    value={line.quantity}
                    onChange={(event) => {
                      const quantity = event.target.value;
                      setLines((current) =>
                        current.map((other) =>
                          other.variantId === line.variantId
                            ? { ...other, quantity }
                            : other,
                        ),
                      );
                    }}
                    className="w-20"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      setLines((current) =>
                        current.filter(
                          (other) => other.variantId !== line.variantId,
                        ),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Nothing added yet.
          </p>
        )}
      </section>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : "Request transfer"}
      </Button>
    </form>
  );
}
