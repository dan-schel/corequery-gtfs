import { GtfsRealtimeData } from "../../data/gtfs-realtime-data.js";
import {
  GtfsBrokenTransfer,
  type GtfsBrokenTransferReason,
} from "../../data/gtfs-realtime-transfer.js";
import type { GtfsScheduleData } from "../../data/gtfs-schedule-data.js";
import { MutableGtfsTransferMapping } from "../../data/gtfs-transfer-mapping.js";
import { GtfsUpdatedTrip } from "../../data/trip/updated/gtfs-updated-trip.js";
import { GtfsReplacedTrip } from "../../data/trip/replaced/gtfs-replaced-trip.js";
import type { StopGtfsIdMapping } from "../../data/ids/stop-gtfs-id-mapping.js";
import type { RealtimeDataJson } from "../../data/raw/realtime-data-json.js";
import { GtfsTripUpdateParser } from "./gtfs-trip-update-parser.js";
import type { GtfsRealtimeDataParsingError } from "../error-types.js";
import type { GtfsRealtimeTrip } from "../../data/trip/types.js";
import type { LineRoutesMapping } from "../../data/route/line-routes-mapping.js";
import type { BonusLinesMapping } from "../../data/route/bonus-lines-mapping.js";
import type { LineGtfsIdMapping } from "../../data/ids/line-gtfs-id-mapping.js";
import type { GtfsInterpolationMode } from "../../config/gtfs-config.js";
import type { GtfsTransfer } from "../../data/gtfs-transfer.js";

export type GtfsRealtimeDataParserFields = {
  readonly timezone: string;
  readonly stopGtfsIdMapping: StopGtfsIdMapping;
  readonly lineGtfsIdMapping: LineGtfsIdMapping;
  readonly lineRoutesMapping: LineRoutesMapping;
  readonly bonusLinesMapping: BonusLinesMapping;
  readonly interpolationMode: GtfsInterpolationMode;
  readonly onError: (error: GtfsRealtimeDataParsingError) => void;
};

export class GtfsRealtimeDataParser {
  private readonly _tripUpdateParser: GtfsTripUpdateParser;

  constructor(fields: GtfsRealtimeDataParserFields) {
    this._tripUpdateParser = new GtfsTripUpdateParser({
      timezone: fields.timezone,
      stopGtfsIdMapping: fields.stopGtfsIdMapping,
      lineGtfsIdMapping: fields.lineGtfsIdMapping,
      lineRoutesMapping: fields.lineRoutesMapping,
      bonusLinesMapping: fields.bonusLinesMapping,
      interpolationMode: fields.interpolationMode,
      onError: fields.onError,
    });
  }

  parse(
    realtimeData: RealtimeDataJson,
    scheduleData: GtfsScheduleData,
  ): GtfsRealtimeData {
    const realtimeTrips = this._parseTripUpdates(realtimeData, scheduleData);

    const brokenTransfers = this._breakTransfers(realtimeTrips, scheduleData);

    return new GtfsRealtimeData(realtimeTrips, brokenTransfers, []);
  }

  private _parseTripUpdates(
    realtimeData: RealtimeDataJson,
    scheduleData: GtfsScheduleData,
  ) {
    const realtimeTrips: GtfsRealtimeTrip[] = [];

    for (const tripUpdates of realtimeData.tripUpdates) {
      const result = this._tripUpdateParser.parse(tripUpdates, scheduleData);

      if (result != null) {
        realtimeTrips.push(result);
      }
    }

    return realtimeTrips;
  }

  private _breakTransfers(
    realtimeTrips: GtfsRealtimeTrip[],
    scheduleData: GtfsScheduleData,
  ) {
    const brokenTransfers = new MutableGtfsTransferMapping<GtfsBrokenTransfer>(
      (x) => x.transfer.getInvolvedTripIds(),
    );

    for (const trip of realtimeTrips) {
      const transfers = scheduleData.getTransfersForTrip(trip.gtfsTripId);

      for (const transfer of transfers) {
        const reason = this._findReasonToBreakTransfer(trip, transfer);

        if (reason != null) {
          const broken = new GtfsBrokenTransfer(
            transfer,
            trip.serviceDay,
            reason,
          );

          // The transfer might've already been broken by the trip on the other
          // end, so no need to list it twice.
          const alreadyBroken = brokenTransfers.forTripId(trip.gtfsTripId);
          if (!alreadyBroken.some((x) => x.equals(broken))) {
            brokenTransfers.push(broken);
          }
        }
      }
    }

    return brokenTransfers.toArray();
  }

  private _findReasonToBreakTransfer(
    trip: GtfsRealtimeTrip,
    transfer: GtfsTransfer,
  ): GtfsBrokenTransferReason | null {
    // Regardless of the transfer type or its properties, if it was transferring
    // to or from a cancelled trip, that transfer should be broken.
    if (trip instanceof GtfsUpdatedTrip && trip.isCancelled) {
      return "trip-cancelled";
    }

    // If we were transferring to a trip, but it's origin has now changed, that
    // transfer is broken.
    //
    // TODO: Should the transfer be upheld if both services have changed to
    // match, even though technically both would differ from their schedules?
    if (
      transfer.type === "entire-vehicle-forms-service" &&
      transfer.toTripId === trip.gtfsTripId &&
      trip instanceof GtfsReplacedTrip &&
      !trip.isOriginatingAtScheduledStopAndPosition
    ) {
      return "connecting-stop-or-position-changed";
    }

    // If we were transferring from a trip, but its terminus has now changed,
    // that transfer is broken.
    if (
      transfer.type === "entire-vehicle-forms-service" &&
      transfer.fromTripId === trip.gtfsTripId &&
      trip instanceof GtfsReplacedTrip &&
      !trip.isTerminatingAtScheduledStopAndPosition
    ) {
      return "connecting-stop-or-position-changed";
    }

    return null;
  }
}
