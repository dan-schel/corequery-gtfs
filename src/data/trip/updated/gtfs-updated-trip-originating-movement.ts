import type { ServiceOriginatingMovementFields } from "../../../corequery-types.js";
import { toCorequeryServicePosition } from "../utils.js";
import type { StopGtfsIdMetadata } from "../../ids/stop-gtfs-id-metadata.js";
import { GtfsReplacedTripOriginatingMovement } from "../replaced/gtfs-replaced-trip-originating-movement.js";
import type { IGtfsUpdatedTripServicingMovement } from "./types.js";

export type GtfsUpdatedTripOriginatingMovementFields = {
  readonly stopId: number;
  readonly originalPositionId: number | null;
  readonly currentPositionId: number | null;

  readonly scheduledDepartureTime: Temporal.Instant;
  readonly knownRealtimeDepartureTime: Temporal.Instant | null;
  readonly assumedRealtimeDepartureTime: Temporal.Instant | null;

  readonly originalGtfsIdMetadata: StopGtfsIdMetadata;
  readonly currentGtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;
};

export class GtfsUpdatedTripOriginatingMovement implements IGtfsUpdatedTripServicingMovement {
  readonly stopId: number;
  readonly originalPositionId: number | null;
  readonly currentPositionId: number | null;

  readonly scheduledDepartureTime: Temporal.Instant;
  readonly knownRealtimeDepartureTime: Temporal.Instant | null;
  readonly assumedRealtimeDepartureTime: Temporal.Instant | null;

  readonly originalGtfsIdMetadata: StopGtfsIdMetadata;
  readonly currentGtfsIdMetadata: StopGtfsIdMetadata;
  readonly gtfsStopSequence: number;

  constructor(fields: GtfsUpdatedTripOriginatingMovementFields) {
    this.stopId = fields.stopId;
    this.originalPositionId = fields.originalPositionId;
    this.currentPositionId = fields.currentPositionId;

    this.scheduledDepartureTime = fields.scheduledDepartureTime;
    this.knownRealtimeDepartureTime = fields.knownRealtimeDepartureTime;
    this.assumedRealtimeDepartureTime = fields.assumedRealtimeDepartureTime;

    this.originalGtfsIdMetadata = fields.originalGtfsIdMetadata;
    this.currentGtfsIdMetadata = fields.currentGtfsIdMetadata;
    this.gtfsStopSequence = fields.gtfsStopSequence;
  }

  with(
    newValues: Partial<GtfsUpdatedTripOriginatingMovementFields>,
  ): GtfsUpdatedTripOriginatingMovement {
    return new GtfsUpdatedTripOriginatingMovement({ ...this, ...newValues });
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
    return this.effectiveDepartureTime;
  }

  asCorequeryFields(): ServiceOriginatingMovementFields {
    return {
      stopId: this.stopId,
      originalPosition: toCorequeryServicePosition(this.originalPositionId),
      currentPosition: toCorequeryServicePosition(this.currentPositionId),

      ...this._departureTimeCorequeryFields,
    };
  }

  private get _departureTimeCorequeryFields() {
    if (this.knownRealtimeDepartureTime !== null) {
      return {
        departureTimeType: "provided-live-time" as const,
        departureTime: this.knownRealtimeDepartureTime,
        formerDepartureTime: this.scheduledDepartureTime,
      };
    } else if (this.assumedRealtimeDepartureTime !== null) {
      return {
        departureTimeType: "interpolated-live-time" as const,
        departureTime: this.assumedRealtimeDepartureTime,
        formerDepartureTime: this.scheduledDepartureTime,
      };
    } else {
      return {
        departureTimeType: "scheduled-time" as const,
        departureTime: this.scheduledDepartureTime,
        formerDepartureTime: null,
      };
    }
  }

  get effectiveDepartureTime() {
    return (
      this.knownRealtimeDepartureTime ??
      this.assumedRealtimeDepartureTime ??
      this.scheduledDepartureTime
    );
  }

  get effectiveTimes() {
    return [this.effectiveDepartureTime];
  }

  get knownRealtimeDelay(): Temporal.Duration | null {
    if (this.knownRealtimeDepartureTime == null) return null;

    return this.knownRealtimeDepartureTime.since(this.scheduledDepartureTime);
  }

  asReplacedTripOriginatingMovement(): GtfsReplacedTripOriginatingMovement {
    return new GtfsReplacedTripOriginatingMovement({
      stopId: this.stopId,
      originalPositionId: this.originalPositionId,
      currentPositionId: this.currentPositionId,
      scheduledDepartureTime: this.scheduledDepartureTime,
      knownRealtimeDepartureTime: this.knownRealtimeDepartureTime,
      assumedRealtimeDepartureTime: this.assumedRealtimeDepartureTime,
      gtfsIdMetadata: this.currentGtfsIdMetadata,
      gtfsStopSequence: this.gtfsStopSequence,
    });
  }
}
