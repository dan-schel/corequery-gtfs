// Because we don't want to depend on CoreQuery. (Just because I'm scared of
// npm's peer dependency system and don't understand how it works!)

export type ServiceSource<
  CorequeryDepartureClass,
  CorequeryServiceClass,
  CorequeryLightweightDeparture,
> = {
  readonly sourceId: string;
  readonly name: string;
  readonly debugPageSystemPath: string | null;

  getService: (intrasourceId: string) => Promise<CorequeryServiceClass | null>;

  getDeparturesIterator: (
    stopId: number,
    instant: Temporal.Instant,
    direction: DeparturesIterationDirection,
  ) => DeparturesIterator<
    CorequeryDepartureClass,
    CorequeryLightweightDeparture
  >;

  getDebugPageSystem: () => DynamicPageSystem;
};

export type DeparturesIterator<
  CorequeryDepartureClass,
  CorequeryLightweightDeparture,
> = {
  peek: () => Promise<CorequeryLightweightDeparture | null>;
  skip: () => Promise<void>;
  take: () => Promise<CorequeryDepartureClass>;
};

export type LightweightDeparture<
  CorequeryTagsClass,
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
> = {
  readonly sourceId: string;
  readonly intrasourceId: string;
  readonly lineIds: readonly number[];
  readonly serviceTags: CorequeryTagsClass;

  readonly movement: CorequeryServiceServicingMovementClasses<
    CorequeryServiceOriginatingMovementClass,
    CorequeryServiceRegularMovementClass,
    CorequeryServiceTerminatingMovementClass
  >;

  readonly nextServiceOfEntireVehicle: {
    readonly lineIds: readonly number[];
    readonly serviceTags: CorequeryTagsClass;
  } | null;
};

export type DepartureFields<CorequeryServiceClass> = {
  readonly service: CorequeryServiceClass;
  readonly movementIndex: number;
};

export type ServiceFields<
  CorequeryTagsClass,
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
  CorequeryServicePassingMovementClass,
  CorequeryEntireVehicleFormsServiceConnectionClass,
  CorequeryGenericServiceConnectionClass,
> = {
  readonly sourceId: string;
  readonly intrasourceId: string;

  readonly lineIds: readonly number[];
  readonly tags: CorequeryTagsClass;
  readonly color: Color | null;

  readonly liveDataType: ServiceLiveDataType;
  readonly movements: readonly CorequeryServiceMovementClasses<
    CorequeryServiceOriginatingMovementClass,
    CorequeryServiceRegularMovementClass,
    CorequeryServiceTerminatingMovementClass,
    CorequeryServicePassingMovementClass
  >[];
  readonly isCancelled: boolean;

  readonly connections: readonly CorequeryServiceConnectionClasses<
    CorequeryEntireVehicleFormsServiceConnectionClass,
    CorequeryGenericServiceConnectionClass
  >[];

  readonly debugPageSystemPath: string | null;
};

// This is probably the dumbest code you've ever seen, but you've gotta admire
// my commitment to the bit, surely.
type CorequeryServiceMovementClasses<
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
  CorequeryServicePassingMovementClass,
> =
  | CorequeryServiceOriginatingMovementClass
  | CorequeryServiceRegularMovementClass
  | CorequeryServiceTerminatingMovementClass
  | CorequeryServicePassingMovementClass;

type CorequeryServiceServicingMovementClasses<
  CorequeryServiceOriginatingMovementClass,
  CorequeryServiceRegularMovementClass,
  CorequeryServiceTerminatingMovementClass,
> =
  | CorequeryServiceOriginatingMovementClass
  | CorequeryServiceRegularMovementClass
  | CorequeryServiceTerminatingMovementClass;

export type ServiceOriginatingMovementFields = {
  readonly stopId: number;
  readonly originalPosition: ServicePosition | null;
  readonly currentPosition: ServicePosition | null;

  readonly departureTimeType: ServiceTimeType;
  readonly departureTime: Temporal.Instant;
  readonly formerDepartureTime: Temporal.Instant | null;
};

