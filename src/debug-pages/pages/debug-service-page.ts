import { assertNever } from "@dan-schel/js-utils";
import type { DynamicPage, DynamicPageSection } from "../../corequery-types.js";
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
      ],
    });
  }

  private _renderBasicInfoSection(): DynamicPageSection {
    return {
      type: "section",
      title: "Basic Info",
      content: [
        {
          type: "field-table",
          fields: [
            {
              key: "GTFS Trip ID",
              value: this._trip.gtfsTripId,
            },
            {
              key: "Service Day",
              value: this._serviceDay.toString(),
            },
            {
              key: "Trip type",
              value: this._getTripType(),
            },
          ],
        },
      ],
    };
  }

  private _renderTripUpdateSection(): DynamicPageSection {
    return {
      type: "section",
      title: "Trip Update",
      content: [
        {
          type: "code-block",

          // TODO: This is incorrect!
          text: JSON.stringify(this._trip, null, 2),
        },
      ],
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
