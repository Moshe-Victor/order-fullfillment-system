import { isSize, type Size } from "@/modules/products/domain/sizes";
import { ValidationError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

interface ProductVariantProps {
  id: string;
  code: string;
  size: Size;
  colour: string;
}

// One size and colour of a product. `create()` is the only way to make one, so every variant is valid.
export class ProductVariant {
  readonly id: string;
  readonly code: string;
  readonly size: Size;
  readonly colour: string;

  private constructor({ id, code, size, colour }: ProductVariantProps) {
    this.id = id;
    this.code = code;
    this.size = size;
    this.colour = colour;

    Object.freeze(this);
  }

  static create(input: {
    id: string;
    code: string;
    size: string;
    colour: string;
  }): ProductVariant {
    const { id, size } = input;
    const code = input.code.trim();
    const colour = input.colour.trim();

    if (!isUuid(id)) {
      throw new ValidationError("The variant id must be a valid UUID.");
    }
    if (!code) {
      throw new ValidationError("The variant code is required.");
    }
    if (!isSize(size)) {
      throw new ValidationError(`The size "${size}" is not valid.`);
    }
    if (!colour) {
      throw new ValidationError("The variant colour is required.");
    }

    return new ProductVariant({ id, code, size, colour });
  }
}
