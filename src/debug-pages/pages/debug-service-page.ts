import {
  assertNever,
  itsOk,
  nonNull,
  parseIntThrow,
} from "@dan-schel/js-utils";
import type {
  DynamicPage,
  DynamicPageElement,
  DynamicPageSection,
} from "../../corequery-types.js";
import { GtfsScheduledTrip } from "../../data/trip/scheduled/gtfs-scheduled-trip.js";
import type { GtfsTrip } from "../../data/trip/types.js";
import { GtfsAddedTrip } from "../../data/trip/added/gtfs-added-trip.js";
import { GtfsUpdatedTrip } from "../../data/trip/updated/gtfs-updated-trip.js";
import { GtfsReplacedTrip } from "../../data/trip/replaced/gtfs-replaced-trip.js";
import type { GtfsSystem } from "../../gtfs-system.js";

export class DebugServicePage {
  constructor(
    private readonly _trip: GtfsTrip,
    private readonly _serviceDay: Temporal.PlainDate,
    private readonly _system: GtfsSystem,
  ) {}

  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: this._trip.gtfsTripId,
      content: [
        this._renderBasicInfoSection(),
        this._renderTransfersSection(),
        this._renderTripUpdateSection(),
      ].filter(nonNull),
    });
  }

  private _renderBasicInfoSection(): DynamicPageSection {
    return {
      type: "section",
      title: "Basic info",
      content: [
        {
          type: "field-table",
          fields: [
            {
              key: "Trip type",
              value: this._getTripType(),
            },
            {
              key: "GTFS trip ID",
              value: this._trip.gtfsTripId,
            },
            {
              key: "Service day",
              value: this._serviceDay.toString(),
            },
          ],
        },
      ],
    };
  }

  private _renderTransfersSection(): DynamicPageSection | null {
    return {
      type: "section",
      title: "Transfers",
      content: [
        {
          type: "paragraph",
          text: "Transfer information goes here.",
        },
      ],
    };
  }

  private _renderTripUpdateSection(): DynamicPageSection | null {
    if (this._trip instanceof GtfsScheduledTrip) return null;

    const json = this._trip.tripUpdateJson;

    const content: DynamicPageElement =
      json != null
        ? {
            type: "code-block",
            text: this._contextualizeJson(JSON.stringify(json, null, 2)),
          }
        : {
            type: "paragraph",
            text: "No trip update JSON was attached to this trip.",
          };

    return {
      type: "section",
      title: "Trip update JSON",
      content: [content],
    };
  }

  private _contextualizeJson(json: string): string {
    const stopIdRegex = /^\s*"stopId": "([^"]*)",?$/;
    const timestampRegex = /^\s*"time": ([0-9]+),?$/;

    const helper = this._system.debugContextualizationHelpers;

    return json
      .split("\n")
      .map((l) => {
        // Show the stop and position name if possible.
        const stopIdMatch = l.match(stopIdRegex);
        if (stopIdMatch != null) {
          const stopId = itsOk(stopIdMatch[1]);
          const context = helper.getGtfsIdContext(stopId);

          if (context != null) {
            return `${l} // ${context}`;
          }
        }

        // Show the timestamp in a human-readable format if possible.
        const timestampMatch = l.match(timestampRegex);
        if (timestampMatch != null) {
          const timestamp = parseIntThrow(itsOk(timestampMatch[1]));
          const context = helper.formatGtfsTripUpdateTimestamp(timestamp);

          if (context != null) {
            return `${l} // ${context}`;
          }
        }

        return l;
      })
      .join("\n");
  }

  private _getTripType(): string {
    if (this._trip instanceof GtfsScheduledTrip) {
      return "Scheduled";
    } else if (this._trip instanceof GtfsUpdatedTrip) {
      return "Updated";
    } else if (this._trip instanceof GtfsAddedTrip) {
      return "Added";
    } else if (this._trip instanceof GtfsReplacedTrip) {
      return "Replaced";
    } else {
      assertNever(this._trip);
    }
  }
}
