import { getProductStats } from '../../utils/product-stats';

export default defineEventHandler(async () => {
  try {
    return await getProductStats();
  } catch (error: unknown) {
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to compute dataset statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
    });
  }
});
