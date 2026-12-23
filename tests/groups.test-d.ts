import type { GroupsClient } from "../src/types/index.js";

declare const groups: GroupsClient;

groups.removeNodes(1, { nodes: [2] });
groups.moveNodes(1, { target: 3, all_nodes: true });
// @ts-expect-error Selection modes are mutually exclusive.
groups.removeNodes(1, { nodes: [2], all_nodes: true });
// @ts-expect-error Moving requires a destination.
groups.moveNodes(1, { nodes: [2] });
