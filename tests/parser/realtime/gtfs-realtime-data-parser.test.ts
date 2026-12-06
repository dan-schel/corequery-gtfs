import { itsOk } from "@dan-schel/js-utils";
import { describe, expect, it } from "vitest";
import { GtfsScheduleData } from "../../../src/data/gtfs-schedule-data.js";
import { GtfsScheduledTrip } from "../../../src/data/trip/scheduled/gtfs-scheduled-trip.js";
import { GtfsStopTime } from "../../../src/data/gtfs-stop-time.js";
import { LineGtfsIdMapping } from "../../../src/data/ids/line-gtfs-id-mapping.js";
import { StopGtfsIdCollection } from "../../../src/data/ids/stop-gtfs-id-collection.js";
import { StopGtfsIdMapping } from "../../../src/data/ids/stop-gtfs-id-mapping.js";
import { BonusLinesMapping } from "../../../src/data/route/bonus-lines-mapping.js";
import { LineRoutesMapping } from "../../../src/data/route/line-routes-mapping.js";
import { GtfsRealtimeDataParser } from "../../../src/parser/realtime/gtfs-realtime-data-parser.js";
import {
  type GtfsTripUpdateParsingError,
  UnsupportedTripUpdateScheduleRelationshipError,
} from "../../../src/parser/error-types.js";
import { GtfsEntireVehicleFormsServiceTransfer } from "../../../src/data/gtfs-transfer.js";
import { GtfsUpdatedTrip } from "../../../src/data/trip/updated/gtfs-updated-trip.js";
import { GtfsReplacedTrip } from "../../../src/data/trip/replaced/gtfs-replaced-trip.js";
import { LineGtfsIdCollection } from "../../../src/data/ids/line-gtfs-id-collection.js";

const TIMEZONE = "Australia/Melbourne";
const SERVICE_DAY = Temporal.PlainDate.from("2026-07-14");

const TRIP_1 = GtfsScheduledTrip.simple({
  gtfsTripId: "trip-1",
  originStopId: 1,
  originationTime: GtfsStopTime.parse("00:01:00"),
  terminusStopId: 2,
  terminationTime: GtfsStopTime.parse("00:02:00"),
});
const TRIP_2 = GtfsScheduledTrip.simple({
  gtfsTripId: "trip-2",
  originStopId: 2,
  originationTime: GtfsStopTime.parse("00:02:00"),
  terminusStopId: 3,
  terminationTime: GtfsStopTime.parse("00:03:00"),
});
const TRIP_3 = GtfsScheduledTrip.threeStop({
  gtfsTripId: "trip-3",
  originStopId: 3,
  originationTime: GtfsStopTime.parse("00:03:00"),
  intermediateStopId: 4,
  intermediateTime: GtfsStopTime.parse("00:04:00"),
  terminusStopId: 5,
  terminationTime: GtfsStopTime.parse("00:05:00"),
});

const SCHEDULE = GtfsScheduleData.fromTrips([TRIP_1, TRIP_2, TRIP_3]);

const TRIP_1_DESCRIPTOR = {
  tripId: TRIP_1.gtfsTripId,
  routeId: TRIP_1.gtfsRouteId,
  startTime: TRIP_1.origination.departureTime,
  startDate: SERVICE_DAY,
  scheduleRelationship: "SCHEDULED",
};
const TRIP_3_DESCRIPTOR = {
  tripId: TRIP_3.gtfsTripId,
  routeId: TRIP_3.gtfsRouteId,
  startTime: TRIP_3.origination.departureTime,
  startDate: SERVICE_DAY,
  scheduleRelationship: "SCHEDULED",
};

const STOP_MAPPING = new StopGtfsIdMapping(
  new Map([
    [1, StopGtfsIdCollection.simple(1, "stop-1")],
    [2, StopGtfsIdCollection.simple(2, "stop-2")],
    [3, StopGtfsIdCollection.simple(3, "stop-3")],
    [4, StopGtfsIdCollection.simple(4, "stop-4")],
    [5, StopGtfsIdCollection.simple(5, "stop-5")],
  ]),
);

