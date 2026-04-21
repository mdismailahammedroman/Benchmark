/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Query } from "mongoose";
import { getPagination } from "./pagination";

export type QueryParams = {
  search?: string;
  page?: string;
  limit?: string;
  sort?: string;
  fields?: string;
  [key: string]: unknown;
};

export class QueryBuilder<T> {
  private query: Query<T[], T>;
  private params: QueryParams;

  constructor(query: Query<T[], T>, params: QueryParams) {
    this.query = query;
    this.params = params;
  }

  search(searchableFields: string[]) {
    if (this.params.search) {
      const regex = new RegExp(String(this.params.search), "i");

      this.query = this.query.find({
        $or: searchableFields.map((field) => ({
          [field as keyof T]: regex,
        })),
      }) as any;
    }
    return this;
  }

  filter() {
    const filters = { ...this.params };
    const exclude = ["search", "page", "limit", "sort", "fields"];

    exclude.forEach((key) => delete filters[key]);

    const filterString = JSON.stringify(filters).replace(
      /\b(gte|gt|lte|lt)\b/g,
      (match) => `$${match}`,
    );

    this.query = this.query.find(JSON.parse(filterString));
    return this;
  }

  sort() {
    if (this.params.sort) {
      const sortBy = String(this.params.sort).split(",").join(" ");
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort("-createdAt");
    }
    return this;
  }

  fields() {
    if (this.params.fields) {
      const fields = String(this.params.fields).split(",").join(" ");
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select("-__v");
    }
    return this;
  }

  paginate() {
    const { limit, skip } = getPagination({
      page: Number(this.params.page),
      limit: Number(this.params.limit),
    });

    this.query = this.query.skip(skip).limit(limit);

    return this;
  }

  build() {
    return this.query;
  }
}
