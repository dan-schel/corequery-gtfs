import {
  assertNever,
  itsOk,
  nonNull,
  parseIntThrow,
} from "@dan-schel/js-utils";
import type {
  DynamicPage,
  DynamicPageElement,
  DynamicPageFieldTable,
  DynamicPageSection,
} from "../../corequery-types.js";
import { GtfsScheduledTrip } from "../../data/trip/scheduled/gtfs-scheduled-trip.js";
import type { GtfsTrip } from "../../data/trip/types.js";
import { GtfsAddedTrip } from "../../data/trip/added/gtfs-added-trip.js";
import { GtfsUpdatedTrip } from "../../data/trip/updated/gtfs-updated-trip.js";
import { GtfsReplacedTrip } from "../../data/trip/replaced/gtfs-replaced-trip.js";
import type { GtfsSystem } from "../../gtfs-system.js";
import {
  GtfsEntireVehicleFormsServiceTransfer,
  type GtfsTransfer,
} from "../../data/gtfs-transfer.js";
import { CorequeryIntrasourceId } from "../../conversion/corequery-intrasource-id.js";
import type {
  GtfsAddedTransfer,
  GtfsBrokenTransfer,
} from "../../data/gtfs-realtime-transfer.js";

export class DebugServicePage {
  constructor(
    private readonly _trip: GtfsTrip,
    private readonly _serviceDay: Temporal.PlainDate,
    private readonly _sourceId: string,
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
              valueStyle: "code",
            },
            {
              key: "Service day",
              value: this._serviceDay.toLocaleString("en-US", {
                dateStyle: "medium",
              }),
            },
            {
              key: "GTFS route ID",
              value: this._getTripGtfsRouteId(),
              valueStyle: "code",
            },
          ],
        },
      ],
    };
  }

  private _renderTransfersSection(): DynamicPageSection | null {
    const { scheduleData, realtimeData: rtData } = this._system.requireFeed();
    const tripId = this._trip.gtfsTripId;

    const scheduled = scheduleData.getTransfersForTrip(tripId);
    const broken = rtData.getBrokenTransfersForTrip(tripId, this._serviceDay);
    const added = rtData.getAddedTransfersForTrip(tripId, this._serviceDay);

    return {
      type: "section",
      title: "Transfers",
      content: [
        {
          type: "accordion",
          sections: [
            {
              title: "Scheduled",
              value: this._formatTransferCount(scheduled.length),
              content: this._addEmptyMessageIfEmpty(
                scheduled.map((t) => this._formatScheduledTransfer(t)),
                "No scheduled transfers.",
              ),
            },
            {
              title: "Broken",
              value: this._formatTransferCount(broken.length),
              content: this._addEmptyMessageIfEmpty(
                broken.map((t) => this._formatBrokenTransfer(t)),
                "No broken transfers.",
              ),
            },
            {
              title: "Added",
              value: this._formatTransferCount(added.length),
              content: this._addEmptyMessageIfEmpty(
                added.map((t) => this._formatAddedTransfer(t)),
                "No added transfers.",
              ),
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

  private _getTripGtfsRouteId(): string {
    if (this._trip instanceof GtfsScheduledTrip) {
      return this._trip.gtfsRouteId;
    } else if (this._trip instanceof GtfsUpdatedTrip) {
      return this._trip.gtfsRouteId;
    } else if (this._trip instanceof GtfsAddedTrip) {
      return "None (added trip)";
    } else if (this._trip instanceof GtfsReplacedTrip) {
      const scheduled = this._trip.scheduledTrip.gtfsRouteId;
      return `None (scheduled with: ${scheduled})`;
    } else {
      assertNever(this._trip);
    }
  }

  private _formatTransferCount(count: number): string {
    if (count === 0) return "None";

    return count === 1 ? `1 transfer` : `${count} transfers`;
  }

  private _addEmptyMessageIfEmpty(
    content: DynamicPageElement[],
    message: string,
  ): DynamicPageElement[] {
    if (content.length === 0) {
      return [
        {
          type: "paragraph",
          text: message,
        },
      ];
    }
    return content;
  }

  private _formatScheduledTransfer(
    transfer: GtfsTransfer,
  ): DynamicPageFieldTable {
    return {
      type: "field-table",
      fields: this._formatTransfer(transfer),
    };
  }

  private _formatBrokenTransfer(
    transfer: GtfsBrokenTransfer,
  ): DynamicPageFieldTable {
    const reason = {
      "trip-cancelled": "Trip cancelled",
      "connecting-stop-or-position-changed":
        "Connecting stop or position changed",
    }[transfer.reason];

    return {
      type: "field-table",
      fields: [
        ...this._formatTransfer(transfer.transfer),
        {
          key: "Reason",
          value: reason,
        },
      ],
    };
  }

  private _formatAddedTransfer(
    transfer: GtfsAddedTransfer,
  ): DynamicPageFieldTable {
    return {
      type: "field-table",
      fields: this._formatTransfer(transfer.transfer),
    };
  }

  private _formatTransfer(
    transfer: GtfsTransfer,
  ): DynamicPageFieldTable["fields"] {
    if (transfer instanceof GtfsEntireVehicleFormsServiceTransfer) {
      return this._formatGtfsEntireVehicleFormsServiceTransfer(transfer);
    } else {
      return assertNever(transfer);
    }
  }

  private _formatGtfsEntireVehicleFormsServiceTransfer(
    transfer: GtfsEntireVehicleFormsServiceTransfer,
  ): DynamicPageFieldTable["fields"] {
    const otherTripId =
      transfer.fromTripId === this._trip.gtfsTripId
        ? transfer.toTripId
        : transfer.fromTripId;

    const otherTripLabel = otherTripId === transfer.fromTripId ? "From" : "To";

    const otherTrip = this._system
      .requireFeed()
      .getTrip(otherTripId, this._serviceDay);

    const suffix = this._getSuffixForOtherTripInTransfer(otherTrip);

    const id = new CorequeryIntrasourceId(otherTripId, this._serviceDay);

    return [
      {
        key: "Type",
        value: "Entire vehicle forms service",
      },
      {
        key: otherTripLabel,
        value: `${otherTripId}${suffix}`,
        valueStyle: "code",
        link: {
          type: "service",
          sourceId: this._sourceId,
          intrasourceId: id.toString(),
        },
      },
    ];
  }

  private _getSuffixForOtherTripInTransfer(trip: GtfsTrip | null): string {
    if (trip == null) {
      // I don't think can happen at the moment, because the other trip is
      // probably just cancelled at worst, right? I don't think we have a
      // mechanism (yet) to enable real-time updates to delete trips entirely. I
      // suppose we might one day though, since I think deleting trips is within
      // the GTFS-RT spec.
      return " (no longer exists)";
    } else if (trip instanceof GtfsUpdatedTrip && trip.isCancelled) {
      return " (cancelled)";
    } else if (trip instanceof GtfsAddedTrip) {
      return " (added)";
    } else if (trip instanceof GtfsReplacedTrip) {
      return " (replaced)";
    } else {
      return "";
    }
  }
}
