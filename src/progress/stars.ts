/** 3 stars at or under budget, 2 up to 20 % over, otherwise 1. No budget: 3. */
export function starsFor(cost: number, budget: number): 1 | 2 | 3 {
  if (!budget || cost <= budget) return 3;
  if (cost <= budget * 1.2) return 2;
  return 1;
}
