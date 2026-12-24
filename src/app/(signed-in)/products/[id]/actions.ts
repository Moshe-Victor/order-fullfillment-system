"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccess } from "@/app/access";
import { createChangeProductPriceUseCase } from "@/composition/products";
import type { PriceFormState } from "@/modules/products/ui/components/price-form";
import {
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";
import { formatPence, parsePounds } from "@/shared/domain/money";

const changePriceSchema = z.object({
  productId: z.uuid(),
  price: z.string().max(50),
});

export async function changePrice(
  productId: string,
  state: PriceFormState,
  form: FormData,
): Promise<PriceFormState> {
  // The form is hidden from everyone else, but a request can be sent without it.
  const user = await requireAccess("products");
  if (!user.can("change-prices")) {
    return { price: state.price, error: "Only a manager can change prices." };
  }

  const input = changePriceSchema.safeParse({
    productId,
    price: form.get("price"),
  });
  if (!input.success) {
    return { price: state.price, error: "Enter a price, such as 14.50." };
  }

  const { price } = input.data;
  const pricePence = parsePounds(price);
  if (pricePence === null) {
    return { price, error: "Enter a price in pounds, such as 14.50." };
  }

  try {
    const useCase = await createChangeProductPriceUseCase();
    const product = await useCase.execute({
      productId: input.data.productId,
      pricePence,
    });

    revalidatePath("/products", "layout");

    return {
      price: (product.pricePence / 100).toFixed(2),
      message: `Saved. The price is now ${formatPence(product.pricePence)}.`,
    };
  } catch (error) {
    if (error instanceof ValidationError || error instanceof NotFoundError) {
      return { price, error: error.message };
    }
    throw error;
  }
}
