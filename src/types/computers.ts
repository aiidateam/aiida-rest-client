import type {
  JsonApiCollectionDocument,
  JsonApiResource,
  JsonApiResourceDocument,
} from "./jsonapi";
import type { RequestOptions } from "./config";
import type { CollectionQueryOptions, JsonValue, NodeIdentifier } from "./nodes";
import type { EntitySchemaOptions } from "./entities";

export type ComputerResource = JsonApiResource;
export type ComputerCollectionDocument =
  JsonApiCollectionDocument<ComputerResource>;
export type ComputerResourceDocument =
  JsonApiResourceDocument<ComputerResource>;

export type ComputerConfigurationAttributes =
  | { configured: false; enabled?: never }
  | { configured: true; enabled: boolean };
export type ComputerConfigurationDocument = JsonApiResourceDocument<
  JsonApiResource<ComputerConfigurationAttributes>
>;

export interface ComputerCreateRequest {
  label: string;
  hostname: string;
  transport_type: string;
  scheduler_type: string;
  description?: string;
  metadata?: Record<string, JsonValue>;
}

export interface ComputersClient {
  schema(
    options?: EntitySchemaOptions,
    requestOptions?: RequestOptions,
  ): Promise<Record<string, unknown>>;
  projections(requestOptions?: RequestOptions): Promise<string[]>;
  list(
    options?: CollectionQueryOptions,
    requestOptions?: RequestOptions,
  ): Promise<ComputerCollectionDocument>;
  get(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  metadata(
    identifier: NodeIdentifier,
    include?: string[],
    requestOptions?: RequestOptions,
  ): Promise<JsonApiResourceDocument>;
  create(
    request: ComputerCreateRequest,
    requestOptions?: RequestOptions,
  ): Promise<ComputerResourceDocument>;
  configuration(
    identifier: NodeIdentifier,
    requestOptions?: RequestOptions,
  ): Promise<ComputerConfigurationDocument>;
}
