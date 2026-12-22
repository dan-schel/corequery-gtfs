import type { ServicePosition } from "../../corequery-types.js";

export function toCorequeryServicePosition(
  id: number | null,
): ServicePosition | null {
  return id === null ? null : { id, confidence: "high" };
}
