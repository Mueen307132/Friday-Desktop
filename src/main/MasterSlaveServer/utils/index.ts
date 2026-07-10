class PaginationHelper {
  static pageSize_RECORDS = 10; // Default per page records, can be adjusted as needed

  // Method to handle pagination logic
  static usePagination(filters: any) {
    const pageSize = filters.pageSize
      ? Number.parseInt(filters.pageSize)
      : this.pageSize_RECORDS;
    const pageIndex = filters?.pageIndex
      ? Number.parseInt(filters?.pageIndex)
      : 1;
    const offset = pageIndex * pageSize - pageSize;

    return {
      pageSize,
      pageIndex,
      offset,
    };
  }

  static calculatePagination(
    pageSize: number,
    totalItem: number,
    pageIndex: number,
  ) {
    const totalPage = Math.ceil(totalItem / pageSize);
    const previousPage = pageIndex === 1 ? null : pageIndex - 1;

    return {
      totalItem,
      pageSize,
      totalPage,
      pageIndex,
      previousPage,
    };
  }
}

export { PaginationHelper };
