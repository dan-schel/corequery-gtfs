import type { Color } from "../../../corequery-types.js";
import { GtfsCalendar } from "../../gtfs-calendar.js";
import { itsOk } from "@dan-schel/js-utils";
import { GtfsScheduledTripOriginatingMovement } from "./gtfs-scheduled-trip-originating-movement.js";
import { GtfsScheduledTripTerminatingMovement } from "./gtfs-scheduled-trip-terminating-movement.js";
import type { GtfsScheduledTripMovement } from "./types.js";
import type { GtfsStopTime } from "../../gtfs-stop-time.js";
import { GtfsScheduledTripRegularMovement } from "./gtfs-scheduled-trip-regular-movement.js";

export type GtfsScheduledTripFields = {
  readonly gtfsTripId: string;
  readonly gtfsRouteId: string;
  readonly calendar: GtfsCalendar;
  readonly movements: readonly GtfsScheduledTripMovement[];
  readonly lineIds: readonly number[];
  readonly color: Color | null;
  readonly serviceTags: readonly number[];
};

export class GtfsScheduledTrip {
  readonly gtfsTripId: string;
  readonly gtfsRouteId: string;
  readonly calendar: GtfsCalendar;
  readonly movements: readonly GtfsScheduledTripMovement[];
  readonly lineIds: readonly number[];
  readonly color: Color | null;
  readonly serviceTags: readonly number[];

  constructor(fields: GtfsScheduledTripFields) {
    this.gtfsTripId = fields.gtfsTripId;
    this.gtfsRouteId = fields.gtfsRouteId;
    this.calendar = fields.calendar;
    this.movements = fields.movements;
    this.lineIds = fields.lineIds;
    this.color = fields.color;
    this.serviceTags = fields.serviceTags;

    if (this.lineIds.length < 1) throw new Error("Must have 1+ line IDs.");
    if (this.movements.length < 2) throw new Error("Must have 2+ movements.");

    const originOk = itsOk(this.movements[0]).type === "originating";
    const terminusOk = itsOk(this.movements.at(-1)).type === "terminating";
    const othersOk = this.movements.slice(1, -1).every((m) => m.isNonTerminal);
    if (!originOk) throw new Error("First movement of wrong type.");
    if (!terminusOk) throw new Error("Last movement of wrong type");
    if (!othersOk) throw new Error("Some terminal movements in wrong places.");
  }

  with(newValues: Partial<GtfsScheduledTripFields>): GtfsScheduledTrip {
    return new GtfsScheduledTrip({ ...this, ...newValues });
  }

  get origination(): GtfsScheduledTripOriginatingMovement {
    const firstMovement = this.movements[0];
    if (firstMovement?.type === "originating") return firstMovement;

    // Can't happen. Checked in constructor.
    throw new Error();
  }

  get termination(): GtfsScheduledTripTerminatingMovement {
    const lastMovement = this.movements.at(-1);
    if (lastMovement?.type === "terminating") return lastMovement;

    // Can't happen. Checked in constructor.
    throw new Error();
  }

  requireMovementIndex(movement: GtfsScheduledTripMovement): number {
    const index = this.movements.indexOf(movement);
    if (index === -1) throw new Error("Movement not found in trip.");
    return index;
  }

  static simple({
    gtfsTripId,
    originStopId,
    originGtfsStopId = `stop-${originStopId}`,
    originationTime,
    terminusStopId,
    terminationTime,
    terminusGtfsStopId = `stop-${terminusStopId}`,
  }: {
    gtfsTripId: string;
    originStopId: number;
    originGtfsStopId?: string;
    originationTime: GtfsStopTime;
    terminusStopId: number;
    terminusGtfsStopId?: string;
    terminationTime: GtfsStopTime;
  }) {
    return new GtfsScheduledTrip({
      gtfsTripId,
      gtfsRouteId: "route-1",
      calendar: GtfsCalendar.everyday("cal-1"),
      movements: [
        new GtfsScheduledTripOriginatingMovement({
          stopId: originStopId,
          positionId: null,
          departureTime: originationTime,
          gtfsIdMetadata: {
            type: "general",
            id: originGtfsStopId,
            stopId: originStopId,
          },
          gtfsStopSequence: 1,
        }),
        new GtfsScheduledTripTerminatingMovement({
          stopId: terminusStopId,
          positionId: null,
          arrivalTime: terminationTime,
          gtfsIdMetadata: {
            type: "general",
            id: terminusGtfsStopId,
            stopId: terminusStopId,
          },
          gtfsStopSequence: 2,
        }),
      ],
      lineIds: [1],
      color: null,
      serviceTags: [],
    });
  }

  static threeStop({
    gtfsTripId,
    originStopId,
    originGtfsStopId = `stop-${originStopId}`,
    originationTime,
    intermediateStopId,
    intermediateGtfsStopId = `stop-${intermediateStopId}`,
    intermediateTime,
    terminusStopId,
    terminationTime,
    terminusGtfsStopId = `stop-${terminusStopId}`,
  }: {
    gtfsTripId: string;
    originStopId: number;
    originGtfsStopId?: string;
    originationTime: GtfsStopTime;
    intermediateStopId: number;
    intermediateGtfsStopId?: string;
    intermediateTime: GtfsStopTime;
    terminusStopId: number;
    terminusGtfsStopId?: string;
    terminationTime: GtfsStopTime;
  }) {
    return new GtfsScheduledTrip({
      gtfsTripId,
      gtfsRouteId: "route-1",
      calendar: GtfsCalendar.everyday("cal-1"),
      movements: [
        new GtfsScheduledTripOriginatingMovement({
          stopId: originStopId,
          positionId: null,
          departureTime: originationTime,
          gtfsIdMetadata: {
            type: "general",
            id: originGtfsStopId,
            stopId: originStopId,
          },
          gtfsStopSequence: 1,
        }),
        new GtfsScheduledTripRegularMovement({
          stopId: intermediateStopId,
          positionId: null,
          arrivalTime: intermediateTime,
          departureTime: intermediateTime,
          picksUp: true,
          dropsOff: true,
          gtfsIdMetadata: {
            type: "general",
            id: intermediateGtfsStopId,
            stopId: intermediateStopId,
          },
          gtfsStopSequence: 2,
        }),
        new GtfsScheduledTripTerminatingMovement({
          stopId: terminusStopId,
          positionId: null,
          arrivalTime: terminationTime,
          gtfsIdMetadata: {
            type: "general",
            id: terminusGtfsStopId,
            stopId: terminusStopId,
          },
          gtfsStopSequence: 3,
        }),
      ],
      lineIds: [1],
      color: null,
      serviceTags: [],
    });
  }
}
