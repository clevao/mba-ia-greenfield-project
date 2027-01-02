import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination"

/** Numbered pages, each with its own address. Nothing to show for one page. */
function PageLinks({
  page,
  total,
  limit,
  path,
}: {
  page: number
  total: number
  limit: number
  path: string
}) {
  const pages = Math.ceil(total / limit)
  if (pages <= 1) return null

  return (
    <Pagination>
      <PaginationContent>
        {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
          <PaginationItem key={number}>
            <PaginationLink
              href={number === 1 ? path : `${path}?page=${number}`}
              isActive={number === page}
            >
              {number}
            </PaginationLink>
          </PaginationItem>
        ))}
      </PaginationContent>
    </Pagination>
  )
}

export { PageLinks }
