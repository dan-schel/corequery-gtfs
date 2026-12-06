import { listifyAnd } from "@dan-schel/js-utils";
import type {
  StopTimeUpdateJson,
  TripDescriptorJson,
  TripUpdateJson,
  UpdatedTimeJson,
} from "../data/raw/realtime-data-json.js";
import type {
  CalendarCsvRow,
  CalendarDatesCsvRow,
  StopTimesCsv,
  StopTimesCsvRow,
  TransfersCsvRow,
  TripsCsvRow,
} from "../data/raw/schedule-csvs.js";
import type { GtfsScheduledTrip } from "../data/trip/scheduled/gtfs-scheduled-trip.js";
import type { GtfsUpdatedTripMovement } from "../data/trip/updated/types.js";

export type GtfsParsingError =
  GtfsScheduleParsingError | GtfsRealtimeDataParsingError;

export type GtfsScheduleParsingError =
  GtfsCalendarParsingError | GtfsTripParsingError;

export type GtfsCalendarParsingError =
  | DuplicateCalendarIdError
  | UnexpectedCalendarDateExceptionTypeError
  | InvalidCalendarDateRangeError
  | MultipleExceptionsForSameDateError;

export type GtfsTripParsingError =
  | StopTimeReferencesNonExistentTripError
  | DuplicateTripIdError
  | TripReferencesNonExistentCalendarError
  | TripReferencesUnmappedRouteIdError
  | GtfsStopTimeNormalisationError
  | GtfsRouteMatchingError
  | GtfsTransferParsingError
  | StopTimeReferencesUnmappedStopIdError
  | UnexpectedPickupTypeError
  | UnexpectedDropOffTypeError;

export type GtfsStopTimeNormalisationError =
  InvalidStopSequenceError | MultipleStopSequencesError;

export type GtfsRouteMatchingError = NoMatchingRouteError;

export type GtfsTransferParsingError =
  | TransferReferencesNonExistentTrip
  | TransferIsNotFromTerminusError
  | TransferIsNotToOriginError
  | TransferReferencesTripAlreadyConnectedError
  | TransferIsNotInSeatTransferError
  | TransferIsNotSameStopAndPositionError
  | TransferCrossesCalendarsError
  | TransferRequiresTimeTravelError;

export type GtfsRealtimeDataParsingError = GtfsTripUpdateParsingError;

export type GtfsTripUpdateParsingError =
  | UnsupportedTripUpdateScheduleRelationshipError
  | GtfsUpdatedTripUpdateParsingError
  | GtfsCancelledTripUpdateParsingError
  | GtfsAddedTripUpdateParsingError;

export type GtfsUpdatedTripUpdateParsingError =
  | GtfsScheduledTripIdentificationError
  | GtfsRouteMatchingError
  | NoStopTimeUpdateFieldGivenError
  | UnsupportedStopTimeUpdateEntryScheduleRelationshipError
  | NecessaryFieldNotInStopTimeUpdateEntryError
  | StopTimeUpdateEntryReferencesNonExistentStopSequenceError
  | MultipleStopTimeUpdateEntriesForSameMovementIndexError
  | StopTimeUpdateEntryReferencesUnmappedStopIdError
  | StopTimeUpdateEntryChangesStopError
  | NeitherTimeNorDelayGivenError
  | TimeAndDelayDisagreeWithEachOtherError
  | NeitherArrivalNorDepartureGivenError
  | KnownDepartureTimesEntailTimeTravelError
  | TooFewSurvivingServicingMovementsError;

export type GtfsCancelledTripUpdateParsingError =
  GtfsScheduledTripIdentificationError;

export type GtfsAddedTripUpdateParsingError =
  | NecessaryFieldNotSuppliedForAddedTripError
  | AddedTripIdDuplicatesScheduledTripIdError
  | NoStopTimeUpdateFieldGivenError
  | UnsupportedStopTimeUpdateEntryScheduleRelationshipError
  | NecessaryFieldNotInStopTimeUpdateEntryError
  | StopTimeUpdateEntryReferencesUnmappedStopIdError
  | AddedTripStopTimeUpdateMissingTimeError
  | AddedTripReferencesUnmappedRouteIdError
  | GtfsRouteMatchingError
  | NonSequentialStopTimeUpdateEntryError;

