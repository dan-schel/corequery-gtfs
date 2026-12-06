import type {
  DebugContextualizationHelpersConfig,
  GtfsConfig,
  GtfsInterpolationMode,
  TimezoneConfig,
} from "./config/index.js";
import type { GtfsFeed } from "./data/gtfs-feed.js";
import { LineGtfsIdMapping } from "./data/ids/line-gtfs-id-mapping.js";
import { StopGtfsIdMapping } from "./data/ids/stop-gtfs-id-mapping.js";
import { BonusLinesMapping } from "./data/route/bonus-lines-mapping.js";
import { LineRoutesMapping } from "./data/route/line-routes-mapping.js";
import { GtfsFeedParser } from "./parser/gtfs-feed-parser.js";
import type {
  GtfsRealtimeDataParsingError,
  GtfsScheduleParsingError,
} from "./parser/error-types.js";
import type { RealtimeDataJson } from "./data/raw/realtime-data-json.js";
import type { GtfsFeedCsv } from "./data/raw/schedule-csvs.js";
import { DebugContextualizationHelpers } from "./debug-pages/debug-contextualization-helpers.js";

export class GtfsSystem {
  private readonly _parser: GtfsFeedParser;

  private _feed: GtfsFeed | null;
  private _scheduleParsingErrors: GtfsScheduleParsingError[];
  private _realtimeParsingErrors: GtfsRealtimeDataParsingError[];

  // TODO: These are useful, but could be _more_ useful if combined with the age
  // of the actual data itself, i.e. what VTAR reports. Maybe this isn't on
  // `corequery-gtfs` to handle though. I think we'll want a debug page that
  // `trainquery-melbourne` generates for the status of its integrations, e.g.
  // the last time it failed to poll data from VTAR, etc.
  private _scheduledDataLastUpdated: Temporal.Instant | null;
  private _realtimeDataLastUpdated: Temporal.Instant | null;

  readonly debugContextualizationHelpers: DebugContextualizationHelpers;

  constructor(
    lineGtfsIdMapping: LineGtfsIdMapping,
    stopGtfsIdMapping: StopGtfsIdMapping,
    lineRoutesMapping: LineRoutesMapping,
    bonusLinesMapping: BonusLinesMapping,
    timezoneConfig: TimezoneConfig,
    interpolationMode: GtfsInterpolationMode,
    debugContextualizationHelpers: DebugContextualizationHelpersConfig | null,
  ) {
    this._parser = new GtfsFeedParser({
      lineRoutesMapping,
      bonusLinesMapping,
      lineGtfsIdMapping,
      stopGtfsIdMapping,
      timezoneConfig,
      onScheduleParsingError: (error) => this._onScheduledParsingError(error),
      onRealtimeParsingError: (error) => this._onRealtimeParsingError(error),
      interpolationMode,
    });

    this._feed = null;
    this._scheduleParsingErrors = [];
    this._realtimeParsingErrors = [];
    this._scheduledDataLastUpdated = null;
    this._realtimeDataLastUpdated = null;

    this.debugContextualizationHelpers = new DebugContextualizationHelpers({
      config: debugContextualizationHelpers,
      timezoneConfig,
      stopGtfsIdMapping,
    });
  }

  static build(config: GtfsConfig) {
    return new GtfsSystem(
      LineGtfsIdMapping.build(config.lineGtfsIds),
      StopGtfsIdMapping.build(config.stopGtfsIds),
      LineRoutesMapping.build(
        config.lineRoutesMapping,
        config.applyServiceTagSuccession,
      ),
      BonusLinesMapping.build(config.bonusLinesMapping ?? {}),
      config.timezoneConfig,
      config.interpolationMode ?? "follow-spec",
      config.debugContextualizationHelpers ?? null,
    );
  }

  getFeed(): GtfsFeed | null {
    return this._feed;
  }

  requireFeed(): GtfsFeed {
    if (this._feed == null) throw new Error("No feed parsed yet.");
    return this._feed;
  }

  get realtimeParsingErrors() {
    return this._realtimeParsingErrors;
  }

  get scheduleParsingErrors() {
    return this._scheduleParsingErrors;
  }

  get scheduledDataLastUpdated() {
    if (this._scheduledDataLastUpdated == null) throw new Error("Not set yet.");
    return this._scheduledDataLastUpdated;
  }

  get realtimeDataLastUpdated() {
    if (this._realtimeDataLastUpdated == null) throw new Error("Not set yet.");
    return this._realtimeDataLastUpdated;
  }

  onNewScheduleData(scheduleCsvs: GtfsFeedCsv, realtimeJson: RealtimeDataJson) {
    this._scheduleParsingErrors = [];
    this._realtimeParsingErrors = [];

    const result = this._parser.parse(scheduleCsvs, realtimeJson);

    this._feed = result;
    this._scheduledDataLastUpdated = Temporal.Now.instant();
    this._realtimeDataLastUpdated = Temporal.Now.instant();
  }

  onNewRealtimeData(realtimeJson: RealtimeDataJson) {
    if (this._feed == null) throw new Error("No schedule data parsed yet.");

    this._realtimeParsingErrors = [];

    const result = this._parser.updateWithNewRealtimeData(
      this._feed,
      realtimeJson,
    );

    this._feed = result;
    this._realtimeDataLastUpdated = Temporal.Now.instant();
  }

  setFeed(feed: GtfsFeed) {
    this._feed = feed;
  }

  private _onScheduledParsingError(error: GtfsScheduleParsingError) {
    this._scheduleParsingErrors.push(error);
  }

  private _onRealtimeParsingError(error: GtfsRealtimeDataParsingError) {
    this._realtimeParsingErrors.push(error);
  }
}
