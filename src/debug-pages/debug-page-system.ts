import type { DynamicPage, DynamicPageSystem } from "../corequery-types.js";
import { DebugHomePage } from "./pages/debug-home-page.js";

export class DebugPageSystem implements DynamicPageSystem {
  static readonly HOME = "home";

  async getPage(systemPath: string) {
    if (systemPath === DebugPageSystem.HOME) {
      return await this._getHomePage();
    } else {
      return null;
    }
  }

  private async _getHomePage(): Promise<DynamicPage> {
    const homePage = new DebugHomePage();
    return await homePage.render();
  }

  static getSystemPathForServiceDebugPage(intrasourceId: string) {
    return null;
  }
}
