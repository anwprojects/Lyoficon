import './styles/globals.css';
import './styles/layout.css';
import './styles/animations.css';
import './styles/responsive.css';

import { PowderParticles } from './components/PowderParticles';
import { ScrollExperience, type ScrollExperienceState } from './components/ScrollExperience';
import {
  EXPLODED_CALLOUTS,
  SECTION_CONTENT,
  type NarrativeSectionData,
} from './components/SectionContent';
import type { CanvasDrawBounds } from './utils/canvasRenderer';

declare global {
  interface Window {
    __LYOFICON_ENGINE__?: ScrollExperience;
  }
}

function renderCallouts(svg: SVGSVGElement, labelsHost: HTMLElement): void {
  const svgNs = 'http://www.w3.org/2000/svg';
  svg.replaceChildren();
  labelsHost.replaceChildren();

  for (const item of EXPLODED_CALLOUTS) {
    const tx = item.targetX * 1280;
    const ty = item.targetY * 720;
    const lx = item.labelX * 1280;
    const ly = item.labelY * 720;
    const elbowX = item.align === 'left' ? lx + 120 : lx - 40;

    const polyline = document.createElementNS(svgNs, 'polyline');
    polyline.setAttribute('points', `${tx},${ty} ${elbowX},${ly + 16} ${lx},${ly + 16}`);
    polyline.setAttribute('fill', 'none');
    polyline.setAttribute('stroke', '#168CCB');
    polyline.setAttribute('stroke-width', '1.2');
    polyline.setAttribute('stroke-opacity', '0.75');

    const dot = document.createElementNS(svgNs, 'circle');
    dot.setAttribute('cx', String(tx));
    dot.setAttribute('cy', String(ty));
    dot.setAttribute('r', '3.5');
    dot.setAttribute('fill', '#168CCB');

    const ring = document.createElementNS(svgNs, 'circle');
    ring.setAttribute('cx', String(tx));
    ring.setAttribute('cy', String(ty));
    ring.setAttribute('r', '7');
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', '#168CCB');
    ring.setAttribute('stroke-width', '1');
    ring.setAttribute('stroke-opacity', '0.45');

    svg.append(polyline, ring, dot);

    const tag = document.createElement('div');
    tag.className = 'callout-tag';
    tag.style.left = `${(item.labelX * 100).toFixed(2)}%`;
    tag.style.top = `${(item.labelY * 100).toFixed(2)}%`;
    if (item.align === 'right') {
      tag.style.transform = 'translateX(-10%)';
    }

    const title = document.createElement('span');
    title.className = 'callout-tag-title';
    title.textContent = item.label;

    const sub = document.createElement('span');
    sub.className = 'callout-tag-sub';
    sub.textContent = item.sublabel;

    tag.append(title, sub);
    labelsHost.append(tag);
  }
}

function syncCalloutBounds(layer: HTMLElement, bounds: CanvasDrawBounds): void {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return;
  }
  layer.style.left = `${bounds.x}px`;
  layer.style.top = `${bounds.y}px`;
  layer.style.width = `${bounds.width}px`;
  layer.style.height = `${bounds.height}px`;
}

function applySectionContent(
  section: NarrativeSectionData,
  elements: {
    sectionIndex: HTMLElement | null;
    eyebrow: HTMLElement | null;
    headline: HTMLElement | null;
    subtitle: HTMLElement | null;
    body: HTMLElement | null;
    ctas: HTMLElement | null;
    processFocus: HTMLElement | null;
    specList: HTMLElement | null;
    scrollPromptLabel: HTMLElement | null;
  },
): void {
  if (elements.sectionIndex) {
    elements.sectionIndex.textContent = section.code;
  }
  if (elements.eyebrow) {
    elements.eyebrow.textContent = section.eyebrow;
  }
  if (elements.headline) {
    elements.headline.replaceChildren(
      ...section.headlineParts.map((part) => {
        const span = document.createElement('span');
        span.className = part.weight === 'bold' ? 'w-bold' : 'w-thin';
        span.textContent = part.text;
        return span;
      }),
    );
  }
  if (elements.subtitle) {
    elements.subtitle.textContent = section.subtitle;
  }
  if (elements.body) {
    elements.body.textContent = section.body;
  }
  if (elements.ctas) {
    elements.ctas.hidden = !section.showCtas;
  }
  if (elements.processFocus) {
    elements.processFocus.textContent = section.processFocusLabel;
  }
  if (elements.specList) {
    elements.specList.replaceChildren(
      ...section.specs.map((spec) => {
        const row = document.createElement('div');
        row.className = 'spec-row';

        const dt = document.createElement('dt');
        dt.className = 'spec-key';
        dt.textContent = spec.label;

        const dd = document.createElement('dd');
        dd.className = 'spec-val';
        dd.textContent = spec.value;

        row.append(dt, dd);
        return row;
      }),
    );
  }
  if (elements.scrollPromptLabel) {
    elements.scrollPromptLabel.textContent =
      section.index === 5
        ? 'SCROLL TO TECHNICAL ENQUIRY ↓'
        : section.index === 1
          ? 'SCROLL TO EXPLORE ARCHITECTURE ↓'
          : `SECTION ${section.code} · CONTINUOUS SEQUENCE`;
  }
}

