import type { DynamicPage, DynamicPageSection } from "../../corequery-types.js";
import type { GtfsTrip } from "../../data/trip/types.js";

export class DebugServicePage {
  constructor(
    private readonly _trip: GtfsTrip,
    private readonly _serviceDay: Temporal.PlainDate,
  ) {}

  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: this._trip.gtfsTripId,
      content: [this._renderBasicInfoSection()],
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
          ],
        },
      ],
    };
  }
}