export type GtfsScheduledTripIdentificationError =
  | NecessaryFieldNotInTripDescriptorError
  | TripDescriptorReferencesNonExistentTripIdError
  | TripDoesNotOccurOnStartDateError
  | TripDescriptorStartTimeDoesNotMatchTripOriginStopTimeError;

export class DuplicateCalendarIdError {
  readonly type = "duplicate-calendar";
  readonly severity = "error";

  constructor(readonly subsequentRowWithDuplicateId: CalendarCsvRow) {}

  formatDebugMessage() {
    return `Calendar with ID "${this.subsequentRowWithDuplicateId.service_id}" seen multiple times.`;
  }
}

export class InvalidCalendarDateRangeError {
  readonly type = "invalid-calendar-date-range";
  readonly severity = "error";

  constructor(readonly row: CalendarCsvRow) {}

  formatDebugMessage() {
    return `Calendar with ID "${this.row.service_id}" has an invalid date range.`;
  }
}

export class UnexpectedCalendarDateExceptionTypeError {
  readonly type = "unexpected-calendar-date-exception-type";
  readonly severity = "error";

  constructor(readonly row: CalendarDatesCsvRow) {}

  formatDebugMessage() {
    return `Exception for calendar "${this.row.service_id}" on "${this.row.date.toString()}" has unexpected exception_type "${this.row.exception_type}".`;
  }
}

export class MultipleExceptionsForSameDateError {
  readonly type = "multiple-exceptions-for-same-date";
  readonly severity = "info";

  constructor(readonly subsequentRowForSameDate: CalendarDatesCsvRow) {}

  formatDebugMessage() {
    return `Calendar with ID "${this.subsequentRowForSameDate.service_id}" has multiple exceptions on the same date "${this.subsequentRowForSameDate.date.toString()}".`;
  }
}

export class StopTimeReferencesNonExistentTripError {
  readonly type = "stop-time-references-non-existent-trip";
  readonly severity = "error";

  constructor(readonly stopTime: StopTimesCsvRow) {}

  formatDebugMessage() {
    return `Stop time references non-existent trip "${this.stopTime.trip_id}".`;
  }
}

export class DuplicateTripIdError {
  readonly type = "duplicate-trip-id";
  readonly severity = "error";

  constructor(readonly subsequentRowWithDuplicateId: TripsCsvRow) {}

  formatDebugMessage() {
    return `Trip with ID "${this.subsequentRowWithDuplicateId.trip_id}" seen multiple times.`;
  }
}

export class TripReferencesNonExistentCalendarError {
  readonly type = "trip-references-non-existent-calendar";
  readonly severity = "error";

  constructor(readonly trip: TripsCsvRow) {}

  formatDebugMessage() {
    return `Trip "${this.trip.trip_id}" references non-existent calendar "${this.trip.service_id}".`;
  }
}

export class TripReferencesUnmappedRouteIdError {
  readonly type = "trip-references-unmapped-route-id";
  readonly severity = "error";

  constructor(readonly trip: TripsCsvRow) {}

  formatDebugMessage() {
    return `Trip "${this.trip.trip_id}" references unmapped GTFS route ID "${this.trip.route_id}".`;
  }
}

export class StopTimeReferencesUnmappedStopIdError {
  readonly type = "stop-time-references-unmapped-stop-id";
  readonly severity = "error";

  constructor(readonly stopTime: StopTimesCsvRow) {}

  formatDebugMessage() {
    return `Stop time on trip "${this.stopTime.trip_id}" references unmapped GTFS stop ID "${this.stopTime.stop_id}".`;
  }
}

export class UnexpectedPickupTypeError {
  readonly type = "unexpected-pickup-type";
  readonly severity = "info";

  constructor(readonly stopTime: StopTimesCsvRow) {}

  formatDebugMessage() {
    return `Stop time on trip "${this.stopTime.trip_id}" at GTFS stop ID "${this.stopTime.stop_id}" has unexpected pickup_type "${this.stopTime.pickup_type}".`;
  }
}

export class UnexpectedDropOffTypeError {
  readonly type = "unexpected-drop-off-type";
  readonly severity = "info";

