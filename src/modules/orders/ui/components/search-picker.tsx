"use client";

import { type ReactNode, useId, useState } from "react";

import { Input } from "@/shared/ui/input";

const mostShown = 8;

// A search box with matches below it to choose from. It shows nothing until something is typed.
export function SearchPicker<Choice>({
  label,
  placeholder,
  find,
  getKey,
  renderChoice,
  onChoose,
}: {
  label: string;
  placeholder: string;
  find: (search: string) => Choice[];
  getKey: (choice: Choice) => string;
  renderChoice: (choice: Choice) => ReactNode;
  onChoose: (choice: Choice) => void;
}) {
  const id = useId();
  const [search, setSearch] = useState("");
  const found = search.trim() ? find(search) : [];

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        type="search"
        placeholder={placeholder}
        autoComplete="off"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        // Enter would save the whole order.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        className="max-w-md"
      />
      {found.length > 0 && (
        <ul
          aria-label={`${label}: matches`}
          className="divide-y rounded-lg border"
        >
          {found.slice(0, mostShown).map((choice) => (
            <li key={getKey(choice)}>
              <button
                type="button"
                onClick={() => onChoose(choice)}
                className="flex w-full items-center justify-between gap-4 px-3 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {renderChoice(choice)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {search.trim() &&
          found.length === 0 &&
          "Nothing matches. Try fewer words."}
        {found.length > mostShown &&
          `Showing ${mostShown} of ${found.length.toLocaleString("en-GB")}. Type more to narrow it down.`}
      </p>
    </div>
  );
}
