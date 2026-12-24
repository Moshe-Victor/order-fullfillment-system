"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

// Keeps a search in the page's address, so it's still there after opening an item and going back.
// It waits for a pause in the typing, because browsers limit how often the address changes.
export function useSearchInAddress() {
  const searchInAddress = useSearchParams().get("search") ?? "";
  const [search, setSearch] = useState(searchInAddress);

  useEffect(() => {
    if (search === searchInAddress) return;

    const timer = setTimeout(() => {
      const query = search ? `?${new URLSearchParams({ search })}` : "";
      window.history.replaceState(null, "", window.location.pathname + query);
    }, 250);

    return () => clearTimeout(timer);
  }, [search, searchInAddress]);

  return [search, setSearch] as const;
}
