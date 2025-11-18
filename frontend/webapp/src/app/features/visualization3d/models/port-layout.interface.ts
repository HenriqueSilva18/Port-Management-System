/**
 * Interface for dock layout data used in 3D visualization
 */
export interface DockLayoutDto {
  id: string;
  length?: number;
  scale: {
    x: number;
    y: number;
    z: number;
  };
  rotation: {
    x: number;
    y: number;
    z: number;
  };
  berthPosition: {
    x: number;
    y: number;
    z: number;
  };
}
