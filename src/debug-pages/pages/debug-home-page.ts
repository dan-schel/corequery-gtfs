import type { DynamicPage } from "../../corequery-types.js";

export class DebugHomePage {
  async render(): Promise<DynamicPage> {
    return Promise.resolve({
      title: "Debug Home Page",
      content: [
        {
          type: "paragraph",
          text: "Welcome to the debug home page.",
        },
      ],
    });
  }
}
