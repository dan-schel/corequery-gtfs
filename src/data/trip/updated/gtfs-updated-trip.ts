import { itsOk } from "@dan-schel/js-utils";
import type { GtfsScheduledTrip } from "../scheduled/gtfs-scheduled-trip.js";
import type { GtfsUpdatedTripMovement } from "./types.js";
import type { GtfsUpdatedTripOriginatingMovement } from "./gtfs-updated-trip-originating-movement.js";
import type { GtfsUpdatedTripTerminatingMovement } from "./gtfs-updated-trip-terminating-movement.js";
import type { Color } from "../../../corequery-types.js";
import type { TripUpdateJson } from "../../raw/realtime-data-json.js";

type GtfsUpdatedTripFields = {
  readonly scheduledTrip: GtfsScheduledTrip;

  readonly serviceDay: Temporal.PlainDate;

  readonly movements: readonly GtfsUpdatedTripMovement[];
  readonly isCancelled: boolean;

  // Optional, as it's only for debugging, so attaching is best effort (reduces
  // needing to do it for unit tests, etc.).
  readonly tripUpdateJson?: TripUpdateJson | null;
};

export class GtfsUpdatedTrip {
  readonly scheduledTrip: GtfsScheduledTrip;

  // An updated trip is not recurring. It only ever applies to a single
  // instance of a trip.
  readonly serviceDay: Temporal.PlainDate;

  readonly movements: readonly GtfsUpdatedTripMovement[];
  readonly isCancelled: boolean;

  readonly tripUpdateJson: TripUpdateJson | null;

  constructor(fields: GtfsUpdatedTripFields) {
    this.scheduledTrip = fields.scheduledTrip;
    this.serviceDay = fields.serviceDay;
    this.movements = fields.movements;
    this.isCancelled = fields.isCancelled;
    this.tripUpdateJson = fields.tripUpdateJson ?? null;

    if (this.movements.length < 2) throw new Error("Must have 2+ movements.");

    const originOk = itsOk(this.movements[0]).type === "originating";
    const terminusOk = itsOk(this.movements.at(-1)).type === "terminating";
    const othersOk = this.movements.slice(1, -1).every((m) => m.isNonTerminal);
    if (!originOk) throw new Error("First movement of wrong type.");
    if (!terminusOk) throw new Error("Last movement of wrong type");
    if (!othersOk) throw new Error("Some terminal movements in wrong places.");
  }

  with(newValues: Partial<GtfsUpdatedTripFields>): GtfsUpdatedTrip {
    return new GtfsUpdatedTrip({ ...this, ...newValues });
  }

  get gtfsTripId(): string {
    return this.scheduledTrip.gtfsTripId;
  }

  get gtfsRouteId(): string {
    return this.scheduledTrip.gtfsRouteId;
  }

  get origination(): GtfsUpdatedTripOriginatingMovement {
    const firstMovement = this.movements[0];
    if (firstMovement?.type === "originating") return firstMovement;

    // Can't happen. Checked in constructor.
    throw new Error();
  }

  get termination(): GtfsUpdatedTripTerminatingMovement {
    const lastMovement = this.movements.at(-1);
    if (lastMovement?.type === "terminating") return lastMovement;

    // Can't happen. Checked in constructor.
    throw new Error();
  }

  requireMovementIndex(movement: GtfsUpdatedTripMovement): number {
    const index = this.movements.indexOf(movement);
    if (index === -1) throw new Error("Movement not found in trip.");
    return index;
  }

  get lineIds(): readonly number[] {
    return this.scheduledTrip.lineIds;
  }

  get serviceTags(): readonly number[] {
    return this.scheduledTrip.serviceTags;
  }

  get color(): Color | null {
    return this.scheduledTrip.color;
  }

  static unmodified(
    trip: GtfsScheduledTrip,
    serviceDay: Temporal.PlainDate,
    timezone: string,
  ): GtfsUpdatedTrip {
    return new GtfsUpdatedTrip({
      scheduledTrip: trip,
      serviceDay,
      movements: trip.movements.map((m) =>
        m.asHollowUpdatedTripMovement(serviceDay, timezone),
      ),
      isCancelled: false,
    });
  }
}
