import { CorequeryIntrasourceId } from "../conversion/corequery-intrasource-id.js";
import type { DynamicPage, DynamicPageSystem } from "../corequery-types.js";
import type { GtfsSystem } from "../gtfs-system.js";
import { DebugHomePage } from "./pages/debug-home-page.js";
import { DebugServicePage } from "./pages/debug-service-page.js";

export class DebugPageSystem implements DynamicPageSystem {
  static readonly HOME = "home";
  static readonly SERVICE_PREFIX = "service-";

  constructor(
    private readonly _sourceId: string,
    private readonly _sourceName: string,
    private readonly _gtfsSystem: GtfsSystem,
  ) {}

  async getPage(systemPath: string) {
    if (systemPath === DebugPageSystem.HOME) {
      return await this._getHomePage();
    } else if (systemPath.startsWith(DebugPageSystem.SERVICE_PREFIX)) {
      const intrasourceId = systemPath.slice(
        DebugPageSystem.SERVICE_PREFIX.length,
      );
      return await this._getServiceDebugPage(intrasourceId);
    } else {
      return null;
    }
  }

  static getSystemPathForServiceDebugPage(intrasourceId: string) {
    return `${DebugPageSystem.SERVICE_PREFIX}${intrasourceId}`;
  }

  private async _getHomePage(): Promise<DynamicPage> {
    const homePage = new DebugHomePage(this._sourceName, this._gtfsSystem);
    return await homePage.render();
  }

  private async _getServiceDebugPage(
    intrasourceId: string,
  ): Promise<DynamicPage | null> {
    const id = CorequeryIntrasourceId.parse(intrasourceId);
    if (id == null) return null;

    const feed = this._gtfsSystem.getFeed();
    if (feed == null) return null;

    const trip = feed.getTrip(id.gtfsTripId, id.serviceDay);
    if (trip == null) return null;

    const servicePage = new DebugServicePage(
      trip,
      id.serviceDay,
      this._sourceId,
      this._gtfsSystem,
    );
    return await servicePage.render();
  }
}
