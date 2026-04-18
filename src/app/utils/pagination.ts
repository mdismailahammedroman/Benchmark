
export interface IPaginationOptions {
  page?: string | number;
  limit?: string | number;
}

export const getPagination = (options: IPaginationOptions) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.max(1, Number(options.limit) || 10);

  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

export interface IPaginationMeta {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export const buildPaginationMeta = (
  totalCount: number,
  page: number,
  limit: number
): IPaginationMeta => {
  const totalPages = Math.ceil(totalCount / limit);
  return {
    totalCount,
    totalPages,
    currentPage: page,
    limit,
  };
};