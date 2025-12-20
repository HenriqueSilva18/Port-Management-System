/**
 * UI Controls for 3D Visualization
 * Square panel in bottom-left corner (Basic_Thumb_Raiser style)
 */

import * as THREE from 'three';
import Stats from 'three/examples/jsm/libs/stats.module.js';

export interface UIControlsConfig {
  showStats?: boolean;
  showControls?: boolean;
  showInfo?: boolean;
}

export class UIControls {
  private container: HTMLElement;
  private stats: Stats | null = null;
  private controlPanel: HTMLElement | null = null;
  private config: UIControlsConfig;

  // Callbacks for control actions
  public onResetCamera?: () => void;
  public onToggleShadows?: (enabled: boolean) => void;
  public onToggleWireframe?: (enabled: boolean) => void;

  constructor(container: HTMLElement, config: UIControlsConfig = {}) {
    this.container = container;
    this.config = {
      showStats: config.showStats ?? true,
      showControls: config.showControls ?? true,
      showInfo: config.showInfo ?? true
    };

    this.initialize();
  }

  private initialize(): void {
    // Initialize Stats (FPS counter) only
    if (this.config.showStats) {
      this.initializeStats();
    }
    // No control panel
  }

  private initializeStats(): void {
    this.stats = new (Stats as any)();
    if (this.stats) {
      this.stats.dom.style.position = 'absolute';
      this.stats.dom.style.bottom = '10px';
      this.stats.dom.style.left = '10px';
      this.stats.dom.style.top = 'auto';
      this.stats.dom.style.zIndex = '1000';
      this.container.appendChild(this.stats.dom);
    }
  }

  private initializeControlPanel(): void {
    // No control panel - removed completely
  }

  private attachPanelListeners(): void {
    // No control panel - removed completely
  }

  /**
   * Update FPS counter
   */
  public update(): void {
    if (this.stats) {
      this.stats.update();
    }
  }

  /**
   * Update scene statistics (no-op - no info panel)
   */
  public updateSceneInfo(_scene: THREE.Scene, _renderer: THREE.WebGLRenderer): void {
    // No info panel in simple control style
  }

  /**
   * Update specific counts (no-op - no info panel)
   */
  public updateCounts(_docks: number, _yards: number, _warehouses: number): void {
    // No info panel in simple control style
  }

  /**
   * Show/hide stats
   */
  public setStatsVisibility(visible: boolean): void {
    if (this.stats) {
      this.stats.dom.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Show/hide control panel
   */
  public setControlsVisibility(visible: boolean): void {
    if (this.controlPanel) {
      this.controlPanel.style.display = visible ? 'block' : 'none';
    }
  }

  /**
   * Show/hide info panel (no-op - no info panel)
   */
  public setInfoVisibility(_visible: boolean): void {
    // No info panel in simple control style
  }

  /**
   * Cleanup
   */
  public dispose(): void {
    if (this.stats) {
      this.container.removeChild(this.stats.dom);
      this.stats = null;
    }

    if (this.controlPanel) {
      this.container.removeChild(this.controlPanel);
      this.controlPanel = null;
    }
  }
}
