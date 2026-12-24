"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { createAddProductUseCase } from "@/composition/products";
import type { ProductFormState } from "@/modules/products/ui/components/product-form";
import {
  ConflictError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";
import { parsePounds } from "@/shared/domain/money";

const addProductSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().max(50),
  price: z.string().max(50),
  colours: z.array(z.string().max(50)).max(50),
  sizes: z.array(z.string().max(50)).max(50),
});

export async function addProduct(
  _state: ProductFormState,
  form: FormData,
): Promise<ProductFormState> {
  // The page is closed to everyone else, but a request can be sent without it.
  const user = await requireAccess("products");
  if (!user.can("add-products")) {
    return { error: "Only a manager can add products." };
  }

  const input = addProductSchema.safeParse({
    name: form.get("name"),
    category: form.get("category"),
    price: form.get("price"),
    colours: form.getAll("colours"),
    sizes: form.getAll("sizes"),
  });
  if (!input.success) {
    return { error: "Enter a name of up to 100 letters, and a price." };
  }

  const { price, ...details } = input.data;
  const pricePence = parsePounds(price);
  if (pricePence === null) {
    return { error: "Enter a price in pounds, such as 14.50." };
  }

  let productId: string;
  try {
    const useCase = await createAddProductUseCase();
    const product = await useCase.execute({ ...details, pricePence });
    productId = product.id;
  } catch (error) {
    if (error instanceof ValidationError || error instanceof ConflictError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/products", "layout");
  revalidatePath("/stock", "layout");
  redirect(`/products/${productId}`);
}
