import type { GtfsTransfer } from "./gtfs-transfer.js";

export type GtfsBrokenTransferReason =
  "trip-cancelled" | "connecting-stop-or-position-changed";

export class GtfsBrokenTransfer {
  constructor(
    readonly transfer: GtfsTransfer,
    readonly serviceDay: Temporal.PlainDate,
    readonly reason: GtfsBrokenTransferReason,
  ) {}

  equals(other: GtfsBrokenTransfer): boolean {
    return (
      this.transfer.equals(other.transfer) &&
      this.serviceDay.equals(other.serviceDay)
    );
  }
}

export class GtfsAddedTransfer {
  constructor(
    readonly transfer: GtfsTransfer,
    readonly serviceDay: Temporal.PlainDate,
  ) {}
}
