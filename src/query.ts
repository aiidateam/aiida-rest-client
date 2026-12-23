import type { CollectionQueryOptions, NodeIdentifier } from "./types/nodes.js";
import type { EntitySchemaOptions } from "./types/entities.js";

function filterValue(value: unknown): string {
  return JSON.stringify(value) ?? "null";
}

export function collectionQuery(options: CollectionQueryOptions = {}): string {
  const params = new URLSearchParams();
  for (const [field, filter] of Object.entries(options.filters ?? {})) {
    if (
      filter !== null &&
      typeof filter === "object" &&
      !Array.isArray(filter)
    ) {
      for (const [operator, value] of Object.entries(filter)) {
        params.append(`filter[${field}][${operator}]`, filterValue(value));
      }
    } else {
      params.append(`filter[${field}]`, filterValue(filter));
    }
  }
  if (options.sort) {
    params.set(
      "sort",
      Array.isArray(options.sort) ? options.sort.join(",") : options.sort,
    );
  }
  if (options.page?.limit !== undefined)
    params.set("page[limit]", String(options.page.limit));
  if (options.page?.offset !== undefined)
    params.set("page[offset]", String(options.page.offset));
  if (options.include?.length) params.set("include", options.include.join(","));
  return params.toString();
}

export function collectionPath(
  path: string,
  options?: CollectionQueryOptions,
): string {
  const query = collectionQuery(options);
  return query ? `${path}?${query}` : path;
}

export function includeQuery(include?: string[]): string {
  if (!include?.length) return "";
  return `?${new URLSearchParams({ include: include.join(",") })}`;
}

export function resourcePath(collection: string, identifier: NodeIdentifier) {
  return `/${collection}/${encodeURIComponent(String(identifier))}`;
}

export function schemaPath(
  collection: string,
  options?: EntitySchemaOptions,
): string {
  const params = new URLSearchParams();
  if (options?.which) params.set("which", options.which);
  const query = params.toString();
  return `/${collection}/schema${query ? `?${query}` : ""}`;
}
