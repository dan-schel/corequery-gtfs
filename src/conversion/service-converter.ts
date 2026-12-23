import { assertNever, itsOk } from "@dan-schel/js-utils";
import type {
  DepartureFields,
  ServiceFields,
  ServiceOriginatingMovementFields,
  ServicePassingMovementFields,
  ServiceRegularMovementFields,
  ServiceTerminatingMovementFields,
  EntireVehicleFormsServiceConnectionFields,
  GenericServiceConnectionFields,
  LightweightDeparture,
} from "../corequery-types.js";
import { GtfsScheduledTrip } from "../data/trip/scheduled/gtfs-scheduled-trip.js";
import type { GtfsDeparturesIteratorResult } from "../departures/iterator/gtfs-departures-iterator.js";
import { GtfsUpdatedTrip } from "../data/trip/updated/gtfs-updated-trip.js";
import { CorequeryIntrasourceId } from "./corequery-intrasource-id.js";
import type {
  GtfsScheduledTripMovement,
  GtfsScheduledTripServicingMovement,
} from "../data/trip/scheduled/types.js";
import { GtfsEntireVehicleFormsServiceTransfer } from "../data/gtfs-transfer.js";
import type { GtfsSystem } from "../gtfs-system.js";
import type {
  GtfsRealtimeTripMovement,
  GtfsRealtimeTripServicingMovement,
  GtfsTrip,
  GtfsTripServicingMovement,
} from "../data/trip/types.js";
import { GtfsAddedTrip } from "../data/trip/added/gtfs-added-trip.js";
import { GtfsReplacedTrip } from "../data/trip/replaced/gtfs-replaced-trip.js";
import type { GtfsTimeRounding } from "../gtfs-service-source.js";
import { ServiceTimeRounder } from "./service-time-rounder.js";
import { GtfsScheduledTripOriginatingMovement } from "../data/trip/scheduled/gtfs-scheduled-trip-originating-movement.js";
import { GtfsScheduledTripRegularMovement } from "../data/trip/scheduled/gtfs-scheduled-trip-regular-movement.js";
import { GtfsScheduledTripTerminatingMovement } from "../data/trip/scheduled/gtfs-scheduled-trip-terminating-movement.js";
import { DebugPageSystem } from "../debug-pages/debug-page-system.js";

export type ServiceConverterFields<
  CorequeryDepartureClass,
  CorequeryServiceClass,
  CorequeryTagsClass,
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
  CorequeryServicePassingMovementClass,
  CorequeryEntireVehicleFormsServiceConnectionClass,
  CorequeryGenericServiceConnectionClass,
> = {
  readonly sourceId: string;
  readonly gtfsSystem: GtfsSystem;
  readonly timeRounding: GtfsTimeRounding;

  readonly buildDeparture: (
    fields: DepartureFields<CorequeryServiceClass>,
  ) => CorequeryDepartureClass;

  readonly buildService: (
    fields: ServiceFields<
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass,
      CorequeryServicePassingMovementClass,
      CorequeryEntireVehicleFormsServiceConnectionClass,
      CorequeryGenericServiceConnectionClass
    >,
  ) => CorequeryServiceClass;

  readonly buildTags: (tags: Set<number>) => CorequeryTagsClass;

  readonly buildServiceOriginatingMovement: (
    fields: ServiceOriginatingMovementFields,
  ) => CorequeryServiceOriginatingMovementClass;

  readonly buildServiceRegularMovement: (
    fields: ServiceRegularMovementFields,
  ) => CorequeryServiceRegularMovementClass;

  readonly buildServiceTerminatingMovement: (
    fields: ServiceTerminatingMovementFields,
  ) => CorequeryServiceTerminatingMovementClass;

  readonly buildServicePassingMovement: (
    fields: ServicePassingMovementFields,
  ) => CorequeryServicePassingMovementClass;

  readonly buildServiceEntireVehicleFormsConnection: (
    fields: EntireVehicleFormsServiceConnectionFields,
  ) => CorequeryEntireVehicleFormsServiceConnectionClass;

  readonly buildServiceGenericConnection: (
    fields: GenericServiceConnectionFields,
  ) => CorequeryGenericServiceConnectionClass;
};

export class ServiceConverter<
  CorequeryDepartureClass,
  CorequeryServiceClass,
  CorequeryTagsClass,
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
  CorequeryServicePassingMovementClass,
  CorequeryEntireVehicleFormsServiceConnectionClass,
  CorequeryGenericServiceConnectionClass,
