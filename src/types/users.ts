import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi.js";
import type { RequestOptions } from "./config.js";
import type { CollectionQueryOptions } from "./nodes.js";
import type { EntitySchemaOptions } from "./entities.js";

export type UserResource = JsonApiResource;
export type UserCollectionDocument = JsonApiCollectionDocument<UserResource>;
export type UserResourceDocument = JsonApiResourceDocument<UserResource>;

export interface UserCreateRequest {
  email: string;
  first_name?: string;
  last_name?: string;
  institution?: string;
}

export interface UsersClient {
  schema(
    options?: EntitySchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>>;
  projections(requestOptions?: RequestOptions): Promise<string[]>;
  default(requestOptions?: RequestOptions): Promise<UserResourceDocument>;
  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<UserCollectionDocument>;
  get(
    identifier: number,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<UserResourceDocument>;
  create(
    request: UserCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<UserResourceDocument>;
}
