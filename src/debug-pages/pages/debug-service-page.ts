import { assertNever, nonNull } from "@dan-schel/js-utils";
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

export class DebugServicePage {
  constructor(
    private readonly _trip: GtfsTrip,
    private readonly _serviceDay: Temporal.PlainDate,
  ) {}

  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: this._trip.gtfsTripId,
      content: [
        this._renderBasicInfoSection(),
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
              key: "GTFS Trip ID",
              value: this._trip.gtfsTripId,
            },
            {
              key: "Service Day",
              value: this._serviceDay.toString(),
            },
          ],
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
            text: JSON.stringify(json, null, 2),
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
