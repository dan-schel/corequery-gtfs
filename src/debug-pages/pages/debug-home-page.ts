import type { DynamicPage } from "../../corequery-types.js";

export class DebugHomePage {
  constructor(private readonly _sourceName: string) {}

  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: this._sourceName,
      content: [
        {
          type: "section",
          title: "Schedule data",
          content: [
            {
              type: "field-table",
              fields: [
                {
                  key: "Updated",
                  value: "TODO",
                },
                {
                  key: "Parsing errors",
                  value: "TODO",
                },
              ],
            },
            {
              type: "button",
              text: "Parsing errors",
              link: {
                type: "system-path",
                systemPath: "schedule-parsing-errors",
              },
            },
          ],
        },
        {
          type: "section",
          title: "Realtime data",
          content: [
            {
              type: "field-table",
              fields: [
                {
                  key: "Updated",
                  value: "TODO",
                },
                {
                  key: "Parsing errors",
                  value: "TODO",
                },
              ],
            },
            {
              type: "button",
              text: "Parsing errors",
              link: {
                type: "system-path",
                systemPath: "realtime-parsing-errors",
              },
            },
            {
              type: "button",
              text: "Trip coverage",
              link: {
                type: "system-path",
                systemPath: "realtime-trip-coverage",
              },
            },
            {
              type: "button",
              text: "Broken transfers",
              link: {
                type: "system-path",
                systemPath: "broken-transfers",
              },
            },
          ],
        },
      ],
    });
  }
}