function setupEnquiryForm(): void {
  const form = document.getElementById('enquiry-form');
  const feedback = document.getElementById('form-feedback');
  if (!(form instanceof HTMLFormElement) || !feedback) {
    return;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const nameInput = document.getElementById('req-name') as HTMLInputElement | null;
    const companyInput = document.getElementById('req-company') as HTMLInputElement | null;
    const emailInput = document.getElementById('req-email') as HTMLInputElement | null;
    const appSelect = document.getElementById('req-application') as HTMLSelectElement | null;
    const notesInput = document.getElementById('req-notes') as HTMLTextAreaElement | null;

    const name = nameInput?.value.trim() ?? '';
    const company = companyInput?.value.trim() ?? '';
    const email = emailInput?.value.trim() ?? '';
    const application = appSelect?.value ?? 'Thermolabile Biologics';
    const notes = notesInput?.value.trim() ?? '';

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !company || !emailValid) {
      feedback.classList.add('is-error');
      feedback.textContent = 'Please provide your name, organization, and a valid work email.';
      return;
    }

    feedback.classList.remove('is-error');
    const subject = encodeURIComponent(`Lyoficon™ CSFVD Technical Enquiry — ${company}`);
    const bodyText = [
      `Name: ${name}`,
      `Organization: ${company}`,
      `Work Email: ${email}`,
      `Application Focus: ${application}`,
      '',
      `Process Notes:`,
      notes || 'Requesting technical discussion on Lyoficon™ CSFVD.',
    ].join('\n');

    const mailtoUrl = `mailto:sales@pratik-enterprises.co.in?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
    feedback.textContent = 'Opening your email client addressed to sales@pratik-enterprises.co.in…';
    window.location.href = mailtoUrl;
  });
}

function bootstrap(): void {
  const preloader = document.getElementById('preloader');
  const preloaderBarFill = document.getElementById('preloader-bar-fill');
  const preloaderLabel = document.getElementById('preloader-label');
  const preloaderCount = document.getElementById('preloader-count');

  const trackElement = document.getElementById('scroll-stage-track');
  const canvasElement = document.getElementById('machine-canvas');
  const powderCanvas = document.getElementById('powder-canvas');

  if (!(trackElement instanceof HTMLElement) || !(canvasElement instanceof HTMLCanvasElement)) {
    throw new Error('Required scroll stage or machine canvas element is missing from DOM.');
  }

  if (powderCanvas instanceof HTMLCanvasElement) {
    new PowderParticles(powderCanvas);
  }

  const calloutLayer = document.getElementById('callout-layer');
  const calloutSvg = document.getElementById('callout-svg');
  const calloutLabels = document.getElementById('callout-labels');
  if (calloutSvg instanceof SVGSVGElement && calloutLabels) {
    renderCallouts(calloutSvg, calloutLabels);
  }

  const narrativeBlock = document.getElementById('narrative-block');
  const telemetryBody = document.getElementById('telemetry-body');
  const railFrameTag = document.getElementById('rail-frame-tag');
  const assemblyReadout = document.getElementById('assembly-readout');
  const scrollProgressFill = document.getElementById('scroll-progress-fill');

  const stepperButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-goto-section]'));
  const processSteps = Array.from(document.querySelectorAll<HTMLElement>('[data-process-stage]'));

  const contentElements = {
    sectionIndex: document.getElementById('section-index'),
    eyebrow: document.getElementById('section-eyebrow'),
    headline: document.getElementById('section-headline'),
    subtitle: document.getElementById('section-subtitle'),
    body: document.getElementById('section-body'),
    ctas: document.getElementById('section-ctas'),
    processFocus: document.getElementById('process-focus-label'),
    specList: document.getElementById('spec-list'),
    scrollPromptLabel: document.getElementById('scroll-prompt-label'),
  };

  let activeSectionIndex = 1;
  let transitionTimer: number | null = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const updateUI = (state: ScrollExperienceState): void => {
    const paddedFrame = String(state.smoothedFrame).padStart(4, '0');
    if (railFrameTag) {
      railFrameTag.textContent = `FRM ${paddedFrame}`;
    }

    const assemblyPercent = Math.round(((state.smoothedFrame - 1) / 189) * 100);
    if (assemblyReadout) {
      assemblyReadout.textContent = `ASSEMBLY ${assemblyPercent}%`;
    }

    if (scrollProgressFill) {
      scrollProgressFill.style.width = `${(state.progress * 100).toFixed(1)}%`;
    }

    if (calloutLayer) {
      syncCalloutBounds(calloutLayer, state.drawBounds);
      const showCallouts =
        state.smoothedFrame <= 45 &&
        (state.sectionIndex === 2 || state.sectionIndex === 3);
      calloutLayer.classList.toggle('is-visible', showCallouts);
    }

    if (state.sectionIndex !== activeSectionIndex) {
      activeSectionIndex = state.sectionIndex;
      const nextSection =
        SECTION_CONTENT.find((s) => s.index === activeSectionIndex) ?? SECTION_CONTENT[0];

      stepperButtons.forEach((btn) => {
        btn.classList.toggle('is-active', Number(btn.dataset.gotoSection) === activeSectionIndex);
      });

      // Highlight relevant CSFVD process steps by section
      processSteps.forEach((step) => {
        const stageNum = Number(step.dataset.processStage);
        const isActive =
          (activeSectionIndex === 1 && stageNum === 1) ||
          (activeSectionIndex === 2 && (stageNum === 1 || stageNum === 2)) ||
          (activeSectionIndex === 3 && (stageNum === 1 || stageNum === 2)) ||
          (activeSectionIndex === 4 && (stageNum === 3 || stageNum === 4)) ||
          activeSectionIndex === 5;
        step.classList.toggle('is-active', isActive);
      });

      if (transitionTimer !== null) {
        window.clearTimeout(transitionTimer);
      }

      if (reducedMotion.matches) {
        applySectionContent(nextSection, contentElements);
      } else {
        narrativeBlock?.classList.add('is-transitioning');
        telemetryBody?.classList.add('is-transitioning');
        transitionTimer = window.setTimeout(() => {
          applySectionContent(nextSection, contentElements);
          narrativeBlock?.classList.remove('is-transitioning');
          telemetryBody?.classList.remove('is-transitioning');
        }, 140);
      }
    }
  };

  const experience = new ScrollExperience({
    trackElement,
    canvasElement,
    onLoadProgress: ({ loaded, failed, total, ratio }) => {
      const pct = Math.round(ratio * 100);
      if (preloaderBarFill) {
        preloaderBarFill.style.width = `${pct}%`;
      }
      if (preloaderCount) {
        preloaderCount.textContent = `${String(loaded + failed).padStart(3, '0')} / ${total}`;
      }
      if (preloaderLabel) {
        preloaderLabel.textContent = `LOADING SEQUENCE (${pct}%)`;
      }
    },
    onLoadComplete: (summary) => {
      if (preloaderLabel) {
        preloaderLabel.textContent =
          summary.failed === 0
            ? 'SEQUENCE READY'
            : `READY (${summary.failed} FRAMES FAILED)`;
      }
      window.setTimeout(() => {
        preloader?.classList.add('is-hidden');
      }, 160);
    },
    onStateChange: updateUI,
  });

  stepperButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.dataset.gotoSection);
      if (!Number.isNaN(target)) {
        experience.scrollToSection(target);
      }
    });
  });

  const exploreBtn = document.getElementById('explore-architecture-btn');
  exploreBtn?.addEventListener('click', () => {
    experience.scrollToSection(3);
  });

  setupEnquiryForm();

  window.__LYOFICON_ENGINE__ = experience;
  void experience.init();
}

bootstrap();
