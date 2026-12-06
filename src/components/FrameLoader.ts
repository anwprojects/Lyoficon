import { TOTAL_FRAMES } from '../utils/scrollProgress';

export interface FrameLoadProgress {
  loaded: number;
  failed: number;
  total: number;
  ratio: number;
}

export class FrameLoader {
  private readonly totalFrames: number;
  private readonly basePath: string;
  private readonly frames: Array<HTMLImageElement | null>;
  private readonly failedIndices = new Set<number>();
  private loadedCount = 0;

  constructor(totalFrames = TOTAL_FRAMES, basePath = './frames') {
    this.totalFrames = totalFrames;
    this.basePath = basePath.replace(/\/+$/, '');
    this.frames = new Array<HTMLImageElement | null>(totalFrames + 1).fill(null);
  }

  public static formatFrameFilename(frameNumber: number): string {
    return `${String(frameNumber).padStart(4, '0')}.jpg`;
  }

  public getFrameUrl(frameNumber: number): string {
    return `${this.basePath}/${FrameLoader.formatFrameFilename(frameNumber)}`;
  }

  public getFrame(frameNumber: number): HTMLImageElement | null {
    const clamped = Math.min(this.totalFrames, Math.max(1, Math.round(frameNumber)));
    const exact = this.frames[clamped];
    if (exact && exact.complete && exact.naturalWidth > 0) {
      return exact;
    }

    // Fallback to nearest decoded frame if still streaming in
    for (let offset = 1; offset < this.totalFrames; offset += 1) {
      const upper = clamped + offset;
      if (upper <= this.totalFrames) {
        const candidate = this.frames[upper];
        if (candidate && candidate.complete && candidate.naturalWidth > 0) {
          return candidate;
        }
      }
      const lower = clamped - offset;
      if (lower >= 1) {
        const candidate = this.frames[lower];
        if (candidate && candidate.complete && candidate.naturalWidth > 0) {
          return candidate;
        }
      }
    }

    return null;
  }

  public getStatus(): FrameLoadProgress {
    const done = this.loadedCount + this.failedIndices.size;
    return {
      loaded: this.loadedCount,
      failed: this.failedIndices.size,
      total: this.totalFrames,
      ratio: this.totalFrames > 0 ? done / this.totalFrames : 1,
    };
  }

  public getFailedFrames(): number[] {
    return Array.from(this.failedIndices).sort((a, b) => a - b);
  }

  private buildPriorityQueue(): number[] {
    const seen = new Set<number>();
    const queue: number[] = [];
    const push = (n: number): void => {
      if (n >= 1 && n <= this.totalFrames && !seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    };

    // Anchor frames first: initial hero (190), exploded core (1), then coarse keyframes
    push(190);
    push(1);
    for (let i = 180; i >= 10; i -= 10) {
      push(i);
    }
    // Even frames then odd frames for balanced progressive fill
    for (let i = this.totalFrames; i >= 1; i -= 2) {
      push(i);
    }
    for (let i = this.totalFrames - 1; i >= 1; i -= 2) {
      push(i);
    }
    return queue;
  }

  private loadSingleFrame(frameNumber: number): Promise<void> {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';

      const finishSuccess = (): void => {
        this.frames[frameNumber] = img;
        this.loadedCount += 1;
        resolve();
      };

      const finishError = (): void => {
        this.failedIndices.add(frameNumber);
        resolve();
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(finishSuccess).catch(finishSuccess);
        } else {
          finishSuccess();
        }
      };

      img.onerror = finishError;
      img.src = this.getFrameUrl(frameNumber);
    });
  }

  public async preloadAll(
    onProgress?: (progress: FrameLoadProgress) => void,
    concurrency = 10,
  ): Promise<FrameLoadProgress> {
    const queue = this.buildPriorityQueue();
    let cursor = 0;

    const worker = async (): Promise<void> => {
      while (cursor < queue.length) {
        const currentIndex = cursor;
        cursor += 1;
        const frameNumber = queue[currentIndex];
        await this.loadSingleFrame(frameNumber);
        onProgress?.(this.getStatus());
      }
    };

    const workers: Array<Promise<void>> = [];
    const workerCount = Math.min(concurrency, queue.length);
    for (let i = 0; i < workerCount; i += 1) {
      workers.push(worker());
    }

    await Promise.all(workers);
    return this.getStatus();
  }
}
