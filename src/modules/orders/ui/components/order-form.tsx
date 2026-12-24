"use client";

import { Trash2 } from "lucide-react";
import { startTransition, useActionState, useState } from "react";

import type { OrderDetails } from "@/modules/orders/application/dtos/order-details.dto";
import type {
  CustomerChoice,
  ItemChoice,
  OrderChoices,
  OrderInput,
} from "@/modules/orders/application/dtos/order-form.dto";
import {
  searchCustomerChoices,
  searchItemChoices,
} from "@/modules/orders/application/search-choices";
import { largestQuantity } from "@/modules/orders/domain/entities/draft-order.entity";
import {
  calculateOrderTotals,
  type OrderMethod,
} from "@/modules/orders/domain/order-totals";
import { OrderTotalsList } from "@/modules/orders/ui/components/order-totals";
import { SearchPicker } from "@/modules/orders/ui/components/search-picker";
import { methodLabels } from "@/modules/orders/ui/labels";
import { formatPence } from "@/shared/domain/money";
import { AddressFields, readAddress } from "@/shared/forms/address-fields";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface OrderFormState {
  error?: string;
}

interface FormLine extends ItemChoice {
  // What's in the box, which can be empty while someone is typing.
  quantity: string;
}

const methods: OrderMethod[] = ["delivery", "collection"];

function toNumber(quantity: string): number {
  return /^\d+$/.test(quantity.trim()) ? Number(quantity) : 0;
}