const LINE_GTFS_ID_MAPPING = new LineGtfsIdMapping(
  new Map([[1, LineGtfsIdCollection.simple(1, "route-1")]]),
);
const LINE_ROUTES_MAPPING = LineRoutesMapping.simple({
  1: [
    {
      color: null,
      serviceTags: [],
      stops: [
        { stopId: 1, hideUnlessServed: false },
        { stopId: 2, hideUnlessServed: false },
        { stopId: 3, hideUnlessServed: false },
        { stopId: 4, hideUnlessServed: false },
        { stopId: 5, hideUnlessServed: false },
      ],
    },
  ],
});
const BONUS_LINES_MAPPING = BonusLinesMapping.build({});

describe("GtfsRealtimeDataParser", () => {
  it("parses realtime feed into updated trips and drops invalid updates", () => {
    const errors: GtfsTripUpdateParsingError[] = [];
    const parser = new GtfsRealtimeDataParser({
      timezone: TIMEZONE,
      stopGtfsIdMapping: STOP_MAPPING,
      lineGtfsIdMapping: LINE_GTFS_ID_MAPPING,
      lineRoutesMapping: LINE_ROUTES_MAPPING,
      bonusLinesMapping: BONUS_LINES_MAPPING,
      interpolationMode: "follow-spec",
      onError: (e) => errors.push(e),
    });

    const realtimeFeed = {
      tripUpdates: [
        // Valid update.
        {
          trip: TRIP_1_DESCRIPTOR,
          stopTimeUpdate: [
            {
              stopSequence: TRIP_1.origination.gtfsStopSequence,
              stopId: "stop-1",
              arrival: { delay: 120 },
              departure: { delay: 120 },
              scheduleRelationship: "SCHEDULED",
            },
          ],
        },

        // Invalid update.
        {
          trip: {
            scheduleRelationship: "CHEESEBURGER",
          },
        },
      ],
    };

    const parsed = parser.parse(realtimeFeed, SCHEDULE);

    expect(parsed.allTrips()).toHaveLength(1);
    const updatedTrip = itsOk(parsed.allTrips()[0]);
    if (!(updatedTrip instanceof GtfsUpdatedTrip)) throw new Error();

    expect(updatedTrip.scheduledTrip.gtfsTripId).toBe(TRIP_1.gtfsTripId);
    const parsedDepartureTime =
      updatedTrip.origination.knownRealtimeDepartureTime;
    const expectedDepartureTime = TRIP_1.origination.departureTime
      .toInstant(TRIP_1_DESCRIPTOR.startDate, TIMEZONE)
      .add({ seconds: 120 });
    expect(parsedDepartureTime?.equals(expectedDepartureTime)).toBe(true);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toBeInstanceOf(
      UnsupportedTripUpdateScheduleRelationshipError,
    );
  });

  it("tracks broken transfers for cancelled trips", () => {
    const errors: GtfsTripUpdateParsingError[] = [];
    const parser = new GtfsRealtimeDataParser({
      timezone: TIMEZONE,
      stopGtfsIdMapping: STOP_MAPPING,
      lineGtfsIdMapping: LINE_GTFS_ID_MAPPING,
      lineRoutesMapping: LINE_ROUTES_MAPPING,
      bonusLinesMapping: BONUS_LINES_MAPPING,
      interpolationMode: "follow-spec",
      onError: (e) => errors.push(e),
    });

    const realtimeFeed = {
      tripUpdates: [
        {
          trip: { ...TRIP_1_DESCRIPTOR, scheduleRelationship: "CANCELED" },
        },
      ],
    };

    const transfers = [
      new GtfsEntireVehicleFormsServiceTransfer({
        fromTripId: TRIP_1.gtfsTripId,
        toTripId: TRIP_2.gtfsTripId,
      }),
    ];
    const schedule = SCHEDULE.with({ transfers });
    const parsed = parser.parse(realtimeFeed, schedule);

    expect(errors).toHaveLength(0);
    expect(parsed.allTrips()).toHaveLength(1);
    const updatedTrip = itsOk(parsed.allTrips()[0]);
    if (!(updatedTrip instanceof GtfsUpdatedTrip)) throw new Error();
    expect(updatedTrip.isCancelled).toBe(true);

    const sd = TRIP_1_DESCRIPTOR.startDate;
    const brokenTrip1 = parsed.getBrokenTransfersForTrip(TRIP_1.gtfsTripId, sd);
    const brokenTrip2 = parsed.getBrokenTransfersForTrip(TRIP_2.gtfsTripId, sd);

    expect(brokenTrip1).toHaveLength(1);
    expect(brokenTrip1[0]?.transfer.type).toBe("entire-vehicle-forms-service");
    expect(brokenTrip1[0]?.transfer.fromTripId).toBe(TRIP_1.gtfsTripId);
    expect(brokenTrip1[0]?.transfer.toTripId).toBe(TRIP_2.gtfsTripId);
    expect(brokenTrip1[0]?.serviceDay).toBe(TRIP_1_DESCRIPTOR.startDate);

    expect(brokenTrip2).toHaveLength(1);
    expect(brokenTrip2[0]?.transfer.type).toBe("entire-vehicle-forms-service");
    expect(brokenTrip2[0]?.transfer.fromTripId).toBe(TRIP_1.gtfsTripId);
    expect(brokenTrip2[0]?.transfer.toTripId).toBe(TRIP_2.gtfsTripId);
    expect(brokenTrip2[0]?.serviceDay).toBe(TRIP_1_DESCRIPTOR.startDate);
  });

  it("breaks a transfer when the next trip skips its origin", () => {
    const transfer = new GtfsEntireVehicleFormsServiceTransfer({
      fromTripId: TRIP_2.gtfsTripId,
      toTripId: TRIP_3.gtfsTripId,
    });
    const schedule = SCHEDULE.with({ transfers: [transfer] });

    const errors: GtfsTripUpdateParsingError[] = [];
    const parser = new GtfsRealtimeDataParser({
      timezone: TIMEZONE,
      stopGtfsIdMapping: STOP_MAPPING,
      lineGtfsIdMapping: LINE_GTFS_ID_MAPPING,
      lineRoutesMapping: LINE_ROUTES_MAPPING,
      bonusLinesMapping: BONUS_LINES_MAPPING,
      interpolationMode: "follow-spec",
      onError: (e) => errors.push(e),
    });

    const realtimeFeed = {
      tripUpdates: [
        {
          trip: TRIP_3_DESCRIPTOR,
          stopTimeUpdate: [
            {
              stopSequence: TRIP_3.origination.gtfsStopSequence,
              stopId: "stop-3",
              scheduleRelationship: "SKIPPED",
            },
          ],
        },
      ],
    };

    const parsed = parser.parse(realtimeFeed, schedule);

    expect(errors).toEqual([]);

    const trips = parsed.allTrips();
    expect(trips).toHaveLength(1);
    expect(trips[0]).toBeInstanceOf(GtfsReplacedTrip);
    expect(trips[0]?.origination.stopId).toBe(4);

    const trip2BrokenTransfers = parsed
      .getBrokenTransfersForTrip(TRIP_2.gtfsTripId, SERVICE_DAY)
      .map((x) => x.transfer);

    const trip3BrokenTransfers = parsed
      .getBrokenTransfersForTrip(TRIP_3.gtfsTripId, SERVICE_DAY)
      .map((x) => x.transfer);

    expect(trip2BrokenTransfers).toEqual([transfer]);
    expect(trip3BrokenTransfers).toEqual([transfer]);
  });
});
