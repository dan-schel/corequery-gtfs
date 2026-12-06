import type { DebugContextualizationHelpersConfig } from "../config/debug-contextualization-helpers.js";
import type { TimezoneConfig } from "../config/timezone-config.js";
import type { StopGtfsIdMapping } from "../data/ids/stop-gtfs-id-mapping.js";
import { GtfsUpdatedTripUpdateParser } from "../parser/realtime/gtfs-updated-trip-update-parser.js";

type DebugContextualizationHelpersFields = {
  readonly config: DebugContextualizationHelpersConfig | null;
  readonly timezoneConfig: TimezoneConfig;
  readonly stopGtfsIdMapping: StopGtfsIdMapping;
};

export class DebugContextualizationHelpers {
  private readonly _config: DebugContextualizationHelpersConfig | null;
  private readonly _timezoneConfig: TimezoneConfig;
  private readonly _stopGtfsIdMapping: StopGtfsIdMapping;

  constructor(fields: DebugContextualizationHelpersFields) {
    this._config = fields.config;
    this._timezoneConfig = fields.timezoneConfig;
    this._stopGtfsIdMapping = fields.stopGtfsIdMapping;
  }

  getGtfsIdContext(gtfsId: string): string | null {
    const result = this._stopGtfsIdMapping.tryResolve(gtfsId);
    if (result == null) return "Unmapped stop!";

    const name = this._config?.getStopName?.(result.stopId) ?? null;
    if (name == null) return `Stop #${result.stopId}`;

    if (result.type === "general") return name;

    const positionName =
      this._config?.getPositionName?.(result.stopId, result.positionId) ?? null;
    if (positionName == null) return `${name} (position #${result.positionId})`;

    return `${name} (${positionName})`;
  }

  formatTimestamp(timestamp: number): string {
    const instant =
      GtfsUpdatedTripUpdateParser.parseInstantFromTimestamp(timestamp);

    return instant.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "long",
      timeZoneName: "short",
      timeZone: this._timezoneConfig.timezone,
    });
  }
}