> {
  private readonly _sourceId: string;
  private readonly _gtfsSystem: GtfsSystem;

  private readonly _buildDeparture: (
    fields: DepartureFields<CorequeryServiceClass>,
  ) => CorequeryDepartureClass;

  private readonly _buildService: (
    fields: ServiceFields<
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass,
      CorequeryServicePassingMovementClass,
      CorequeryEntireVehicleFormsServiceConnectionClass,
      CorequeryGenericServiceConnectionClass
    >,
  ) => CorequeryServiceClass;

  private readonly _buildTags: (tags: Set<number>) => CorequeryTagsClass;

  private readonly _buildServiceOriginatingMovement: (
    fields: ServiceOriginatingMovementFields,
  ) => CorequeryServiceOriginatingMovementClass;

  private readonly _buildServiceRegularMovement: (
    fields: ServiceRegularMovementFields,
  ) => CorequeryServiceRegularMovementClass;

  private readonly _buildServiceTerminatingMovement: (
    fields: ServiceTerminatingMovementFields,
  ) => CorequeryServiceTerminatingMovementClass;

  private readonly _buildServicePassingMovement: (
    fields: ServicePassingMovementFields,
  ) => CorequeryServicePassingMovementClass;

  private readonly _buildServiceEntireVehicleFormsConnection: (
    fields: EntireVehicleFormsServiceConnectionFields,
  ) => CorequeryEntireVehicleFormsServiceConnectionClass;

  // We're only extracting the "entire vehicle forms"-type connections in the
  // GTFS data so far, but one day (probably if V/Line starts providing them) we
  // might have other types of connections as well, e.g. Maryborough trains
  // joining Ararat trains.
  private readonly _buildServiceGenericConnection: (
    fields: GenericServiceConnectionFields,
  ) => CorequeryGenericServiceConnectionClass;

  private readonly _rounder: ServiceTimeRounder;

  constructor(
    fields: ServiceConverterFields<
      CorequeryDepartureClass,
      CorequeryServiceClass,
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass,
      CorequeryServicePassingMovementClass,
      CorequeryEntireVehicleFormsServiceConnectionClass,
      CorequeryGenericServiceConnectionClass
    >,
  ) {
    this._sourceId = fields.sourceId;
    this._gtfsSystem = fields.gtfsSystem;

    this._buildDeparture = fields.buildDeparture;
    this._buildService = fields.buildService;
    this._buildTags = fields.buildTags;
    this._buildServiceOriginatingMovement =
      fields.buildServiceOriginatingMovement;
    this._buildServiceRegularMovement = fields.buildServiceRegularMovement;
    this._buildServiceTerminatingMovement =
      fields.buildServiceTerminatingMovement;
    this._buildServicePassingMovement = fields.buildServicePassingMovement;
    this._buildServiceEntireVehicleFormsConnection =
      fields.buildServiceEntireVehicleFormsConnection;
    this._buildServiceGenericConnection = fields.buildServiceGenericConnection;

    this._rounder = new ServiceTimeRounder(fields.timeRounding);
  }

  convertLightweightDeparture(
    result: GtfsDeparturesIteratorResult,
    timezone: string,
  ): LightweightDeparture<
    CorequeryTagsClass,
    CorequeryServiceOriginatingMovementClass,
    CorequeryServiceRegularMovementClass,
    CorequeryServiceTerminatingMovementClass
  > {
    const rawMovement = itsOk(result.trip.movements[result.movementIndex]);
    if (rawMovement.type === "passing") throw new Error("Bad movement.");

    const serviceDay = result.serviceDay;
    const tripId = result.trip.gtfsTripId;

    const movement = this._convertServicingMovement(
      rawMovement,
      serviceDay,
      timezone,
    );

    const nsoev = this._convertNextServiceOfEntireVehicle(tripId, serviceDay);

    return {
      sourceId: this._sourceId,
      intrasourceId: new CorequeryIntrasourceId(tripId, serviceDay).toString(),
      lineIds: result.trip.lineIds,
      serviceTags: this._buildTags(new Set(result.trip.serviceTags)),
      terminusStopId: result.trip.termination.stopId,
      movement,
      nextServiceOfEntireVehicle: nsoev,
    };
  }

  convertDeparture(
    result: GtfsDeparturesIteratorResult,
    timezone: string,
  ): CorequeryDepartureClass {
    if (result.trip instanceof GtfsScheduledTrip) {
      const service = this.convertScheduledTrip(
        result.trip,
        result.serviceDay,
        timezone,
      );
      return this._buildDeparture({
        service,
        movementIndex: result.movementIndex,
      });
    } else if (result.trip instanceof GtfsUpdatedTrip) {
      const service = this.convertUpdatedTrip(result.trip);
      return this._buildDeparture({
        service,
        movementIndex: result.movementIndex,
      });
    } else if (result.trip instanceof GtfsAddedTrip) {
      const service = this.convertAddedTrip(result.trip);
      return this._buildDeparture({
        service,
        movementIndex: result.movementIndex,
      });
    } else if (result.trip instanceof GtfsReplacedTrip) {
      const service = this.convertReplacedTrip(result.trip);
      return this._buildDeparture({
        service,
        movementIndex: result.movementIndex,
      });
    } else {
      assertNever(result.trip);
    }
  }

  convertScheduledTrip(
    trip: GtfsScheduledTrip,
    serviceDay: Temporal.PlainDate,
    timezone: string,
  ): CorequeryServiceClass {
    const tripId = trip.gtfsTripId;
    const id = new CorequeryIntrasourceId(tripId, serviceDay).toString();

    return this._buildService({
      sourceId: this._sourceId,
      intrasourceId: id,

      lineIds: trip.lineIds,
      tags: this._buildTags(new Set(trip.serviceTags)),
      color: trip.color,

      liveDataType: "scheduled",
      movements: trip.movements.map((m) =>
        this._convertScheduledTripMovement(m, serviceDay, timezone),
      ),
      isCancelled: false,

      connections: this._convertConnections(trip, serviceDay),

      debugPageSystemPath: DebugPageSystem.getSystemPathForServiceDebugPage(id),
    });
  }

  convertUpdatedTrip(trip: GtfsUpdatedTrip): CorequeryServiceClass {
    const tripId = trip.gtfsTripId;
    const id = new CorequeryIntrasourceId(tripId, trip.serviceDay).toString();

    return this._buildService({
      sourceId: this._sourceId,
      intrasourceId: id.toString(),

      lineIds: trip.lineIds,
      tags: this._buildTags(new Set(trip.serviceTags)),
      color: trip.color,

      liveDataType: "updated",
      movements: trip.movements.map((m) =>
        this._convertRealtimeTripMovement(m),
      ),
      isCancelled: trip.isCancelled,

      connections: this._convertConnections(trip, trip.serviceDay),

      debugPageSystemPath: DebugPageSystem.getSystemPathForServiceDebugPage(id),
    });
  }

  convertAddedTrip(trip: GtfsAddedTrip): CorequeryServiceClass {
    const tripId = trip.gtfsTripId;
    const id = new CorequeryIntrasourceId(tripId, trip.serviceDay).toString();

    return this._buildService({
      sourceId: this._sourceId,
      intrasourceId: id.toString(),

      lineIds: trip.lineIds,
      tags: this._buildTags(new Set(trip.serviceTags)),
      color: trip.color,

      liveDataType: "added",
      movements: trip.movements.map((m) =>
        this._convertRealtimeTripMovement(m),
      ),
      isCancelled: false,

      connections: this._convertConnections(trip, trip.serviceDay),

      debugPageSystemPath: DebugPageSystem.getSystemPathForServiceDebugPage(id),
    });
  }

  convertReplacedTrip(trip: GtfsReplacedTrip): CorequeryServiceClass {
    const tripId = trip.gtfsTripId;
    const id = new CorequeryIntrasourceId(tripId, trip.serviceDay).toString();

    return this._buildService({
      sourceId: this._sourceId,
      intrasourceId: id.toString(),

      lineIds: trip.lineIds,
      tags: this._buildTags(new Set(trip.serviceTags)),
      color: trip.color,

      liveDataType: "updated",
      movements: trip.movements.map((m) =>
        this._convertRealtimeTripMovement(m),
      ),
      isCancelled: false,

      connections: this._convertConnections(trip, trip.serviceDay),

      debugPageSystemPath: DebugPageSystem.getSystemPathForServiceDebugPage(id),
    });
  }

  private _convertServicingMovement(
    movement: GtfsTripServicingMovement,
    serviceDay: Temporal.PlainDate,
    timezone: string,
  ) {
    if (
      movement instanceof GtfsScheduledTripOriginatingMovement ||
      movement instanceof GtfsScheduledTripRegularMovement ||
      movement instanceof GtfsScheduledTripTerminatingMovement
    ) {
      return this._convertScheduledTripServicingMovement(
        movement,
        serviceDay,
        timezone,
      );
    } else {
      return this._convertRealtimeTripServicingMovement(movement);
    }
  }

  private _convertScheduledTripMovement(
    movement: GtfsScheduledTripMovement,
    serviceDay: Temporal.PlainDate,
    timezone: string,
  ) {
    if (movement.type === "passing") {
      return this._buildServicePassingMovement(movement.asCorequeryFields());
    } else {
      return this._convertScheduledTripServicingMovement(
        movement,
        serviceDay,
        timezone,
      );
    }
  }

  private _convertScheduledTripServicingMovement(
    movement: GtfsScheduledTripServicingMovement,
    serviceDay: Temporal.PlainDate,
    timezone: string,
  ) {
    if (movement.type === "originating") {
      const fields = movement.asCorequeryFields(serviceDay, timezone);
      const rounded = this._rounder.roundOriginatingMovement(fields);
      return this._buildServiceOriginatingMovement(rounded);
    } else if (movement.type === "regular") {
      const fields = movement.asCorequeryFields(serviceDay, timezone);
      const rounded = this._rounder.roundRegularMovement(fields);
      return this._buildServiceRegularMovement(rounded);
    } else if (movement.type === "terminating") {
      const fields = movement.asCorequeryFields(serviceDay, timezone);
      const rounded = this._rounder.roundTerminatingMovement(fields);
      return this._buildServiceTerminatingMovement(rounded);
    } else {
      assertNever(movement);
    }
  }

  private _convertRealtimeTripMovement(movement: GtfsRealtimeTripMovement) {
    if (movement.type === "passing") {
      return this._buildServicePassingMovement(movement.asCorequeryFields());
    } else {
      return this._convertRealtimeTripServicingMovement(movement);
    }
  }

  private _convertRealtimeTripServicingMovement(
    movement: GtfsRealtimeTripServicingMovement,
  ) {
    if (movement.type === "originating") {
      const fields = movement.asCorequeryFields();
      const rounded = this._rounder.roundOriginatingMovement(fields);
      return this._buildServiceOriginatingMovement(rounded);
    } else if (movement.type === "regular") {
      const fields = movement.asCorequeryFields();
      const rounded = this._rounder.roundRegularMovement(fields);
      return this._buildServiceRegularMovement(rounded);
    } else if (movement.type === "terminating") {
      const fields = movement.asCorequeryFields();
      const rounded = this._rounder.roundTerminatingMovement(fields);
      return this._buildServiceTerminatingMovement(rounded);
    } else {
      assertNever(movement);
    }
  }

  private _convertConnections(trip: GtfsTrip, serviceDay: Temporal.PlainDate) {
    const feed = this._gtfsSystem.requireFeed();

    return feed
      .getUpheldTransfersForTrip(trip.gtfsTripId, serviceDay)
      .map((transfer) => {
        if (transfer instanceof GtfsEntireVehicleFormsServiceTransfer) {
          const fromMe = transfer.fromTripId === trip.gtfsTripId;
          const otherTripId = fromMe ? transfer.toTripId : transfer.fromTripId;

          // Note: We don't need to check if the other trip is cancelled now,
          // since the transfer would be broken already in that case.

          const isid = new CorequeryIntrasourceId(otherTripId, serviceDay);

          return this._buildServiceEntireVehicleFormsConnection({
            type: "entire-vehicle-forms-service",
            direction: fromMe ? "to-other" : "from-other",
            otherServiceSourceId: this._sourceId,
            otherServiceIntrasourceId: isid.toString(),
          });
        } else {
          assertNever(transfer);
        }
      });
  }

  private _convertNextServiceOfEntireVehicle(
    gtfsTripId: string,
    serviceDay: Temporal.PlainDate,
  ) {
    const feed = this._gtfsSystem.requireFeed();
    const transfer = feed.getUpheldNextServiceOfEntireVehicle(
      gtfsTripId,
      serviceDay,
    );
    if (transfer == null) return null;

    // Should be safe, as we know the transfer is upheld for today.
    const nextService = feed.requireTrip(transfer.toTripId, serviceDay);

    return {
      lineIds: nextService.lineIds,
      serviceTags: this._buildTags(new Set(nextService.serviceTags)),
    };
  }
}
