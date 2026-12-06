export const SOURCE_FRAME_WIDTH = 1280;
export const SOURCE_FRAME_HEIGHT = 720;
export const SOURCE_ASPECT_RATIO = SOURCE_FRAME_WIDTH / SOURCE_FRAME_HEIGHT;

export interface CanvasDrawBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class CanvasFrameRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private cssWidth = 0;
  private cssHeight = 0;
  private dpr = 1;
  private lastRenderedImage: HTMLImageElement | null = null;
  private lastDrawBounds: CanvasDrawBounds = { x: 0, y: 0, width: 0, height: 0 };

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Unable to acquire 2D canvas rendering context.');
    }
    this.canvas = canvas;
    this.ctx = context;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.resize();
  }

  public resize(): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(rect.width));
    const nextHeight = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (
      nextWidth === this.cssWidth &&
      nextHeight === this.cssHeight &&
      nextDpr === this.dpr
    ) {
      return false;
    }

    this.cssWidth = nextWidth;
    this.cssHeight = nextHeight;
    this.dpr = nextDpr;

    this.canvas.width = Math.round(nextWidth * nextDpr);
    this.canvas.height = Math.round(nextHeight * nextDpr);
    this.ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';

    if (this.lastRenderedImage) {
      this.drawFrame(this.lastRenderedImage, true);
    } else {
      this.clearWhite();
    }

    return true;
  }

  public clearWhite(): void {
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
  }

  /**
   * Draws the image centered using strict 16:9 contain fitting with pure #FFFFFF backdrop.
   */
  public drawFrame(image: HTMLImageElement, force = false): boolean {
    if (!image.complete || image.naturalWidth === 0) {
      return false;
    }
    if (!force && this.lastRenderedImage === image) {
      return false;
    }

    const scale = Math.min(
      this.cssWidth / SOURCE_FRAME_WIDTH,
      this.cssHeight / SOURCE_FRAME_HEIGHT,
    );
    const drawWidth = SOURCE_FRAME_WIDTH * scale;
    const drawHeight = SOURCE_FRAME_HEIGHT * scale;
    const offsetX = (this.cssWidth - drawWidth) * 0.5;
    const offsetY = (this.cssHeight - drawHeight) * 0.5;

    this.lastDrawBounds = {
      x: offsetX,
      y: offsetY,
      width: drawWidth,
      height: drawHeight,
    };

    this.clearWhite();
    this.ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);

    // Mask the 1-2px render-edge compression artifact around the outer frame perimeter
    // without altering source files or 16:9 geometry.
    const edgeMask = Math.max(4, Math.ceil(6 * scale));
    this.ctx.fillStyle = '#FFFFFF';
    this.ctx.fillRect(offsetX + drawWidth - edgeMask, offsetY, edgeMask + 2, drawHeight);
    this.ctx.fillRect(offsetX - 1, offsetY, edgeMask + 1, drawHeight);
    this.ctx.fillRect(offsetX - 1, offsetY - 1, drawWidth + 2, edgeMask + 1);
    this.ctx.fillRect(offsetX - 1, offsetY + drawHeight - edgeMask, drawWidth + 2, edgeMask + 2);

    this.lastRenderedImage = image;
    return true;
  }

  public getDrawBounds(): CanvasDrawBounds {
    return this.lastDrawBounds;
  }
}
