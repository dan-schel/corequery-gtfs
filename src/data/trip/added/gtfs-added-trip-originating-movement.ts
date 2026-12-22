import type { ServiceOriginatingMovementFields } from "../../../corequery-types.js";
import { toCorequeryServicePosition } from "../utils.js";
import type { StopGtfsIdMetadata } from "../../ids/stop-gtfs-id-metadata.js";
import type { IGtfsAddedTripServicingMovement } from "./types.js";

export type GtfsAddedTripOriginatingMovementFields = {
  readonly stopId: number;
  readonly positionId: number | null;

  readonly scheduledDepartureTime: Temporal.Instant | null;
  readonly knownRealtimeDepartureTime: Temporal.Instant;

  readonly gtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;
};

export class GtfsAddedTripOriginatingMovement implements IGtfsAddedTripServicingMovement {
  readonly stopId: number;
  readonly positionId: number | null;

  readonly scheduledDepartureTime: Temporal.Instant | null;
  readonly knownRealtimeDepartureTime: Temporal.Instant;

  readonly gtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;

  constructor(fields: GtfsAddedTripOriginatingMovementFields) {
    this.stopId = fields.stopId;
    this.positionId = fields.positionId;

    this.scheduledDepartureTime = fields.scheduledDepartureTime;
    this.knownRealtimeDepartureTime = fields.knownRealtimeDepartureTime;

    this.gtfsIdMetadata = fields.gtfsIdMetadata;
    this.gtfsStopSequence = fields.gtfsStopSequence;
  }

  with(
    newValues: Partial<GtfsAddedTripOriginatingMovementFields>,
  ): GtfsAddedTripOriginatingMovement {
    return new GtfsAddedTripOriginatingMovement({ ...this, ...newValues });
  }

  get type() {
    return "originating" as const;
  }

  get isServicing() {
    return true as const;
  }

  get isNonTerminal() {
    return false as const;
  }

  get timeRelevantToDeparturesAlgorithm() {
    return this.knownRealtimeDepartureTime;
  }

  asCorequeryFields(): ServiceOriginatingMovementFields {
    return {
      stopId: this.stopId,
      originalPosition: toCorequeryServicePosition(this.positionId),
      currentPosition: toCorequeryServicePosition(this.positionId),

      departureTimeType: "provided-live-time",
      departureTime: this.knownRealtimeDepartureTime,
      formerDepartureTime: this.scheduledDepartureTime,
    };
  }
}
