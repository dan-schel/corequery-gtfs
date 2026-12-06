import type { DynamicPage, DynamicPageSection } from "../../corequery-types.js";
import type { GtfsSystem } from "../../gtfs-system.js";
import type { GtfsParsingError } from "../../parser/error-types.js";

export class DebugHomePage {
  constructor(
    private readonly _sourceName: string,
    private readonly _system: GtfsSystem,
  ) {}

  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: this._sourceName,
      content: [this._getScheduledSection(), this._getRealtimeSection()],
    });
  }

  private _getScheduledSection(): DynamicPageSection {
    const scheduledParsingErrors = this._formatErrorCount(
      this._system.scheduleParsingErrors,
    );

    const parsedAtInstant = this._system.scheduledDataParsedAt;
    const parsedAtStr =
      parsedAtInstant == null
        ? "Never"
        : this._system.debugContextualizationHelpers.formatInstant(
            parsedAtInstant,
          );

    return {
      type: "section",
      title: "Schedule data",
      content: [
        {
          type: "field-table",
          fields: [
            {
              key: "Parsed at",
              value: parsedAtStr,
            },
            {
              key: "Parsing errors",
              value: scheduledParsingErrors,
            },
          ],
        },
        // TODO: Implement these pages.
        // {
        //   type: "button",
        //   text: "Parsing errors",
        //   link: {
        //     type: "system-path",
        //     systemPath: "schedule-parsing-errors",
        //   },
        // },
      ],
    };
  }

  private _getRealtimeSection(): DynamicPageSection {
    const realtimeParsingErrors = this._formatErrorCount(
      this._system.realtimeParsingErrors,
    );

    const parsedAtInstant = this._system.realtimeDataParsedAt;
    const parsedAtStr =
      parsedAtInstant == null
        ? "Never"
        : this._system.debugContextualizationHelpers.formatInstant(
            parsedAtInstant,
          );

    return {
      type: "section",
      title: "Realtime data",
      content: [
        {
          type: "field-table",
          fields: [
            {
              key: "Parsed at",
              value: parsedAtStr,
            },
            {
              key: "Parsing errors",
              value: realtimeParsingErrors,
            },
          ],
        },
        // TODO: Implement these pages.
        // {
        //   type: "button",
        //   text: "Parsing errors",
        //   link: {
        //     type: "system-path",
        //     systemPath: "realtime-parsing-errors",
        //   },
        // },
        // {
        //   type: "button",
        //   text: "Trip coverage",
        //   link: {
        //     type: "system-path",
        //     systemPath: "realtime-trip-coverage",
        //   },
        // },
        // {
        //   type: "button",
        //   text: "Broken transfers",
        //   link: {
        //     type: "system-path",
        //     systemPath: "broken-transfers",
        //   },
        // },
      ],
    };
  }

  private _formatErrorCount(errors: readonly GtfsParsingError[]) {
    const errorCount = errors.filter((e) => e.severity === "error").length;
    const infoCount = errors.filter((e) => e.severity === "info").length;

    const errorCountStr = errorCount === 0 ? "No" : errorCount.toString();
    const infoCountStr = infoCount === 0 ? "no" : infoCount.toString();

    const errorNoun = errorCount === 1 ? "error" : "errors";
    const infoNoun = infoCount === 1 ? "message" : "messages";

    return `${errorCountStr} ${errorNoun}, ${infoCountStr} ${infoNoun}`;
  }
}
