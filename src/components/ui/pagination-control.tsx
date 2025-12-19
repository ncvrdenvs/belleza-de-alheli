"use client"

import * as React from "react"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "./pagination"

type PaginationControlProps = {
  currentPage: number
  totalPages: number
  onPageChange?: (page: number) => void
  baseUrl?: string
  className?: string
}

export function PaginationControl({
  currentPage,
  totalPages,
  onPageChange,
  baseUrl,
  className,
}: PaginationControlProps) {
  
  // Generar números de página con lógica de puntos suspensivos
  const generatePaginationNumbers = (): (number | "ellipsis")[] => {
    const pages: (number | "ellipsis")[] = []

    if (totalPages <= 7) {
      // Mostrar todas las páginas si son 7 o menos
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Lógica con puntos suspensivos
      if (currentPage <= 4) {
        // Al inicio: 1 2 3 4 5 ... último
        for (let i = 1; i <= 5; i++) pages.push(i)
        pages.push("ellipsis")
        pages.push(totalPages)
      } else if (currentPage >= totalPages - 3) {
        // Al final: 1 ... n-4 n-3 n-2 n-1 n
        pages.push(1)
        pages.push("ellipsis")
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i)
      } else {
        // En el medio: 1 ... actual-1 actual actual+1 ... último
        pages.push(1)
        pages.push("ellipsis")
        for (let i = currentPage - 1; i <= currentPage + 1; i++) pages.push(i)
        pages.push("ellipsis")
        pages.push(totalPages)
      }
    }
    return pages
  }

  const pages = generatePaginationNumbers()

  // Helper para manejar el href
  const getHref = (page: number) => (baseUrl ? `${baseUrl}${page}` : "#")
  
  // Helper para manejar el click
  const handleClick = (e: React.MouseEvent, page: number) => {
    if (onPageChange) {
      e.preventDefault()
      onPageChange(page)
    }
  }

  // Si solo hay 1 página o menos, no mostrar paginación
  if (totalPages <= 1) {
    return null
  }

  return (
    <Pagination className={className}>
      <PaginationContent>
        {/* Botón Anterior */}
        <PaginationItem>
          <PaginationPrevious
            href={currentPage > 1 ? getHref(currentPage - 1) : undefined}
            onClick={(e) => currentPage > 1 && handleClick(e as any, currentPage - 1)}
            disabled={currentPage <= 1}
            className={currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
            aria-disabled={currentPage <= 1}
          />
        </PaginationItem>

        {/* Números de página */}
        {pages.map((page, index) => {
          if (page === "ellipsis") {
            return (
              <PaginationItem key={`ellipsis-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            )
          }

          const pageNumber = Number(page)
          return (
            <PaginationItem key={pageNumber}>
              <PaginationLink
                href={getHref(pageNumber)}
                isActive={currentPage === pageNumber}
                onClick={(e) => handleClick(e, pageNumber)}
                className="cursor-pointer"
              >
                {pageNumber}
              </PaginationLink>
            </PaginationItem>
          )
        })}

        {/* Botón Siguiente */}
        <PaginationItem>
          <PaginationNext
            href={currentPage < totalPages ? getHref(currentPage + 1) : undefined}
            onClick={(e) => currentPage < totalPages && handleClick(e as any, currentPage + 1)}
            disabled={currentPage >= totalPages}
            className={currentPage >= totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
            aria-disabled={currentPage >= totalPages}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
