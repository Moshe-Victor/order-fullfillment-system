"use client";

import { startTransition, useActionState, useState } from "react";

import {
  categories,
  type Category,
  colours,
} from "@/modules/products/domain/catalogue";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/ui/native-select";

export interface ProductFormState {
  error?: string;
}

const categoryNames = Object.keys(categories) as Category[];

function Choices({
  title,
  name,
  options,
  allChosen = false,
}: {
  title: string;
  name: string;
  options: string[];
  allChosen?: boolean;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-muted"
          >
            <input
              type="checkbox"
              name={name}
              value={option}
              defaultChecked={allChosen}
              className="accent-primary"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// Lets a manager add a product. The sizes on offer depend on the category.
export function ProductForm({
  action,
}: {
  action: (
    state: ProductFormState,
    form: FormData,
  ) => Promise<ProductFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, {});
  const [category, setCategory] = useState<Category>("T-shirts");

  return (
    <form
      // Sent this way, the form keeps what was typed when something needs correcting.
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(() => formAction(form));
      }}
      className="space-y-6 rounded-lg border p-4"
    >
      <div className="space-y-1.5">
        <label htmlFor="name" className="block text-sm font-medium">
          Name
        </label>
        <Input
          id="name"
          name="name"
          autoComplete="off"
          maxLength={100}
          required
        />
      </div>
      <div className="flex flex-wrap gap-6">
        <div className="space-y-1.5">
          <label htmlFor="category" className="block text-sm font-medium">
            Category
          </label>
          <NativeSelect
            id="category"
            name="category"
            value={category}
            onChange={(event) => setCategory(event.target.value as Category)}
          >
            {categoryNames.map((name) => (
              <NativeSelectOption key={name} value={name}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="price" className="block text-sm font-medium">
            Price in pounds, including VAT
          </label>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            autoComplete="off"
            placeholder="14.50"
            required
            className="w-32"
          />
        </div>
      </div>
      <Choices title="Colours" name="colours" options={Object.keys(colours)} />
      <Choices
        // A new key starts the choices again when the category changes.
        key={category}
        title="Sizes"
        name="sizes"
        options={categories[category].sizes}
        allChosen
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        {isPending ? "Adding…" : "Add product"}
      </Button>
    </form>
  );
}
