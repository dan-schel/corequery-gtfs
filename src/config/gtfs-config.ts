import type { LineGtfsIdsConfig, StopGtfsIdsConfig } from "./ids.js";
import type {
  BonusLinesMappingConfig,
  LineRoutesMappingConfig,
} from "./routes.js";
import type { TimezoneConfig } from "./timezone-config.js";

export type GtfsInterpolationMode = "follow-spec" | "lerp";

export type GtfsConfig = {
  readonly lineGtfsIds: LineGtfsIdsConfig;
  readonly stopGtfsIds: StopGtfsIdsConfig;
  readonly lineRoutesMapping: LineRoutesMappingConfig;
  readonly bonusLinesMapping?: BonusLinesMappingConfig;
  readonly timezoneConfig: TimezoneConfig;
  readonly interpolationMode?: GtfsInterpolationMode;

  // TODO: Needs to take service tag succession, in order to apply those
  // correctly. The advantage of taking this as config (rather than doing it
  // during service conversion) is that we can precompute all the tags for each
  // trip, rather than doing it at iteration-time.
};
