import type { ApplyServiceTagSuccession } from "../../../../src/index.js";

export function generateServiceTagSuccessionFunction(
  tagSuccessionConfig: Record<number, number[]>,
): ApplyServiceTagSuccession {
  // Algorithm copied directly from `Tags#build` in CoreQuery:
  return (explicitTags) => {
    const tags = new Set<number>(explicitTags);

    let runAgain = true;
    while (runAgain) {
      runAgain = false;
      for (const tag of tags) {
        const successorTags = tagSuccessionConfig[tag] ?? [];
        for (const succTag of successorTags) {
          if (!tags.has(succTag)) {
            tags.add(succTag);
            runAgain = true;
          }
        }
      }
    }

    return Array.from(tags);
  };
}