  constructor(readonly stopTime: StopTimesCsvRow) {}

  formatDebugMessage() {
    return `Stop time on trip "${this.stopTime.trip_id}" at GTFS stop ID "${this.stopTime.stop_id}" has unexpected drop_off_type "${this.stopTime.drop_off_type}".`;
  }
}

export class InvalidStopSequenceError {
  readonly type = "invalid-stop-sequence";
  readonly severity = "error";

  constructor(readonly stopTimes: StopTimesCsv) {}

  formatDebugMessage() {
    return `Stop times on trip "${this.stopTimes[0]?.trip_id}" have an invalid stop sequence.`;
  }
}

export class MultipleStopSequencesError {
  readonly type = "multiple-stop-sequences";
  readonly severity = "error";

  constructor(readonly stopTimes: StopTimesCsv) {}

  formatDebugMessage() {
    return `Stop times on trip "${this.stopTimes[0]?.trip_id}" have multiple sequences of entries.`;
  }
}

export class NoMatchingRouteError {
  readonly type = "no-matching-route";
  readonly severity = "error";

  constructor(readonly stopIds: readonly number[]) {}

  formatDebugMessage() {
    return `No route matches stops ${listifyAnd(this.stopIds.map((x) => x.toFixed()))}.`;
  }
}

export class TransferReferencesNonExistentTrip {
  readonly type = "transfer-references-non-existent-trip";
  readonly severity = "error";

  constructor(
    readonly transfer: TransfersCsvRow,
    readonly field: "from_trip_id" | "to_trip_id",
  ) {}

  formatDebugMessage() {
    return `Transfer references non-existent trip "${this.transfer[this.field]}".`;
  }
}

export class TransferIsNotFromTerminusError {
  readonly type = "transfer-is-not-from-terminus";
  readonly severity = "error";

  constructor(
    readonly transfer: TransfersCsvRow,
    readonly fromTrip: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Transfer from trip "${this.fromTrip.gtfsTripId}" does not transfer "from" its terminus.`;
  }
}

export class TransferIsNotToOriginError {
  readonly type = "transfer-is-not-to-origin";
  readonly severity = "error";

  constructor(
    readonly transfer: TransfersCsvRow,
    readonly toTrip: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Transfer to trip "${this.toTrip.gtfsTripId}" does not transfer "to" its origin.`;
  }
}

export class TransferReferencesTripAlreadyConnectedError {
  readonly type = "transfer-references-trip-already-connected";
  readonly severity = "error";

  constructor(
    readonly transfer: TransfersCsvRow,
    readonly tripWithExistingConnection: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Transfer references trip "${this.tripWithExistingConnection.gtfsTripId}", which is already connected.`;
  }
}

export class TransferIsNotInSeatTransferError {
  readonly type = "transfer-is-not-in-seat-transfer";
  readonly severity = "error";

  constructor(readonly transfer: TransfersCsvRow) {}

  formatDebugMessage() {
    return `Transfer from trip "${this.transfer.from_trip_id}" to trip "${this.transfer.to_trip_id}" is not an in-seat transfer.`;
  }
}

export class TransferIsNotSameStopAndPositionError {
  readonly type = "transfer-is-not-same-stop-and-position";
  readonly severity = "error";

  constructor(readonly transfer: TransfersCsvRow) {}

  formatDebugMessage() {
    return `Transfer from trip "${this.transfer.from_trip_id}" to trip "${this.transfer.to_trip_id}" does not occur at the same stop and/or position.`;
  }
}

export class TransferCrossesCalendarsError {
  readonly type = "transfer-crosses-calendars";
  readonly severity = "info";

  constructor(readonly transfer: TransfersCsvRow) {}

  formatDebugMessage() {
    return `Transfer made from trip "${this.transfer.from_trip_id}" to trip "${this.transfer.to_trip_id}", which aren't on the same calendar.`;
  }
}

export class TransferRequiresTimeTravelError {
  readonly type = "transfer-requires-time-travel";
  readonly severity = "error";

  constructor(readonly transfer: TransfersCsvRow) {}

  formatDebugMessage() {
    return `Transfer from trip "${this.transfer.from_trip_id}" to trip "${this.transfer.to_trip_id}" would require time travel.`;
  }
}

