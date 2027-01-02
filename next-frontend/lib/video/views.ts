/** "1 view", "1.2K views". */
export function formatViews(count: number): string {
  const value = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count)

  return `${value} ${count === 1 ? "view" : "views"}`
}
