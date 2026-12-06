import { assertNever } from "@dan-schel/js-utils";
import type {
  DepartureFields,
  DeparturesIterationDirection,
  DeparturesIterator,
  DynamicPageSystem,
  EntireVehicleFormsServiceConnectionFields,
  GenericServiceConnectionFields,
  LightweightDeparture,
  ServiceFields,
  ServiceOriginatingMovementFields,
  ServicePassingMovementFields,
  ServiceRegularMovementFields,
  ServiceSource,
  ServiceTerminatingMovementFields,
} from "./corequery-types.js";
import { CorequeryIntrasourceId } from "./conversion/corequery-intrasource-id.js";
import { ServiceConverter } from "./conversion/service-converter.js";
import { GtfsScheduledTrip } from "./data/trip/scheduled/gtfs-scheduled-trip.js";
import type { GtfsSystem } from "./gtfs-system.js";
import { GtfsUpdatedTrip } from "./data/trip/updated/gtfs-updated-trip.js";
import { ServiceConversionIterator } from "./conversion/service-conversion-iterator.js";
import { GtfsAddedTrip } from "./data/trip/added/gtfs-added-trip.js";
import { GtfsReplacedTrip } from "./data/trip/replaced/gtfs-replaced-trip.js";
import { DebugPageSystem } from "./debug-pages/debug-page-system.js";

export type GtfsTimeRounding = "no-rounding" | "nearest-minute";

type GtfsServiceSourceFields<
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
  readonly name: string;
  readonly gtfsSystem: GtfsSystem;

  readonly departureIterationLimitHours: number | null;
  readonly timeRounding?: GtfsTimeRounding;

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

export class GtfsServiceSource<
  CorequeryDepartureClass,
  CorequeryServiceClass,
  CorequeryTagsClass,
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
  CorequeryServicePassingMovementClass,
  CorequeryEntireVehicleFormsServiceConnectionClass,
  CorequeryGenericServiceConnectionClass,
> implements ServiceSource<
  CorequeryDepartureClass,
  CorequeryServiceClass,
  LightweightDeparture<
    CorequeryTagsClass,
    CorequeryServiceOriginatingMovementClass,
    CorequeryServiceRegularMovementClass,
    CorequeryServiceTerminatingMovementClass
  >
> {
  readonly sourceId: string;
  readonly name: string;
  readonly gtfsSystem: GtfsSystem;

  readonly departureIterationLimitHours: number | null;

  private readonly _converter: ServiceConverter<
    CorequeryDepartureClass,
    CorequeryServiceClass,
    CorequeryTagsClass,
    CorequeryServiceOriginatingMovementClass,
    CorequeryServiceRegularMovementClass,
    CorequeryServiceTerminatingMovementClass,
    CorequeryServicePassingMovementClass,
    CorequeryEntireVehicleFormsServiceConnectionClass,
    CorequeryGenericServiceConnectionClass
  >;

  constructor(
    fields: GtfsServiceSourceFields<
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
    this.sourceId = fields.sourceId;
    this.name = fields.name;
    this.gtfsSystem = fields.gtfsSystem;

    this.departureIterationLimitHours = fields.departureIterationLimitHours;

    this._converter = new ServiceConverter<
      CorequeryDepartureClass,
      CorequeryServiceClass,
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass,
      CorequeryServicePassingMovementClass,
      CorequeryEntireVehicleFormsServiceConnectionClass,
      CorequeryGenericServiceConnectionClass
    >({
      sourceId: fields.sourceId,
      gtfsSystem: fields.gtfsSystem,
      timeRounding: fields.timeRounding ?? "no-rounding",
      buildDeparture: fields.buildDeparture,
      buildService: fields.buildService,
      buildTags: fields.buildTags,
      buildServiceOriginatingMovement: fields.buildServiceOriginatingMovement,
      buildServiceRegularMovement: fields.buildServiceRegularMovement,
      buildServiceTerminatingMovement: fields.buildServiceTerminatingMovement,
      buildServicePassingMovement: fields.buildServicePassingMovement,
      buildServiceEntireVehicleFormsConnection:
        fields.buildServiceEntireVehicleFormsConnection,
      buildServiceGenericConnection: fields.buildServiceGenericConnection,
    });
  }

  getService(intrasourceId: string): Promise<CorequeryServiceClass | null> {
    const id = CorequeryIntrasourceId.parse(intrasourceId);
    if (id == null) return Promise.resolve(null);

    const feed = this.gtfsSystem.requireFeed();
    const trip = feed.getTrip(id.gtfsTripId, id.serviceDay);
    if (trip == null) return Promise.resolve(null);

    if (trip instanceof GtfsScheduledTrip) {
      const result = this._converter.convertScheduledTrip(
        trip,
        id.serviceDay,
        feed.timezoneConfig.timezone,
      );
      return Promise.resolve(result);
    } else if (trip instanceof GtfsUpdatedTrip) {
      const result = this._converter.convertUpdatedTrip(trip);
      return Promise.resolve(result);
    } else if (trip instanceof GtfsAddedTrip) {
      const result = this._converter.convertAddedTrip(trip);
      return Promise.resolve(result);
    } else if (trip instanceof GtfsReplacedTrip) {
      const result = this._converter.convertReplacedTrip(trip);
      return Promise.resolve(result);
    } else {
      assertNever(trip);
    }
  }

  getDeparturesIterator(
    stopId: number,
    instant: Temporal.Instant,
    direction: DeparturesIterationDirection,
  ): DeparturesIterator<
    CorequeryDepartureClass,
    LightweightDeparture<
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass
    >
  > {
    const feed = this.gtfsSystem.requireFeed();
    const iterator = feed.createDepartureIterator(
      stopId,
      this.departureIterationLimitHours,
    );
    iterator.set(instant, direction);

    return new ServiceConversionIterator<
      CorequeryDepartureClass,
      CorequeryServiceClass,
      CorequeryTagsClass,
      CorequeryServiceOriginatingMovementClass,
      CorequeryServiceRegularMovementClass,
      CorequeryServiceTerminatingMovementClass,
      CorequeryServicePassingMovementClass,
      CorequeryEntireVehicleFormsServiceConnectionClass,
      CorequeryGenericServiceConnectionClass
    >(iterator, this._converter, feed.timezoneConfig.timezone);
  }

  get debugPageSystemPath() {
    return DebugPageSystem.HOME;
  }

  getDebugPageSystem(): DynamicPageSystem {
    return new DebugPageSystem(this.sourceId, this.name, this.gtfsSystem);
  }
}
