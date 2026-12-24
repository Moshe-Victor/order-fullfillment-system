import type { ProductVariant } from "@/modules/products/domain/entities/product-variant.entity";
import { sizes } from "@/modules/products/domain/sizes";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { formatPence } from "@/shared/domain/money";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

// The database has the same limit. It catches slips such as a missing decimal point.
const highestPricePence = 1_000_000;

interface ProductProps {
  id: string;
  name: string;
  category: string;
  pricePence: number;
  variants: readonly ProductVariant[];
}

// Something for sale. `create()` is the only way to make one, so every product is valid.
export class Product {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  // Includes VAT, and is the same for every size and colour.
  readonly pricePence: number;
  // In colour order, then from the smallest size to the largest.
  readonly variants: readonly ProductVariant[];

  private constructor(props: ProductProps) {
    this.id = props.id;
    this.name = props.name;
    this.category = props.category;
    this.pricePence = props.pricePence;
    this.variants = Object.freeze(
      [...props.variants].sort(
        (a, b) =>
          a.colour.localeCompare(b.colour, "en-GB") ||
          sizes.indexOf(a.size) - sizes.indexOf(b.size),
      ),
    );

    Object.freeze(this);
  }

  static create(input: ProductProps): Product {
    const { id, pricePence, variants } = input;
    const name = input.name.trim();
    const category = input.category.trim();

    if (!isUuid(id)) {
      throw new ValidationError("The product id must be a valid UUID.");
    }
    if (!name) {
      throw new ValidationError("The product name is required.");
    }
    if (!category) {
      throw new ValidationError("The product category is required.");
    }
    if (!Number.isInteger(pricePence)) {
      throw new ValidationError("The price must be a whole number of pence.");
    }
    if (pricePence < 1 || pricePence > highestPricePence) {
      throw new ValidationError(
        `The price must be between ${formatPence(1)} and ${formatPence(highestPricePence)}.`,
      );
    }

    return new Product({ id, name, category, pricePence, variants });
  }

  // Gives a copy with the new price. The original stays as it was.
  withPrice(pricePence: number): Product {
    return Product.create({ ...this, pricePence });
  }
}