export class NecessaryFieldNotSuppliedForAddedTripError {
  readonly type = "necessary-field-not-supplied-for-added-trip";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly field: "tripId" | "routeId" | "startDate",
  ) {}

  formatDebugMessage() {
    return `Trip update for trip "${this.tripUpdate.trip.tripId}" is missing "${this.field}".`;
  }
}

export class AddedTripIdDuplicatesScheduledTripIdError {
  readonly type = "added-trip-id-duplicates-scheduled-trip-id";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly tripId: string,
  ) {}

  formatDebugMessage() {
    return `Added trip update uses ID "${this.tripId}", which is already used by a scheduled trip.`;
  }
}

export class AddedTripStopTimeUpdateMissingTimeError {
  readonly type = "added-trip-stop-time-update-missing-time";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
  ) {}

  formatDebugMessage() {
    return `Stop time update for trip "${this.tripUpdate.trip.tripId}" at stop "${this.stopTimeUpdateEntry.stopId}" is missing a required time field.`;
  }
}

export class AddedTripReferencesUnmappedRouteIdError {
  readonly type = "trip-references-unmapped-route-id";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly gtfsRouteId: string,
  ) {}

  formatDebugMessage() {
    return `Trip update for trip "${this.tripUpdate.trip.tripId}" references unmapped GTFS route ID "${this.gtfsRouteId}".`;
  }
}

export class NonSequentialStopTimeUpdateEntryError {
  readonly type = "non-sequential-stop-time-update-entry";
  readonly severity = "info";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly expectedStopSequence: number,
  ) {}

  formatDebugMessage() {
    return `Stop time updates on trip update "${this.tripUpdate.trip.tripId}" did not form a regular sequence.`;
  }
}

export class NoStopTimeUpdateFieldGivenError {
  readonly type = "no-stop-time-update-field-given";
  readonly severity = "error";

  constructor(readonly tripUpdate: TripUpdateJson) {}

  formatDebugMessage() {
    return `Trip update for trip "${this.tripUpdate.trip.tripId}" has no stop time updates.`;
  }
}

export class UnsupportedStopTimeUpdateEntryScheduleRelationshipError {
  readonly type = "unsupported-stop-time-update-entry-schedule-relationship";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" at stop "${this.stopTimeUpdateEntry.stopId}" has unsupported relationship "${this.stopTimeUpdateEntry.scheduleRelationship}".`;
  }
}

export class NecessaryFieldNotInStopTimeUpdateEntryError {
  readonly type = "necessary-field-not-in-stop-time-update-entry";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly field: "stopSequence" | "stopId",
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" at stop "${this.stopTimeUpdateEntry.stopId}" is missing ${this.field}.`;
  }
}

export class StopTimeUpdateEntryReferencesUnmappedStopIdError {
  readonly type = "stop-time-update-entry-references-unmapped-stop-id";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" references unmapped GTFS stop ID "${this.stopTimeUpdateEntry.stopId}".`;
  }
}

export class StopTimeUpdateEntryReferencesNonExistentStopSequenceError {
  readonly type =
    "stop-time-update-entry-references-non-existent-stop-sequence";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly matchedTrip: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" references non-existent movement, with stop sequence "${this.stopTimeUpdateEntry.stopSequence}".`;
  }
}

export class MultipleStopTimeUpdateEntriesForSameMovementIndexError {
  readonly type = "multiple-stop-time-update-entries-for-same-movement-index";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly matchedTrip: GtfsScheduledTrip,
    readonly matchedMovementIndex: number,
  ) {}

  formatDebugMessage() {
    return `Trip update on trip "${this.tripUpdate.trip.tripId}" has multiple entries for stop sequence "${this.stopTimeUpdateEntry.stopSequence}".`;
  }
}

// i.e. It doesn't just change the position/platform (which we're fine with),
// but the entire stop.
export class StopTimeUpdateEntryChangesStopError {
  readonly type = "stop-time-update-entry-changes-stop";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly matchedTrip: GtfsScheduledTrip,
    readonly matchedMovementIndex: number,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" changes stop at index ${this.matchedMovementIndex} to a different stop entirely.`;
  }
}

