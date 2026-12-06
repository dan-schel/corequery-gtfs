export type DebugContextualizationHelpersConfig = {
  getStopName?: (stopId: number) => string | null;
  getPositionName?: (stopId: number, positionId: number) => string | null;
};
