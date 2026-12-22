import type { ServiceTerminatingMovementFields } from "../../../corequery-types.js";
import { toCorequeryServicePosition } from "../utils.js";
import type { StopGtfsIdMetadata } from "../../ids/stop-gtfs-id-metadata.js";
import { GtfsReplacedTripTerminatingMovement } from "../replaced/gtfs-replaced-trip-terminating-movement.js";
import type { IGtfsUpdatedTripServicingMovement } from "./types.js";

export type GtfsUpdatedTripTerminatingMovementFields = {
  readonly stopId: number;
  readonly originalPositionId: number | null;
  readonly currentPositionId: number | null;

  readonly scheduledArrivalTime: Temporal.Instant;
  readonly knownRealtimeArrivalTime: Temporal.Instant | null;
  readonly assumedRealtimeArrivalTime: Temporal.Instant | null;

  readonly originalGtfsIdMetadata: StopGtfsIdMetadata;
  readonly currentGtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;
};

export class GtfsUpdatedTripTerminatingMovement implements IGtfsUpdatedTripServicingMovement {
  readonly stopId: number;
  readonly originalPositionId: number | null;
  readonly currentPositionId: number | null;

  readonly scheduledArrivalTime: Temporal.Instant;
  readonly knownRealtimeArrivalTime: Temporal.Instant | null;
  readonly assumedRealtimeArrivalTime: Temporal.Instant | null;

  readonly originalGtfsIdMetadata: StopGtfsIdMetadata;
  readonly currentGtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;

  constructor(fields: GtfsUpdatedTripTerminatingMovementFields) {
    this.stopId = fields.stopId;
    this.originalPositionId = fields.originalPositionId;
    this.currentPositionId = fields.currentPositionId;

    this.scheduledArrivalTime = fields.scheduledArrivalTime;
    this.knownRealtimeArrivalTime = fields.knownRealtimeArrivalTime;
    this.assumedRealtimeArrivalTime = fields.assumedRealtimeArrivalTime;

    this.originalGtfsIdMetadata = fields.originalGtfsIdMetadata;
    this.currentGtfsIdMetadata = fields.currentGtfsIdMetadata;
    this.gtfsStopSequence = fields.gtfsStopSequence;
  }

  with(
    newValues: Partial<GtfsUpdatedTripTerminatingMovementFields>,
  ): GtfsUpdatedTripTerminatingMovement {
    return new GtfsUpdatedTripTerminatingMovement({ ...this, ...newValues });
  }

  get type() {
    return "terminating" as const;
  }

  get isServicing() {
    return true as const;
  }

  get isNonTerminal() {
    return false as const;
  }

  get timeRelevantToDeparturesAlgorithm() {
    return this.effectiveArrivalTime;
  }

  asCorequeryFields(): ServiceTerminatingMovementFields {
    return {
      stopId: this.stopId,
      originalPosition: toCorequeryServicePosition(this.originalPositionId),
      currentPosition: toCorequeryServicePosition(this.currentPositionId),

      ...this._arrivalTimeCorequeryFields,
    };
  }

  private get _arrivalTimeCorequeryFields() {
    if (this.knownRealtimeArrivalTime !== null) {
      return {
        arrivalTimeType: "provided-live-time" as const,
        arrivalTime: this.knownRealtimeArrivalTime,
        formerArrivalTime: this.scheduledArrivalTime,
      };
    } else if (this.assumedRealtimeArrivalTime !== null) {
      return {
        arrivalTimeType: "interpolated-live-time" as const,
        arrivalTime: this.assumedRealtimeArrivalTime,
        formerArrivalTime: this.scheduledArrivalTime,
      };
    } else {
      return {
        arrivalTimeType: "scheduled-time" as const,
        arrivalTime: this.scheduledArrivalTime,
        formerArrivalTime: null,
      };
    }
  }

  get effectiveArrivalTime() {
    return (
      this.knownRealtimeArrivalTime ??
      this.assumedRealtimeArrivalTime ??
      this.scheduledArrivalTime
    );
  }

  get effectiveTimes() {
    return [this.effectiveArrivalTime];
  }

  get knownRealtimeDelay(): Temporal.Duration | null {
    if (this.knownRealtimeArrivalTime == null) return null;
    return this.knownRealtimeArrivalTime.since(this.scheduledArrivalTime);
  }

  asReplacedTripTerminatingMovement(): GtfsReplacedTripTerminatingMovement {
    return new GtfsReplacedTripTerminatingMovement({
      stopId: this.stopId,
      originalPositionId: this.originalPositionId,
      currentPositionId: this.currentPositionId,
      scheduledArrivalTime: this.scheduledArrivalTime,
      knownRealtimeArrivalTime: this.knownRealtimeArrivalTime,
      assumedRealtimeArrivalTime: this.assumedRealtimeArrivalTime,
      gtfsIdMetadata: this.currentGtfsIdMetadata,
      gtfsStopSequence: this.gtfsStopSequence,
    });
  }
}