export class NeitherTimeNorDelayGivenError {
  readonly type = "neither-time-nor-delay-given";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly updatedTime: UpdatedTimeJson,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" has neither time nor delay.`;
  }
}

export class TimeAndDelayDisagreeWithEachOtherError {
  readonly type = "time-and-delay-disagree-with-each-other";
  readonly severity = "info";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
    readonly updatedTime: UpdatedTimeJson,
    readonly parsedFromTime: Temporal.Instant,
    readonly parsedFromDelay: Temporal.Instant,
  ) {}

  formatDebugMessage() {
    return `Time and delay value disagree on trip update "${this.tripUpdate.trip.tripId}" at stop "${this.stopTimeUpdateEntry.stopId}".`;
  }
}

export class NeitherArrivalNorDepartureGivenError {
  readonly type = "neither-arrival-nor-departure-given";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly stopTimeUpdateEntry: StopTimeUpdateJson,
  ) {}

  formatDebugMessage() {
    return `Stop time update on trip "${this.tripUpdate.trip.tripId}" at stop "${this.stopTimeUpdateEntry.stopId}" has neither arrival nor departure times.`;
  }
}

export class KnownDepartureTimesEntailTimeTravelError {
  readonly type = "known-departure-times-entail-time-travel";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly movements: readonly GtfsUpdatedTripMovement[],
  ) {}

  formatDebugMessage() {
    return `The real-time time values given on trip update "${this.tripUpdate.trip.tripId}" would entail time travel.`;
  }
}

export class TooFewSurvivingServicingMovementsError {
  readonly type = "too-few-surviving-servicing-movements";
  readonly severity = "error";

  constructor(
    readonly tripUpdate: TripUpdateJson,
    readonly survivingMovements: GtfsUpdatedTripMovement[],
  ) {}

  formatDebugMessage() {
    return `Trip update "${this.tripUpdate.trip.tripId}" leaves fewer than two movements when all skipped movements are removed.`;
  }
}

// Naming "necessary" rather that "required" since "required" implies that it
// breaks the GTFS-RT spec, but in reality it's just that we don't support other
// methods of identifying the trip yet.
export class NecessaryFieldNotInTripDescriptorError {
  readonly type = "necessary-field-not-in-trip-descriptor";
  readonly severity = "error";

  constructor(
    readonly tripDescriptor: TripDescriptorJson,
    readonly field: "tripId" | "startDate",
  ) {}

  formatDebugMessage() {
    return `Trip descriptor for trip "${this.tripDescriptor.tripId}" is missing ${this.field}.`;
  }
}

export class TripDescriptorReferencesNonExistentTripIdError {
  readonly type = "trip-descriptor-references-non-existent-trip-id";
  readonly severity = "error";

  constructor(readonly tripDescriptor: TripDescriptorJson) {}

  formatDebugMessage() {
    return `Trip descriptor references non-existent trip "${this.tripDescriptor.tripId}".`;
  }
}

export class TripDoesNotOccurOnStartDateError {
  readonly type = "trip-does-not-occur-on-start-date";
  readonly severity = "error";

  constructor(
    readonly tripDescriptor: TripDescriptorJson,
    readonly trip: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Trip update given on trip "${this.trip.gtfsTripId}" on "${this.tripDescriptor.startDate?.toString()}", but it doesn't run that day.`;
  }
}

export class TripDescriptorStartTimeDoesNotMatchTripOriginStopTimeError {
  readonly type =
    "trip-descriptor-start-time-does-not-match-trip-origin-stop-time";
  readonly severity = "info";

  constructor(
    readonly tripDescriptor: TripDescriptorJson,
    readonly trip: GtfsScheduledTrip,
  ) {}

  formatDebugMessage() {
    return `Start time given on trip descriptor for trip "${this.tripDescriptor.tripId}" does not match the origin time on the schedule.`;
  }
}

export class UnsupportedTripUpdateScheduleRelationshipError {
  readonly type = "unsupported-trip-update-schedule-relationship";
  readonly severity = "error";

  constructor(readonly tripUpdate: TripUpdateJson) {}

  formatDebugMessage() {
    return `Trip update for trip "${this.tripUpdate.trip.tripId}" has unsupported relationship "${this.tripUpdate.trip.scheduleRelationship}".`;
  }
}
