import { Prisma } from "@prisma/client";

/**
 * Умова видимості продуктів:
 * загальний каталог бачать усі, власні продукти — лише автор.
 */
export function visibleProducts(userId: string | null): Prisma.ProductWhereInput {
  return userId
    ? { OR: [{ isCustom: false }, { createdById: userId }] }
    : { isCustom: false };
}
