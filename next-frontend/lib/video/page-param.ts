/** `?page=` as an integer from 1; anything else is the first page. */
export function pageParam(value: string | string[] | undefined): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}
