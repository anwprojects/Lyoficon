import { FrameLoader, type FrameLoadProgress } from './FrameLoader';
import { CanvasFrameRenderer, type CanvasDrawBounds } from '../utils/canvasRenderer';
import {
  NARRATIVE_SECTIONS,
  START_FRAME,
  TOTAL_FRAMES,
  getElementScrollProgress,
  mapScrollProgressToSequence,
  type ScrollMappingResult,
} from '../utils/scrollProgress';

export interface ScrollExperienceState extends ScrollMappingResult {
  smoothedFrame: number;
  drawBounds: CanvasDrawBounds;
}

export interface ScrollExperienceOptions {
  trackElement: HTMLElement;
  canvasElement: HTMLCanvasElement;
  onLoadProgress?: (progress: FrameLoadProgress) => void;
  onLoadComplete?: (summary: FrameLoadProgress) => void;
  onStateChange?: (state: ScrollExperienceState) => void;
}

export class ScrollExperience {
  private readonly trackElement: HTMLElement;
  private readonly loader: FrameLoader;
  private readonly renderer: CanvasFrameRenderer;
  private readonly onLoadProgress?: (progress: FrameLoadProgress) => void;
  private readonly onLoadComplete?: (summary: FrameLoadProgress) => void;
  private readonly onStateChange?: (state: ScrollExperienceState) => void;

  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotionQuery: MediaQueryList;

  private rafId: number | null = null;
  private targetState: ScrollMappingResult;
  private smoothedFrameFloat = START_FRAME;
  private lastReportedFrame = -1;
  private lastReportedProgress = -1;
  private isLoaded = false;

  constructor(options: ScrollExperienceOptions) {
    this.trackElement = options.trackElement;
    this.loader = new FrameLoader(TOTAL_FRAMES, './frames');
    this.renderer = new CanvasFrameRenderer(options.canvasElement);
    this.onLoadProgress = options.onLoadProgress;
    this.onLoadComplete = options.onLoadComplete;
    this.onStateChange = options.onStateChange;

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.targetState = mapScrollProgressToSequence(getElementScrollProgress(this.trackElement));
    this.smoothedFrameFloat = this.targetState.frameFloat;

    this.resizeObserver = new ResizeObserver(() => {
      this.renderer.resize();
      this.renderCurrentFrame(true);
    });
    this.resizeObserver.observe(options.canvasElement);

    window.addEventListener('scroll', this.handleScroll, { passive: true });
    window.addEventListener('resize', this.handleResize, { passive: true });
  }

  public async init(): Promise<FrameLoadProgress> {
    const summary = await this.loader.preloadAll((progress) => {
      this.onLoadProgress?.(progress);
      // Draw initial hero frame immediately once available
      if (progress.loaded === 1) {
        this.renderCurrentFrame(true);
      }
    });

    this.isLoaded = true;
    this.handleScroll();
    this.renderCurrentFrame(true);
    this.onLoadComplete?.(summary);
    return summary;
  }

  public getDiagnostics() {
    return {
      isLoaded: this.isLoaded,
      loadStatus: this.loader.getStatus(),
      failedFrames: this.loader.getFailedFrames(),
      targetState: this.targetState,
      smoothedFrame: Math.round(this.smoothedFrameFloat),
    };
  }

  private handleResize = (): void => {
    this.renderer.resize();
    this.handleScroll();
    this.renderCurrentFrame(true);
  };

  private handleScroll = (): void => {
    const progress = getElementScrollProgress(this.trackElement);
    this.targetState = mapScrollProgressToSequence(progress);
    this.ensureTicking();
  };

  private ensureTicking(): void {
    if (this.rafId !== null) {
      return;
    }
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    this.rafId = null;

    const target = this.targetState.frameFloat;
    const diff = target - this.smoothedFrameFloat;

    if (this.reducedMotionQuery.matches || Math.abs(diff) < 0.04) {
      this.smoothedFrameFloat = target;
    } else {
      // Smooth mechanical damping factor for fluid forward and reverse scrubbing
      this.smoothedFrameFloat += diff * 0.24;
      this.ensureTicking();
    }

    this.renderCurrentFrame(false);
  };

  private renderCurrentFrame(force: boolean): void {
    const frameNumber = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(this.smoothedFrameFloat)));
    const image = this.loader.getFrame(frameNumber);

    if (image) {
      this.renderer.drawFrame(image, force);
    }

    if (
      force ||
      frameNumber !== this.lastReportedFrame ||
      Math.abs(this.targetState.progress - this.lastReportedProgress) > 0.0005
    ) {
      this.lastReportedFrame = frameNumber;
      this.lastReportedProgress = this.targetState.progress;
      this.onStateChange?.({
        ...this.targetState,
        smoothedFrame: frameNumber,
        drawBounds: this.renderer.getDrawBounds(),
      });
    }
  }

  public scrollToSection(sectionIndex: number): void {
    const targetSection = NARRATIVE_SECTIONS.find((s) => s.index === sectionIndex);
    if (!targetSection) {
      return;
    }
    const scrollableDistance = Math.max(0, this.trackElement.offsetHeight - window.innerHeight);
    // Anchor inside the section (start + 35% of section span; 0 for section 1, 0.94 for section 5)
    const targetProgress =
      sectionIndex === 1
        ? 0
        : sectionIndex === 5
          ? 0.94
          : targetSection.start + (targetSection.end - targetSection.start) * 0.45;
    const trackTop = this.trackElement.getBoundingClientRect().top + window.scrollY;
    const targetY = trackTop + scrollableDistance * targetProgress;

    window.scrollTo({
      top: targetY,
      behavior: this.reducedMotionQuery.matches ? 'auto' : 'smooth',
    });
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver.disconnect();
    window.removeEventListener('scroll', this.handleScroll);
    window.removeEventListener('resize', this.handleResize);
  }
}
