import type { RequestOptions } from "./config.js";
import type {
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type { JsonValue } from "./nodes.js";

export interface QueryBuilderPathItem {
  entity_type: string | string[];
  orm_base: string;
  tag?: string | null;
  joining_keyword?: string | null;
  joining_value?: string | null;
  edge_tag?: string | null;
  outerjoin?: boolean;
}

export type QueryBuilderFilterValue =
  | JsonValue
  | Record<string, JsonValue>;

export interface QueryBuilderRequest {
  path: Array<string | QueryBuilderPathItem>;
  filters?: Record<string, Record<string, QueryBuilderFilterValue>> | null;
  project?: Record<string, string | string[]> | null;
  project_map?: Record<string, Record<string, string>> | null;
  limit?: number | null;
  offset?: number | null;
  order_by?: string | string[] | Record<string, JsonValue> | null;
  distinct?: boolean;
}

export interface QueryBuilderResultAttributes extends Record<string, unknown> {
  query_id: string;
  results: Array<Record<string, unknown>>;
}

export type QueryBuilderResource = JsonApiResource<QueryBuilderResultAttributes>;

export interface QueryBuilderResponse
  extends JsonApiResourceDocument<QueryBuilderResource> {
  meta?: Record<string, unknown>;
}

export interface QueryBuilderClient {
  execute(
    query: QueryBuilderRequest,
    options?: { full?: boolean },
    requestOptions?: RequestOptions,
  ): Promise<QueryBuilderResponse>;
}