// Creates an order, or edits one when `order` is given.
export function OrderForm({
  choices,
  order,
  customerId,
  action,
}: {
  choices: OrderChoices;
  order?: OrderDetails;
  // Who a new order is for, when it was started from a customer's page.
  customerId?: string;
  action: (state: OrderFormState, input: OrderInput) => Promise<OrderFormState>;
}) {
  const shops = choices.locations.filter(({ kind }) => kind === "shop");
  const [state, submit, isPending] = useActionState(action, {});
  const [customer, setCustomer] = useState<CustomerChoice | undefined>(() =>
    choices.customers.find(
      ({ id }) => id === (order?.customer.id ?? customerId),
    ),
  );
  const [address, setAddress] = useState(
    order?.address ?? customer?.address ?? null,
  );
  const [method, setMethod] = useState<OrderMethod>(
    order?.method ?? "delivery",
  );
  // Kept apart, so changing your mind about the method doesn't lose either choice.
  const [sendFrom, setSendFrom] = useState(
    order?.method === "delivery"
      ? order.sendingLocation.id
      : (choices.locations[0]?.id ?? ""),
  );
  const [collectFrom, setCollectFrom] = useState(
    order?.method === "collection" ? order.sendingLocation.id : "",
  );
  const [lines, setLines] = useState<FormLine[]>(
    () =>
      order?.lines.map((line) => ({
        ...line,
        quantity: String(line.quantity),
      })) ?? [],
  );

  function chooseCustomer(chosen: CustomerChoice) {
    setCustomer(chosen);
    setAddress(chosen.address);
  }

  // Choosing something that's already there adds one more of it.
  function addItem(item: ItemChoice) {
    setLines((current) =>
      current.some(({ variantId }) => variantId === item.variantId)
        ? current.map((line) =>
            line.variantId === item.variantId
              ? { ...line, quantity: String(toNumber(line.quantity) + 1) }
              : line,
          )
        : [...current, { ...item, quantity: "1" }],
    );
  }

  function changeQuantity(variantId: string, quantity: string) {
    setLines((current) =>
      current.map((line) =>
        line.variantId === variantId ? { ...line, quantity } : line,
      ),
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const input: OrderInput = {
          customerId: customer?.id ?? "",
          method,
          sendingLocationId: method === "delivery" ? sendFrom : collectFrom,
          address: readAddress(new FormData(event.currentTarget)),
          items: lines.map(({ variantId, quantity }) => ({
            variantId,
            quantity: toNumber(quantity),
          })),
        };
        startTransition(() => submit(input));
      }}
      className="space-y-6"
    >
      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="text-lg font-medium">Customer</h2>
        {customer ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 text-sm wrap-anywhere">
              <p className="font-medium">{customer.name}</p>
              <p className="text-muted-foreground">{customer.email}</p>
            </div>
            <Button variant="outline" onClick={() => setCustomer(undefined)}>
              Change customer
            </Button>
          </div>
        ) : (
          <SearchPicker
            label="Find a customer"
            placeholder="Search by name, email or phone"
            find={(search) => searchCustomerChoices(choices.customers, search)}
            getKey={({ id }) => id}
            renderChoice={({ name, email }) => (
              <>
                <span className="font-medium">{name}</span>
                <span className="min-w-0 truncate text-muted-foreground">
                  {email}
                </span>
              </>
            )}
            onChoose={chooseCustomer}
          />
        )}
      </section>

      <section className="space-y-4 rounded-lg border p-4">
        <h2 className="text-lg font-medium">Items</h2>
        <SearchPicker
          label="Find an item to add"
          placeholder="Search by name, colour, size or code"
          find={(search) => searchItemChoices(choices.items, search)}
          getKey={({ variantId }) => variantId}
          renderChoice={(item) => (
            <>
              <span>
                <span className="font-medium">{item.productName}</span>,{" "}
                {item.colour}, {item.size}
              </span>
              <span className="tabular-nums">
                {formatPence(item.unitPricePence)}
              </span>
            </>
          )}
          onChoose={addItem}
        />
        {lines.length > 0 ? (
          <ul aria-label="Items in this order" className="divide-y border-y">
            {lines.map((line) => {
              const name = `${line.productName}, ${line.colour}, ${line.size}`;

              return (
                <li
                  key={line.variantId}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm"
                >
                  <div className="basis-full sm:flex-1 sm:basis-0">
                    <p className="font-medium">{line.productName}</p>
                    <p className="text-muted-foreground">
                      {line.colour}, {line.size},{" "}
                      {formatPence(line.unitPricePence)} each
                    </p>
                  </div>
                  <Input
                    type="number"
                    aria-label={`Quantity of ${name}`}
                    min={1}
                    max={largestQuantity}
                    required
                    value={line.quantity}
                    onChange={(event) =>
                      changeQuantity(line.variantId, event.target.value)
                    }
                    className="w-20"
                  />
                  <p className="ml-auto w-24 text-right tabular-nums sm:ml-0">
                    {formatPence(line.unitPricePence * toNumber(line.quantity))}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    onClick={() =>
                      setLines((current) =>
                        current.filter(
                          ({ variantId }) => variantId !== line.variantId,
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

      <section className="space-y-4 rounded-lg border p-4">
        <fieldset className="space-y-2">
          <legend className="text-lg font-medium">
            Delivery or collection
          </legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {methods.map((value) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="method"
                  value={value}
                  checked={method === value}
                  onChange={() => setMethod(value)}
                  className="accent-primary"
                />
                {methodLabels[value]}
              </label>
            ))}
          </div>
        </fieldset>
        {/* Hidden rather than removed, so a changed address isn't lost. */}
        <fieldset
          hidden={method !== "delivery"}
          disabled={method !== "delivery"}
          className="space-y-4"
        >
          <legend className="sr-only">Delivery details</legend>
          <AddressFields
            // A new key fills in the new customer's address.
            key={customer?.id}
            address={address}
          />
          <div className="space-y-1.5">
            <label htmlFor="send-from" className="block text-sm font-medium">
              Send from
            </label>
            <NativeSelect
              id="send-from"
              value={sendFrom}
              onChange={(event) => setSendFrom(event.target.value)}
            >
              {choices.locations.map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </fieldset>
        {method === "collection" && (
          <div className="space-y-1.5">
            <label htmlFor="collect-from" className="block text-sm font-medium">
              Collect from
            </label>
            <NativeSelect
              id="collect-from"
              value={collectFrom}
              onChange={(event) => setCollectFrom(event.target.value)}
              required
            >
              <NativeSelectOption value="" disabled>
                Choose a shop
              </NativeSelectOption>
              {shops.map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
      </section>

      <OrderTotalsList
        totals={calculateOrderTotals(
          method,
          lines.map(({ unitPricePence, quantity }) => ({
            unitPricePence,
            quantity: toNumber(quantity),
          })),
        )}
      />

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving…" : order ? "Save changes" : "Save draft order"}
      </Button>
    </form>
  );
}