export type ServiceRegularMovementFields = {
  readonly stopId: number;
  readonly originalPosition: ServicePosition | null;
  readonly currentPosition: ServicePosition | null;

  readonly arrivalTimeType: ServiceTimeType;
  readonly arrivalTime: Temporal.Instant;
  readonly formerArrivalTime: Temporal.Instant | null;

  readonly departureTimeType: ServiceTimeType;
  readonly departureTime: Temporal.Instant;
  readonly formerDepartureTime: Temporal.Instant | null;

  readonly picksUp: boolean;
  readonly dropsOff: boolean;
};

export type ServiceTerminatingMovementFields = {
  readonly stopId: number;
  readonly originalPosition: ServicePosition | null;
  readonly currentPosition: ServicePosition | null;

  readonly arrivalTimeType: ServiceTimeType;
  readonly arrivalTime: Temporal.Instant;
  readonly formerArrivalTime: Temporal.Instant | null;
};

export type ServicePassingMovementFields = {
  readonly stopId: number;
};

type CorequeryServiceConnectionClasses<
  CorequeryEntireVehicleFormsServiceConnectionClass,
  CorequeryGenericServiceConnectionClass,
> =
  | CorequeryEntireVehicleFormsServiceConnectionClass
  | CorequeryGenericServiceConnectionClass;

export type EntireVehicleFormsServiceConnectionFields = {
  readonly type: "entire-vehicle-forms-service";
  readonly direction: "from-other" | "to-other";
  readonly otherServiceSourceId: string;
  readonly otherServiceIntrasourceId: string;
};

export type GenericServiceConnectionFields = {
  readonly type: "other";
  readonly direction: "from-other" | "to-other" | "bidirectional";
  readonly otherServiceSourceId: string;
  readonly otherServiceIntrasourceId: string;
  readonly movementIndex: number;
  readonly otherServiceMovementIndex: number;
};

export type DeparturesIterationDirection = "forwards" | "backwards";

export type Color =
  "red" | "yellow" | "green" | "cyan" | "blue" | "pink" | "purple" | "gray";

type ServiceLiveDataType = "scheduled" | "updated" | "added";

type ServiceTimeType =
  "scheduled-time" | "provided-live-time" | "interpolated-live-time";

export type ServicePosition = {
  readonly id: number;
  readonly confidence: "high" | "low";
};

export function toCorequeryServicePosition(
  id: number | null,
): ServicePosition | null {
  return id === null ? null : { id, confidence: "high" };
}

export type DynamicPageSystem = {
  getPage: (systemPath: string) => Promise<DynamicPage | null>;
};

export type DynamicPage = {
  readonly title: string;
  readonly content: readonly DynamicPageElement[];
};

export type DynamicPageElement =
  | DynamicPageAccordion
  | DynamicPageButton
  | DynamicPageCodeBlock
  | DynamicPageFieldTable
  | DynamicPageParagraph
  | DynamicPageSection;

type DynamicPageAccordion = {
  readonly type: "accordion";
  readonly sections: readonly {
    readonly title: string;
    readonly content: DynamicPageElement[];

    readonly value?: string | null;
    readonly valueStyle?: DynamicPageValueStyle;
  }[];
};

type DynamicPageButton = {
  readonly type: "button";
  readonly text: string;
  readonly link: DynamicPageLink;
};

type DynamicPageCodeBlock = {
  readonly type: "code-block";
  readonly text: string;
};

export type DynamicPageFieldTable = {
  readonly type: "field-table";
  readonly fields: readonly {
    readonly key: string;
    readonly value: string;
    readonly valueStyle?: DynamicPageValueStyle;
    readonly link?: DynamicPageLink | null;
  }[];
};

type DynamicPageParagraph = {
  readonly type: "paragraph";
  readonly text: string;
  readonly isMarkdown?: boolean;
};

export type DynamicPageSection = {
  readonly type: "section";
  readonly title: string;
  readonly content: DynamicPageElement[];
};

type DynamicPageLink =
  | { readonly type: "system-path"; readonly systemPath: string }
  | {
      readonly type: "service";
      readonly sourceId: string;
      readonly intrasourceId: string;
    };

type DynamicPageValueStyle =
  | "text"
  | "code"
  | "info-pill"
  | "error-pill"
  | "warning-pill"
  | "success-pill";
