import { BookProject } from '../types/flipbook';
import { COVER_THEMES } from '../constants/templates';
import { convertBookImagesToBase64 } from './imageUtils';
import { getLicenseInfo } from './licenseManager';
import pageFlipModuleRaw from 'page-flip/dist/js/page-flip.module.js?raw';
import { PAPER_FLIP_WAV_BASE64, COVER_FLIP_WAV_BASE64 } from './paperFlipData';

const INLINE_PAGE_FLIP_ENGINE = pageFlipModuleRaw.replace(
  /export\s*\{\s*x\s+as\s+PageFlip\s*\}\s*;?/,
  'window.PageFlip = x;'
);

export async function generateStandaloneFlipbookHtmlAsync(
  book: BookProject,
  initialPageIndex: number = 0,
  options?: { isPro?: boolean }
): Promise<string> {
  const base64Book = await convertBookImagesToBase64(book);
  return generateStandaloneFlipbookHtml(base64Book, initialPageIndex, options);
}

export function generateStandaloneFlipbookHtml(
  book: BookProject,
  initialPageIndex: number = 0,
  options?: { isPro?: boolean }
): string {
  const isPro = options?.isPro ?? (getLicenseInfo().tier === 'pro');
  const theme = COVER_THEMES[book.themeId] || COVER_THEMES['emerald-gold'];

  // Convert pages into JSON
  const bookJson = JSON.stringify(book, null, 2);
  const initialPage = Math.max(0, initialPageIndex || 0);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
    />
    <title>${escapeHtml(book.title)} — 3D Digital Flipbook</title>
    <meta
      name="description"
      content="${escapeHtml(book.subtitle || book.title)} by ${escapeHtml(book.author)}"
    />

    <!-- Google Fonts: Plus Jakarta Sans -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;800;900&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />

    <style>
      :root {
        --bg-stage: #eef2ef;
        --bg-stage-gradient: radial-gradient(
          circle at 50% 45%,
          #f5f8f6 0%,
          #e4ebe7 100%
        );
        --page-bg: ${theme.pageBg || '#ffffff'};
        --text-main: ${theme.pageTextColor || '#0c241b'};
        --text-muted: #566861;
        --accent-green: ${theme.accentColor || '#0e6b4e'};
        --accent-green-dark: #073b2a;
        --accent-green-light: #e8f5f0;
        --gold-accent: ${theme.accentColor || '#c9a84e'};
        --border-subtle: ${theme.borderColor || '#e2ebe6'};
        --shadow-book:
          0 24px 50px -12px rgba(10, 32, 23, 0.22),
          0 10px 24px -8px rgba(0, 0, 0, 0.1);
        --book-radius: 2px;

        /* Dynamic A4 Standard Aspect Ratio (1 : 1.4142 / Width : Height) */
        --page-w: 400px;
        --page-h: 566px;
        --page-scale: 1;
        --anim-speed: 0.65s;

        /* Proportional Inner Content Sizing based on Page Scale */
        --title-size: calc(22px * var(--page-scale));
        --body-size: calc(12.5px * var(--page-scale));
        --icon-box-size: calc(24px * var(--page-scale));
        --icon-svg-size: calc(18px * var(--page-scale));
        --list-gap: calc(8px * var(--page-scale));
        --item-gap: calc(6px * var(--page-scale));
        --page-pad-v: calc(24px * var(--page-scale));
        --page-pad-h: calc(22px * var(--page-scale));
        --title-margin-b: calc(8px * var(--page-scale));
        --title-margin-t: calc(2px * var(--page-scale));
        --footer-size: calc(9px * var(--page-scale));
        --footer-pad-t: calc(5px * var(--page-scale));
        --footer-margin-t: calc(5px * var(--page-scale));

        /* Form Mockup Scaled Sizing */
        --mockup-pad: calc(12px * var(--page-scale));
        --mockup-radius: calc(8px * var(--page-scale));
        --mockup-margin-v: calc(7px * var(--page-scale));
        --mockup-font-size: calc(11px * var(--page-scale));
        --mockup-header-pad-b: calc(6px * var(--page-scale));
        --mockup-header-margin-b: calc(7px * var(--page-scale));
        --mockup-input-pad: calc(6px * var(--page-scale))
          calc(9px * var(--page-scale));
        --mockup-input-margin-b: calc(7px * var(--page-scale));
        --mockup-pill-w: calc(32px * var(--page-scale));
        --mockup-pill-h: calc(18px * var(--page-scale));
        --mockup-pill-dot: calc(13px * var(--page-scale));
        --mockup-pill-shift: calc(14px * var(--page-scale));
        --watermark-size: calc(240px * var(--page-scale));
        --watermark-offset: calc(-50px * var(--page-scale));
      }

      * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
        -webkit-tap-highlight-color: transparent;
      }

      html,
      body {
        width: 100%;
        height: 100%;
        min-height: 100%;
        overflow: hidden;
        background: #eef2ef !important;
        background-color: var(--bg-stage) !important;
        background-image: var(--bg-stage-gradient) !important;
        font-family:
          "Plus Jakarta Sans",
          -apple-system,
          BlinkMacSystemFont,
          "Segoe UI",
          Roboto,
          sans-serif;
        color: var(--text-main);
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
      }

      :fullscreen,
      ::backdrop,
      :-webkit-full-screen,
      :-webkit-full-screen-ancestor,
      :-moz-full-screen,
      :-moz-full-screen-ancestor,
      :-ms-fullscreen,
      html:fullscreen,
      body:fullscreen,
      #flipbook-wrapper:fullscreen,
      #flipbook-wrapper:-webkit-full-screen {
        background: #eef2ef !important;
        background-color: #eef2ef !important;
        background-image: radial-gradient(
          circle at 50% 45%,
          #f5f8f6 0%,
          #e4ebe7 100%
        ) !important;
        width: 100vw !important;
        height: 100vh !important;
        overflow: hidden !important;
      }

      /* Stage Wrapper */
      #flipbook-wrapper {
        position: relative;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        display: flex;
        justify-content: center;
        align-items: center;
        overflow: hidden;
        padding: 20px;
        background: var(--bg-stage);
        background-image: var(--bg-stage-gradient);
      }

      #flipbook-wrapper.is-pseudo-fullscreen {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: 999999 !important;
      }

      /* Top-Right Floating Controls */
      .top-floating-controls {
        position: absolute;
        top: 20px;
        right: 24px;
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 1000;
      }

      .float-icon-btn {
        background: rgba(255, 255, 255, 0.6);
        border: 1px solid rgba(14, 107, 78, 0.12);
        color: #1a2e26;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        opacity: 0.9;
        outline: none;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      }

      .float-icon-btn:hover {
        opacity: 1;
        transform: scale(1.08);
        background: #ffffff;
        color: var(--accent-green);
        box-shadow: 0 4px 14px rgba(14, 107, 78, 0.15);
      }

      .float-icon-btn:active {
        transform: scale(0.95);
      }

      .float-icon-btn svg {
        width: 22px;
        height: 22px;
        stroke-width: 1.85;
      }

      /* Bottom Navigation Curved Arrows */
      .corner-nav-btn {
        position: absolute;
        bottom: 22px;
        background: rgba(255, 255, 255, 0.7);
        border: 1px solid rgba(14, 107, 78, 0.14);
        border-radius: 50%;
        color: #122920;
        width: 50px;
        height: 50px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 1000;
        transition: all 0.2s ease;
        opacity: 0.9;
        outline: none;
        box-shadow: 0 4px 12px rgba(10, 32, 23, 0.08);
      }

      .corner-nav-btn:hover:not(:disabled) {
        opacity: 1;
        transform: scale(1.1);
        background: #ffffff;
        color: var(--accent-green);
        box-shadow: 0 6px 18px rgba(14, 107, 78, 0.2);
      }

      .corner-nav-btn:active:not(:disabled) {
        transform: scale(0.92);
      }

      .corner-nav-btn:disabled {
        opacity: 0.25;
        cursor: not-allowed;
        transform: none;
        box-shadow: none;
      }

      .corner-nav-btn svg {
        width: 28px;
        height: 28px;
        stroke-width: 2.2;
      }

      .corner-nav-btn.btn-prev-corner {
        left: 22px;
      }

      .corner-nav-btn.btn-next-corner {
        right: 22px;
      }

      /* Center Book Stage */
      .book-stage {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        height: 100%;
        position: relative;
        perspective: 2500px;
        touch-action: pan-y;
      }

      /* 3D Book Container */
      .flipbook-container {
        position: relative;
        width: calc(var(--page-w) * 2);
        height: var(--page-h);
        transform-style: preserve-3d;
        transition:
          transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1),
          width 0.3s ease,
          height 0.3s ease;
        border-radius: var(--book-radius);
        background: transparent;
        box-shadow: none;
      }

      .stf__item.--simple {
        box-shadow:
          0 16px 38px -10px rgba(0, 0, 0, 0.16),
          0 6px 16px -4px rgba(0, 0, 0, 0.08);
      }

      /* Seamless open Desktop center gutter (eliminates 1px DPR gap & double inner border) */
      .flipbook-container:not(.is-mobile) .stf__item.--left.--simple {
        width: calc(var(--page-w) + 1px) !important;
      }
      .flipbook-container:not(.is-mobile) .stf__item.--left .leaf-face:not(.is-cover) {
        border-right: none !important;
      }
      .flipbook-container:not(.is-mobile) .stf__item.--right .leaf-face:not(.is-cover) {
        border-left: none !important;
      }

      /* Desktop Book Position adjustment when closed on Cover or Back Cover */
      body:not(.is-mobile) .flipbook-container.is-cover-closed {
        transform: translateX(-25%);
        box-shadow: none !important;
      }

      body:not(.is-mobile) .flipbook-container.is-back-closed {
        transform: translateX(25%);
        box-shadow: none !important;
      }

      /* Precise single-page shadow when closed on front cover or back cover */
      .flipbook-container.is-cover-closed .book-leaf:first-child .leaf-face.face-front,
      .flipbook-container.is-cover-closed .book-leaf[data-leaf-index="0"] .leaf-face.face-front {
        box-shadow:
          0 18px 45px -10px rgba(0, 0, 0, 0.2),
          0 6px 18px -4px rgba(0, 0, 0, 0.1) !important;
      }

      .flipbook-container.is-back-closed .book-leaf:last-child .leaf-face.face-back,
      .flipbook-container.is-back-closed .book-leaf.flipped:last-child .leaf-face.face-back {
        box-shadow:
          0 18px 45px -10px rgba(0, 0, 0, 0.2),
          0 6px 18px -4px rgba(0, 0, 0, 0.1) !important;
      }

      .flipbook-container.is-cover-closed .book-spine-shadow,
      .flipbook-container.is-back-closed .book-spine-shadow {
        opacity: 0;
        pointer-events: none;
      }

      /* Mobile Single-Page Layout (flat 2D compositor context prevents Android WebView tile drops & blinks) */
      body.is-mobile .flipbook-stage {
        perspective: none !important;
      }

      body.is-mobile .flipbook-container {
        width: var(--page-w) !important;
        border-radius: 8px;
        overflow: visible !important;
        transform: none;
        transform-style: flat !important;
        -webkit-transform-style: flat !important;
        perspective: none !important;
        transition: none;
        box-shadow:
          0 14px 34px -8px rgba(0, 0, 0, 0.16),
          0 4px 12px -3px rgba(0, 0, 0, 0.08);
      }

      body.is-mobile .stf__parent {
        transform: none !important;
      }

      body.is-mobile .stf__block {
        overflow: hidden !important;
        border-radius: 8px;
        perspective: none !important;
        transform-style: flat !important;
        -webkit-transform-style: flat !important;
        background-color: var(--page-bg, #ffffff);
      }

      body.is-mobile .stf__item.--simple {
        box-shadow: none !important;
      }

      body.is-mobile #page-jump-pill,
      body.is-mobile #badge-watermark,
      body.is-mobile #badge-custom-brand {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      body.is-mobile .flipbook-container.is-cover-closed,
      .is-mobile .flipbook-container.is-cover-closed,
      .flipbook-container.is-mobile.is-cover-closed {
        transform: none !important;
      }

      body.is-mobile .flipbook-container.is-back-closed,
      .is-mobile .flipbook-container.is-back-closed,
      .flipbook-container.is-mobile.is-back-closed {
        transform: none !important;
      }

      /* Mobile Portrait Last-Page Exit Curl & Slide-In from Left to Center */
      body.is-mobile .flipbook-container.is-last-closing,
      .is-mobile .flipbook-container.is-last-closing,
      .flipbook-container.is-mobile.is-last-closing {
        overflow: visible !important;
        box-shadow: none !important;
        background: transparent !important;
      }

      body.is-mobile .flipbook-container.is-last-closing .stf__block,
      .is-mobile .flipbook-container.is-last-closing .stf__block {
        overflow: visible !important;
      }

      body.is-mobile .flipbook-container.is-last-closing .mobile-spine-overlay,
      .is-mobile .flipbook-container.is-last-closing .mobile-spine-overlay {
        opacity: 0 !important;
        transition: opacity 0.15s ease;
      }

      .mobile-last-close-stage {
        position: absolute;
        inset: 0;
        z-index: 60;
        pointer-events: none;
        overflow: visible;
      }

      .mobile-last-close-card {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: 2px;
        overflow: hidden;
        will-change: transform, opacity;
        box-shadow:
          0 18px 42px -10px rgba(15, 23, 42, 0.24),
          0 6px 16px -4px rgba(15, 23, 42, 0.12);
      }

      /* Mobile Portrait 3D Perspective Back Cover Flip (true double-sided sheet) */
      .mobile-back3d-stage {
        position: absolute;
        inset: 0;
        z-index: 60;
        pointer-events: none;
        overflow: visible;
        perspective-origin: 50% 50%;
        transform-style: preserve-3d;
      }

      .mobile-back3d-leaf {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform-origin: left center;
        transform-style: preserve-3d;
        -webkit-transform-style: preserve-3d;
        will-change: transform;
      }

      .mobile-back3d-face {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: 2px;
        overflow: hidden;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        will-change: transform;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow:
          0 22px 48px -14px rgba(15, 23, 42, 0.28),
          0 8px 20px -6px rgba(15, 23, 42, 0.14);
      }

      .mobile-back3d-face.is-cover-face {
        background: #ffffff;
        border: none;
      }

      /* 2px separation prevents low-precision mobile GPU z-fighting blink */
      .mobile-back3d-face-front {
        transform: translate3d(0, 0, 2px);
        -webkit-transform: translate3d(0, 0, 2px);
      }

      .mobile-back3d-face-back {
        transform: rotateY(180deg) translate3d(0, 0, 2px);
        -webkit-transform: rotateY(180deg) translate3d(0, 0, 2px);
      }

      .mobile-back3d-peek {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: 2px;
        overflow: hidden;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.06);
        will-change: transform, opacity;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        box-shadow:
          0 18px 40px -12px rgba(15, 23, 42, 0.22),
          0 4px 12px -4px rgba(15, 23, 42, 0.1);
      }

      .mobile-back3d-spine-left {
        position: absolute;
        inset: 0 auto 0 0;
        width: 18px;
        pointer-events: none;
        z-index: 20;
        background: linear-gradient(
          to right,
          rgba(15, 23, 42, 0.18) 0%,
          rgba(255, 255, 255, 0.2) 34%,
          rgba(0, 0, 0, 0) 100%
        );
      }

      .mobile-back3d-spine-right {
        position: absolute;
        inset: 0 0 0 auto;
        width: 18px;
        pointer-events: none;
        z-index: 20;
        background: linear-gradient(
          to left,
          rgba(15, 23, 42, 0.2) 0%,
          rgba(255, 255, 255, 0.16) 34%,
          rgba(0, 0, 0, 0) 100%
        );
      }

      .mobile-back3d-shade {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 22;
        opacity: 0;
        background: linear-gradient(
          to right,
          rgba(15, 23, 42, 0.16) 0%,
          rgba(15, 23, 42, 0.08) 50%,
          rgba(15, 23, 42, 0.28) 100%
        );
      }

      .mobile-back3d-face-back .mobile-back3d-shade {
        background: linear-gradient(
          to left,
          rgba(15, 23, 42, 0.16) 0%,
          rgba(15, 23, 42, 0.08) 50%,
          rgba(15, 23, 42, 0.28) 100%
        );
      }

      .mobile-back3d-peek-shade {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 22;
        background: linear-gradient(
          to left,
          rgba(15, 23, 42, 0.22) 0%,
          rgba(15, 23, 42, 0.06) 22%,
          rgba(15, 23, 42, 0.01) 100%
        );
      }

      /* Mobile Portrait 3D Perspective Front Cover Flip (shares stage/leaf with Back Cover) */
      .mobile-front3d-under {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: 2px;
        overflow: hidden;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        will-change: transform;
        box-shadow:
          0 20px 44px -14px rgba(15, 23, 42, 0.24),
          0 6px 18px -6px rgba(15, 23, 42, 0.12);
      }

      .mobile-front3d-under-shade {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 22;
        opacity: 0;
        background: linear-gradient(
          to right,
          rgba(15, 23, 42, 0.28) 0%,
          rgba(15, 23, 42, 0.1) 28%,
          rgba(15, 23, 42, 0) 68%
        );
      }

      .mobile-front3d-inside {
        position: relative;
        width: 100%;
        height: 100%;
        border-radius: 2px;
        overflow: hidden;
        background: #f5f2eb;
      }

      .mobile-front3d-inside::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(
          to left,
          rgba(0, 0, 0, 0.2) 0%,
          rgba(255, 255, 255, 0.06) 24%,
          rgba(0, 0, 0, 0.08) 100%
        );
      }

      /* Desktop Spread 3D Rigid Hardcover Flip (matches Mobile 3D cover physics) */
      .flipbook-container.is-desktop-cover3d {
        overflow: visible !important;
        box-shadow: none !important;
        background: transparent !important;
        transition: none !important;
      }
      .flipbook-container.is-desktop-cover3d .book-spine-shadow {
        opacity: 0 !important;
      }
      .desktop-cover3d-stage {
        position: absolute;
        inset: 0;
        z-index: 60;
        pointer-events: none;
        overflow: visible;
        perspective-origin: 50% 50%;
        transform-style: preserve-3d;
      }
      .desktop-cover3d-under-left,
      .desktop-cover3d-under-right {
        position: absolute;
        top: 0;
        bottom: 0;
        width: calc(50% + 1px);
        overflow: hidden;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.07);
        box-shadow: 0 20px 44px -14px rgba(15, 23, 42, 0.22), 0 6px 18px -6px rgba(15, 23, 42, 0.1);
      }
      .desktop-cover3d-under-left { left: 0; border-right: none; border-radius: 2px 0 0 2px; }
      .desktop-cover3d-under-right { left: calc(50% - 1px); border-left: none; border-radius: 0 2px 2px 0; }
      .desktop-cover3d-under-shade {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 22;
        opacity: 0;
      }
      .desktop-cover3d-under-right .desktop-cover3d-under-shade {
        background: linear-gradient(to right, rgba(15,23,42,0.34) 0%, rgba(15,23,42,0.12) 28%, rgba(15,23,42,0) 70%);
      }
      .desktop-cover3d-under-left .desktop-cover3d-under-shade {
        background: linear-gradient(to left, rgba(15,23,42,0.34) 0%, rgba(15,23,42,0.12) 28%, rgba(15,23,42,0) 70%);
      }
      .desktop-cover3d-leaf {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 50%;
        width: calc(50% + 1px);
        margin-left: -0.5px;
        transform-origin: left center;
        transform-style: preserve-3d;
        -webkit-transform-style: preserve-3d;
        will-change: transform;
      }
      .desktop-cover3d-face {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 24px 52px -14px rgba(15, 23, 42, 0.3), 0 8px 22px -6px rgba(15, 23, 42, 0.16);
      }
      .desktop-cover3d-face.is-cover-face { background: transparent; border: none; }
      .desktop-cover3d-face-front { border-left: none; border-radius: 0 3px 3px 0; transform: translateZ(0.5px); }
      .desktop-cover3d-face-back { border-right: none; border-radius: 3px 0 0 3px; transform: rotateY(180deg) translateZ(0.5px); }
      .desktop-cover3d-edge {
        position: absolute;
        top: 0;
        bottom: 0;
        right: -3px;
        width: 3px;
        transform-origin: left center;
        transform: rotateY(90deg);
        background: linear-gradient(to bottom, #e2e8f0 0%, #cbd5e1 50%, #94a3b8 100%);
        pointer-events: none;
      }
      .desktop-cover3d-shade {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 22;
        opacity: 0;
        background: linear-gradient(to right, rgba(15,23,42,0.14) 0%, rgba(15,23,42,0.06) 46%, rgba(15,23,42,0.28) 100%);
      }
      .desktop-cover3d-face-back .desktop-cover3d-shade {
        background: linear-gradient(to left, rgba(15,23,42,0.14) 0%, rgba(15,23,42,0.06) 46%, rgba(15,23,42,0.28) 100%);
      }

      /* Center Spine Curved Gutter Fold (S-Curve Shoulder Highlight + Deep Valley Crease) */
      .book-spine-shadow {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 50%;
        width: 96px;
        transform: translateX(-50%);
        background: linear-gradient(
          to right,
          rgba(255, 255, 255, 0) 0%,
          rgba(255, 255, 255, 0.08) 14%,
          rgba(255, 255, 255, 0.14) 21%,
          rgba(18, 22, 26, 0.025) 31%,
          rgba(14, 18, 22, 0.08) 41%,
          rgba(10, 12, 16, 0.17) 47.5%,
          rgba(0, 0, 0, 0.28) 50%,
          rgba(10, 12, 16, 0.17) 52.5%,
          rgba(14, 18, 22, 0.08) 59%,
          rgba(18, 22, 26, 0.025) 69%,
          rgba(255, 255, 255, 0.14) 79%,
          rgba(255, 255, 255, 0.08) 86%,
          rgba(255, 255, 255, 0) 100%
        );
        z-index: 4;
        pointer-events: none;
        transition: opacity 0.18s ease;
      }

      body.is-mobile .book-spine-shadow {
        display: none;
      }

      /* StPageFlip 3D Corner-Curl Engine Overrides */
      .stf__parent {
        position: relative !important;
        display: block !important;
        box-sizing: border-box !important;
        transform: translateZ(0);
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        user-select: none;
      }

      .stf__wrapper {
        position: relative !important;
        width: 100% !important;
        height: 100% !important;
        box-sizing: border-box !important;
        padding-bottom: 0 !important;
      }

      .stf__parent canvas {
        position: absolute !important;
        width: 100% !important;
        height: 100% !important;
        left: 0 !important;
        top: 0 !important;
        pointer-events: none;
      }

      .stf__block {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        height: 100% !important;
        box-sizing: border-box !important;
        perspective: 2200px !important;
      }

      .stf__item {
        display: none;
        position: absolute !important;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
      }

      body.is-mobile .stf__item {
        backface-visibility: visible;
        -webkit-backface-visibility: visible;
        transform-style: flat;
        -webkit-transform-style: flat;
      }

      .is-flipping-active .stf__item {
        will-change: transform, clip-path;
      }

      body.is-mobile .stf__item,
      body.is-mobile .is-flipping-active .stf__item {
        will-change: auto !important;
      }

      .stf__outerShadow,
      .stf__innerShadow,
      .stf__hardShadow,
      .stf__hardInnerShadow {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        pointer-events: none !important;
        will-change: transform, opacity;
      }

      body.is-mobile .stf__outerShadow,
      body.is-mobile .stf__innerShadow,
      body.is-mobile .stf__hardShadow,
      body.is-mobile .stf__hardInnerShadow {
        will-change: auto !important;
      }

      /* Mobile Portrait Clean Paper-Back Curl Surface */
      .portrait-curl-back .leaf-face > * {
        display: none !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      .portrait-curl-back .leaf-face {
        background: linear-gradient(135deg, #ffffff 0%, #f8faf9 58%, #eef2f0 100%) !important;
        border: 1px solid rgba(15, 23, 42, 0.08) !important;
        box-shadow: inset 0 0 18px rgba(15, 23, 42, 0.05), 0 6px 18px rgba(0, 0, 0, 0.12) !important;
      }
      body.is-mobile .portrait-curl-back .leaf-face {
        box-shadow: none !important;
        border: 1px solid rgba(15, 23, 42, 0.06) !important;
      }
      .portrait-curl-back.curl-dir-next .leaf-face {
        background: linear-gradient(90deg, #d6deda 0%, #f2f5f3 18%, #ffffff 42%, #f6f9f7 68%, #e2e9e6 88%, #cfd9d4 100%) !important;
      }
      .portrait-curl-back.curl-dir-prev .leaf-face {
        background: linear-gradient(270deg, #d6deda 0%, #f2f5f3 18%, #ffffff 42%, #f6f9f7 68%, #e2e9e6 88%, #cfd9d4 100%) !important;
      }
      .portrait-curl-back .leaf-face.is-cover {
        background: linear-gradient(90deg, #ded7c7 0%, #f7f3eb 20%, #fffef9 44%, #f4efe4 74%, #dbd2c0 100%) !important;
      }

      /* 3D Leaf Sheet */
      .book-leaf {
        position: absolute;
        top: 0;
        right: 0;
        width: var(--page-w);
        height: 100%;
        transform-origin: left center;
        transform-style: preserve-3d;
        transition: transform var(--anim-speed) cubic-bezier(0.2, 0.8, 0.25, 1);
        will-change: transform;
        cursor: pointer;
        border-radius: var(--book-radius);
        box-shadow: none;
      }

      .book-leaf.flipped {
        transform: rotateY(-180deg);
      }

      .book-leaf.is-flipping {
        box-shadow:
          0 22px 40px -10px rgba(0, 0, 0, 0.25),
          0 8px 16px -4px rgba(0, 0, 0, 0.12);
        z-index: 100 !important;
      }

      body.is-mobile .book-leaf {
        left: 0;
        right: auto;
      }

      /* Leaf Front & Back Faces */
      .leaf-face {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        overflow: hidden;
        background-color: var(--page-bg);
        box-sizing: border-box;
        padding: 0 !important;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }

      .leaf-face.face-front:not(.is-cover):not(.is-editorial-surface) {
        z-index: 2;
        border-top-right-radius: var(--book-radius);
        border-bottom-right-radius: var(--book-radius);
        background-image: linear-gradient(
          to left,
          #ffffff 0%,
          #fafcfb 80%,
          #f2f5f3 100%
        );
        box-shadow: inset 14px 0 18px -10px rgba(0, 0, 0, 0.05);
        border-left: 1px solid rgba(0, 0, 0, 0.04);
      }

      .leaf-face.face-front.is-cover,
      .leaf-face.face-front.is-editorial-surface {
        z-index: 2;
        border-top-right-radius: var(--book-radius);
        border-bottom-right-radius: var(--book-radius);
      }

      .leaf-face.face-left:not(.is-cover):not(.is-editorial-surface) {
        z-index: 2;
        border-top-left-radius: var(--book-radius);
        border-bottom-left-radius: var(--book-radius);
        background-image: linear-gradient(
          to right,
          #ffffff 0%,
          #fafcfb 80%,
          #f2f5f3 100%
        );
        box-shadow: inset -14px 0 18px -10px rgba(0, 0, 0, 0.05);
        border-right: 1px solid rgba(0, 0, 0, 0.04);
      }

      .leaf-face.face-left.is-cover,
      .leaf-face.face-left.is-editorial-surface {
        z-index: 2;
        border-top-left-radius: var(--book-radius);
        border-bottom-left-radius: var(--book-radius);
      }

      .leaf-face.face-back:not(.is-cover):not(.is-editorial-surface) {
        transform: rotateY(180deg);
        z-index: 1;
        border-top-left-radius: var(--book-radius);
        border-bottom-left-radius: var(--book-radius);
        background-image: linear-gradient(
          to right,
          #ffffff 0%,
          #fafcfb 80%,
          #f2f5f3 100%
        );
        box-shadow: inset -14px 0 18px -10px rgba(0, 0, 0, 0.05);
        border-right: 1px solid rgba(0, 0, 0, 0.04);
      }

      .leaf-face.face-back.is-cover,
      .leaf-face.face-back.is-editorial-surface {
        transform: rotateY(180deg);
        z-index: 1;
        border-top-left-radius: var(--book-radius);
        border-bottom-left-radius: var(--book-radius);
      }

      /* Mobile Face Overrides */
      body.is-mobile .stf__item .leaf-face {
        backface-visibility: visible;
        -webkit-backface-visibility: visible;
      }
      body.is-mobile .leaf-face:not(.is-cover):not(.is-editorial-surface) {
        padding: 0 !important;
        border-radius: 2px !important;
        box-shadow: none !important;
        background-image: linear-gradient(
          135deg,
          #ffffff 0%,
          #fafcfb 100%
        ) !important;
        border: 1px solid rgba(0, 0, 0, 0.05);
      }

      body.is-mobile .leaf-face.is-editorial-surface {
        padding: 0 !important;
        border-radius: 2px !important;
        border: none !important;
        box-shadow: none !important;
      }

      /* Mobile Cover Parity: keep exact Studio sizing, colors, border & shadow (already scaled by --page-scale) */
      body.is-mobile .leaf-face.cover-front,
      body.is-mobile .leaf-face.cover-back-outer {
        border-radius: 2px !important;
      }

      /* Dynamic 3D Turn Lighting Shadow Overlay */
      .leaf-lighting-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        opacity: 0;
        transition: opacity var(--anim-speed) ease;
        z-index: 20;
      }

      .face-front .leaf-lighting-overlay {
        background: linear-gradient(
          to right,
          rgba(0, 0, 0, 0.28) 0%,
          rgba(0, 0, 0, 0) 60%
        );
      }

      .face-back .leaf-lighting-overlay {
        background: linear-gradient(
          to left,
          rgba(0, 0, 0, 0.28) 0%,
          rgba(0, 0, 0, 0) 60%
        );
      }

      .book-leaf.is-flipping .leaf-lighting-overlay {
        opacity: 1;
      }

      /* Lightweight GPU-friendly matte paper sheen (no live SVG feTurbulence or mix-blend-mode lag) */
      .leaf-face:not(.is-cover)::after {
        content: "";
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 12;
        opacity: 0.22;
        background-image: linear-gradient(
          180deg,
          rgba(255, 255, 255, 0.08) 0%,
          rgba(0, 0, 0, 0.015) 50%,
          rgba(15, 23, 42, 0.03) 100%
        );
      }

      body:not(.is-mobile) .leaf-face.face-left:not(.is-cover),
      body:not(.is-mobile) .leaf-face.face-back:not(.is-cover) {
        box-shadow:
          inset -26px 0 30px -18px rgba(15, 20, 26, 0.14),
          inset -42px 0 24px -28px rgba(255, 255, 255, 0.16);
      }

      body:not(.is-mobile) .leaf-face.face-front:not(.is-cover) {
        box-shadow:
          inset 26px 0 30px -18px rgba(15, 20, 26, 0.14),
          inset 42px 0 24px -28px rgba(255, 255, 255, 0.16);
      }

      /* Inner Content Container - Clean wrapper that holds modular templates */
      .page-content-wrapper {
        position: relative;
        z-index: 2;
        height: 100%;
        width: 100%;
        padding: var(--page-pad-v) var(--page-pad-h);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-sizing: border-box;
        overflow: hidden !important;
        font-size: var(--body-size);
      }

      /* Typography & Editorial Elements */
      .page-hero-title {
        font-family: "Plus Jakarta Sans", sans-serif;
        font-size: var(--title-size);
        font-weight: 800;
        color: #0b241c;
        letter-spacing: -0.6px;
        line-height: 1.16;
        margin-top: var(--title-margin-t);
        margin-bottom: var(--title-margin-b);
      }

      .feature-list {
        display: flex;
        flex-direction: column;
        gap: var(--list-gap);
        margin: auto 0;
      }

      .feature-item {
        display: flex;
        align-items: flex-start;
        gap: var(--item-gap);
      }

      .feature-icon-box {
        width: var(--icon-box-size);
        height: var(--icon-box-size);
        flex-shrink: 0;
        color: var(--accent-green);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: calc(1.5px * var(--page-scale));
      }

      .feature-icon-box svg {
        width: var(--icon-svg-size);
        height: var(--icon-svg-size);
        stroke-width: 1.9;
      }

      .feature-text {
        font-size: var(--body-size);
        line-height: 1.46;
        color: #3b4e46;
      }

      .feature-text strong {
        color: #0c221a;
        font-weight: 700;
      }

      .page-footer-tag {
        font-size: var(--footer-size);
        font-weight: 600;
        color: #8da198;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid #edf2ef;
        padding-top: var(--footer-pad-t);
        margin-top: var(--footer-margin-t);
      }

      /* Unified Cover Page Styles (Matches Studio Preview identically on Desktop & Mobile) */
      .leaf-face.cover-front:not(.cover-front-image):not(.is-pdf-cover) {
        background: ${theme.bgGradient};
        color: ${theme.textColor || '#ffffff'};
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'};
        border-radius: 0 2px 2px 0;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45);
        padding: calc(34px * var(--page-scale)) calc(30px * var(--page-scale)) !important;
      }

      .leaf-face.cover-front.cover-front-image:not(.is-pdf-cover) {
        padding: 0 !important;
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'} !important;
        border-radius: 0 2px 2px 0;
        background: ${theme.bgGradient} !important;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45) !important;
        overflow: hidden !important;
      }

      .leaf-face.cover-back-outer:not(.is-bespoke-back):not(.is-pdf-cover) {
        background: ${theme.bgGradient};
        color: ${theme.textColor || '#ffffff'};
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'};
        border-radius: 2px 0 0 2px;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45);
        padding: calc(34px * var(--page-scale)) calc(30px * var(--page-scale)) !important;
      }

      .leaf-face.cover-back-outer.is-bespoke-back {
        padding: 0 !important;
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'} !important;
        border-radius: 2px 0 0 2px;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45) !important;
        overflow: hidden !important;
      }

      .leaf-face.cover-front.is-pdf-cover {
        padding: 0 !important;
        background: #ffffff !important;
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'} !important;
        border-radius: 0 2px 2px 0;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45) !important;
        overflow: hidden !important;
      }

      .leaf-face.cover-back-outer.is-pdf-cover {
        padding: 0 !important;
        background: #ffffff !important;
        border: 2px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.4)'} !important;
        border-radius: 2px 0 0 2px;
        box-shadow: inset 0 0 35px rgba(0, 0, 0, 0.45) !important;
        overflow: hidden !important;
      }

      .leaf-face.cover-inside {
        background: ${theme.pageBg || '#fdfefe'};
        background-image: linear-gradient(
          to right,
          rgba(0, 0, 0, 0.03) 0%,
          transparent 15%,
          transparent 100%
        );
      }

      .cover-container {
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        border: 1px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.35)'};
        border-radius: 4px;
        padding: calc(22px * var(--page-scale)) calc(20px * var(--page-scale));
        position: relative;
      }

      .cover-corner-ornament {
        position: absolute;
        width: calc(14px * var(--page-scale));
        height: calc(14px * var(--page-scale));
        border: 2px solid var(--gold-accent);
      }
      .cover-corner-ornament.tl {
        top: -1px;
        left: -1px;
        border-right: none;
        border-bottom: none;
      }
      .cover-corner-ornament.tr {
        top: -1px;
        right: -1px;
        border-left: none;
        border-bottom: none;
      }
      .cover-corner-ornament.bl {
        bottom: -1px;
        left: -1px;
        border-right: none;
        border-top: none;
      }
      .cover-corner-ornament.br {
        bottom: -1px;
        right: -1px;
        border-left: none;
        border-top: none;
      }

      .cover-edition-tag {
        font-size: calc(10px * var(--page-scale));
        font-weight: 700;
        letter-spacing: 2.2px;
        text-transform: uppercase;
        color: var(--gold-accent);
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.25)'};
        padding-bottom: calc(8px * var(--page-scale));
      }

      .cover-main-badge {
        margin: auto 0;
        text-align: center;
      }

      .cover-emblem-icon {
        width: calc(56px * var(--page-scale));
        height: calc(56px * var(--page-scale));
        margin: 0 auto calc(14px * var(--page-scale));
        border: 2px solid var(--gold-accent);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--gold-accent);
        background: rgba(201, 168, 78, 0.12);
        box-shadow: 0 0 20px rgba(201, 168, 78, 0.2);
      }

      .cover-emblem-icon svg {
        width: calc(30px * var(--page-scale));
        height: calc(30px * var(--page-scale));
        stroke-width: 1.8;
      }

      .cover-main-title {
        font-size: calc(30px * var(--page-scale));
        font-weight: 800;
        letter-spacing: -0.5px;
        line-height: 1.12;
        color: #ffffff;
        margin-bottom: calc(10px * var(--page-scale));
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
      }

      .cover-sub-title {
        font-size: calc(13px * var(--page-scale));
        font-weight: 500;
        color: #c0ded2;
        line-height: 1.45;
        max-width: 90%;
        margin: 0 auto calc(18px * var(--page-scale));
      }

      .cover-open-action {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: linear-gradient(
          135deg,
          var(--gold-accent) 0%,
          #e0c478 100%
        );
        color: #0c2b20;
        font-size: calc(11.5px * var(--page-scale));
        font-weight: 700;
        letter-spacing: 0.5px;
        padding: calc(7px * var(--page-scale)) calc(16px * var(--page-scale));
        border-radius: 30px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        cursor: pointer;
        transition: transform 0.2s ease;
      }

      .cover-open-action:hover {
        transform: scale(1.05);
      }

      .cover-footer-meta {
        font-size: calc(9.5px * var(--page-scale));
        color: #8fb9a7;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid ${theme.borderColor || 'rgba(201, 168, 78, 0.25)'};
        padding-top: calc(8px * var(--page-scale));
      }

      /* Back Cover Blurb */
      .back-cover-blurb {
        font-size: calc(12.5px * var(--page-scale));
        line-height: 1.55;
        color: #c7e5d8;
        margin: auto 0;
        text-align: center;
        padding: 0 10px;
      }

      .back-cover-barcode {
        background: #ffffff;
        padding: calc(8px * var(--page-scale));
        border-radius: 4px;
        width: calc(130px * var(--page-scale));
        margin: 0 auto calc(12px * var(--page-scale));
        display: flex;
        flex-direction: column;
        align-items: center;
      }

      .barcode-lines {
        width: 100%;
        height: calc(26px * var(--page-scale));
        background: repeating-linear-gradient(
          to right,
          #000 0,
          #000 2px,
          #fff 2px,
          #fff 4px,
          #000 4px,
          #000 7px,
          #fff 7px,
          #fff 8px,
          #000 8px,
          #000 11px
        );
      }

      .barcode-number {
        font-size: calc(7px * var(--page-scale));
        color: #111;
        font-family: monospace;
        letter-spacing: 1px;
        margin-top: 3px;
      }

      /* Editorial & Specialized Template Classes */
      .drop-cap-letter {
        float: left;
        font-family: "Playfair Display", serif;
        font-size: calc(44px * var(--page-scale));
        line-height: 0.85;
        font-weight: 800;
        padding-right: calc(8px * var(--page-scale));
        padding-top: calc(4px * var(--page-scale));
        color: var(--accent-green);
      }

      .chapter-number-tag {
        font-family: "Playfair Display", serif;
        font-size: calc(36px * var(--page-scale));
        font-weight: 900;
        color: var(--accent-green);
        line-height: 1;
        margin-bottom: calc(4px * var(--page-scale));
      }

      .editorial-blockquote {
        border-left: 3px solid var(--accent-green);
        padding-left: calc(12px * var(--page-scale));
        margin: calc(10px * var(--page-scale)) 0;
        font-style: italic;
        font-size: calc(12.5px * var(--page-scale));
        line-height: 1.5;
        color: #2c443b;
      }

      .editorial-cite {
        display: block;
        font-size: calc(10px * var(--page-scale));
        font-style: normal;
        font-weight: 700;
        color: var(--accent-green);
        margin-top: calc(4px * var(--page-scale));
      }

      .quote-highlight-container {
        margin: auto 0;
        text-align: center;
        padding: calc(10px * var(--page-scale));
      }

      .quote-symbol-icon {
        width: calc(36px * var(--page-scale));
        height: calc(36px * var(--page-scale));
        margin: 0 auto calc(12px * var(--page-scale));
        color: var(--accent-green);
        opacity: 0.6;
      }

      .quote-highlight-text {
        font-family: "Playfair Display", serif;
        font-size: calc(16px * var(--page-scale));
        font-style: italic;
        line-height: 1.55;
        color: #17382d;
        margin-bottom: calc(12px * var(--page-scale));
      }

      .bento-grid-container {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: calc(8px * var(--page-scale));
        margin: auto 0;
      }

      .bento-grid-card {
        background: rgba(125, 125, 125, 0.05);
        border: 1px solid rgba(0, 0, 0, 0.06);
        border-radius: calc(6px * var(--page-scale));
        padding: calc(8px * var(--page-scale));
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }

      .bento-card-tag {
        font-size: calc(8px * var(--page-scale));
        font-family: monospace;
        font-weight: 700;
        color: #6d847a;
      }

      .bento-card-title {
        font-size: calc(11px * var(--page-scale));
        font-weight: 700;
        color: #0c241b;
        margin-top: 2px;
      }

      .bento-card-desc {
        font-size: calc(9.5px * var(--page-scale));
        color: #4b6157;
        line-height: 1.35;
        margin-top: 4px;
      }

      .bento-card-metric {
        font-size: calc(11px * var(--page-scale));
        font-weight: 800;
        color: var(--accent-green);
        font-family: monospace;
        margin-top: 6px;
      }

      .author-bio-container {
        margin: auto 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      .author-avatar-img {
        width: calc(68px * var(--page-scale));
        height: calc(68px * var(--page-scale));
        border-radius: 50%;
        object-fit: cover;
        border: 2px solid var(--accent-green);
        margin-bottom: calc(10px * var(--page-scale));
        box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      }

      .author-name-title {
        font-family: "Playfair Display", serif;
        font-size: calc(16px * var(--page-scale));
        font-weight: 700;
        color: #0b241c;
      }

      .author-bio-text {
        font-size: calc(11.5px * var(--page-scale));
        line-height: 1.5;
        color: #3b4e46;
        margin: calc(6px * var(--page-scale)) 0;
        max-width: 90%;
      }

      .image-showcase-img {
        width: 100%;
        height: calc(140px * var(--page-scale));
        object-fit: cover;
        border-radius: calc(6px * var(--page-scale));
        border: 1px solid rgba(0,0,0,0.08);
      }

      .image-showcase-caption {
        font-size: calc(9.5px * var(--page-scale));
        font-style: italic;
        color: #647b71;
        text-align: center;
        margin-top: calc(4px * var(--page-scale));
      }

      @media (max-width: 768px) {
        #flipbook-wrapper {
          padding: 8px;
        }
        .top-floating-controls {
          top: 12px;
          right: 12px;
          gap: 8px;
        }
        .float-icon-btn {
          width: 38px;
          height: 38px;
        }
        .float-icon-btn svg {
          width: 19px;
          height: 19px;
        }
        .corner-nav-btn {
          bottom: 12px;
          width: 44px;
          height: 44px;
        }
        .corner-nav-btn svg {
          width: 24px;
          height: 24px;
        }
        .corner-nav-btn.btn-prev-corner {
          left: 12px;
        }
        .corner-nav-btn.btn-next-corner {
          right: 12px;
        }
      }
      /* Flutter / Material 3 Style Offline Download Modals */
      .dl-backdrop {
        position: fixed;
        inset: 0;
        z-index: 12000;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(15, 23, 42, 0.42);
        -webkit-backdrop-filter: blur(4px);
        backdrop-filter: blur(4px);
        animation: dlFadeIn 160ms ease-out;
      }
      .dl-backdrop.is-open {
        display: flex;
      }
      @keyframes dlFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes dlPopIn {
        from { opacity: 0; transform: scale(0.92) translateY(10px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .dl-card {
        width: 100%;
        max-width: 340px;
        background: #ffffff;
        color: #0f172a;
        border-radius: 24px;
        padding: 20px 20px 18px;
        box-shadow: 0 24px 60px -12px rgba(15, 23, 42, 0.28), 0 4px 16px rgba(15, 23, 42, 0.08);
        font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        animation: dlPopIn 200ms cubic-bezier(0.2, 0.9, 0.3, 1.08);
        position: relative;
      }
      .dl-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .dl-title {
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: #0f172a;
      }
      .dl-close-btn {
        width: 32px;
        height: 32px;
        border: none;
        border-radius: 9999px;
        background: #f1f5f9;
        color: #475569;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 140ms ease, transform 120ms ease;
      }
      .dl-close-btn:hover { background: #e2e8f0; }
      .dl-close-btn:active { transform: scale(0.92); }
      .dl-close-btn svg { width: 16px; height: 16px; stroke-width: 2.2; }
      .dl-option-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .dl-option {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        background: #f8fafc;
        color: #0f172a;
        cursor: pointer;
        text-align: left;
        transition: background 140ms ease, border-color 140ms ease, transform 120ms ease;
      }
      .dl-option:hover { background: #f0fdf8; border-color: rgba(14, 107, 78, 0.35); }
      .dl-option:active { transform: scale(0.98); }
      .dl-spread-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 9px;
      }
      .dl-spread-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 12px 10px;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        background: #f8fafc;
        color: #0f172a;
        cursor: pointer;
        font-family: inherit;
        transition: background 140ms ease, border-color 140ms ease, transform 120ms ease;
      }
      .dl-spread-btn:hover { background: #f0fdf8; border-color: rgba(14, 107, 78, 0.35); }
      .dl-spread-btn:active { transform: scale(0.97); }
      .dl-spread-btn svg { width: 20px; height: 20px; stroke-width: 2; color: var(--accent-green, #0e6b4e); }
      .dl-spread-btn .dl-sb-title { font-size: 13px; font-weight: 700; color: #0f172a; }
      .dl-spread-btn .dl-sb-sub { font-size: 11px; font-weight: 600; color: #64748b; }
      .dl-opt-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: rgba(14, 107, 78, 0.11);
        color: var(--accent-green, #0e6b4e);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dl-opt-icon svg { width: 20px; height: 20px; stroke-width: 2; }
      .dl-opt-icon.is-zip { background: rgba(37, 99, 235, 0.11); color: #2563eb; }
      .dl-opt-icon.is-pdf { background: rgba(220, 38, 38, 0.11); color: #dc2626; }
      .dl-opt-label {
        flex: 1;
        font-size: 14px;
        font-weight: 600;
        color: #0f172a;
      }
      .dl-opt-badge {
        font-size: 11px;
        font-weight: 700;
        color: #475569;
        background: #e2e8f0;
        padding: 3px 8px;
        border-radius: 9999px;
      }
      .dl-center-icon {
        width: 52px;
        height: 52px;
        border-radius: 16px;
        background: rgba(245, 158, 11, 0.14);
        color: #d97706;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 2px auto 12px;
      }
      .dl-center-icon svg { width: 26px; height: 26px; stroke-width: 2; }
      .dl-sub {
        font-size: 13px;
        line-height: 1.45;
        color: #64748b;
        text-align: center;
        margin-bottom: 16px;
      }
      .dl-range-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: 6px 0 10px;
      }
      .dl-range-field {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .dl-range-field label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #64748b;
      }
      .dl-range-field input {
        width: 100%;
        height: 44px;
        border-radius: 14px;
        border: 1.5px solid #cbd5e1;
        background: #f8fafc;
        font-size: 16px;
        font-weight: 700;
        color: #0f172a;
        text-align: center;
        outline: none;
        user-select: text;
        -webkit-user-select: text;
        font-family: inherit;
      }
      .dl-range-field input:focus {
        border-color: var(--accent-green, #0e6b4e);
        background: #ffffff;
      }
      .dl-range-dash {
        font-size: 16px;
        font-weight: 700;
        color: #94a3b8;
        margin-top: 18px;
      }
      .dl-range-meta {
        text-align: center;
        font-size: 12px;
        font-weight: 600;
        color: var(--accent-green, #0e6b4e);
        margin-bottom: 14px;
      }
      .dl-btn-row {
        display: flex;
        gap: 10px;
      }
      .dl-btn {
        flex: 1;
        height: 44px;
        border: none;
        border-radius: 9999px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
        transition: transform 120ms ease, filter 140ms ease, background 140ms ease;
      }
      .dl-btn:active { transform: scale(0.97); }
      .dl-btn-secondary {
        background: #f1f5f9;
        color: #334155;
      }
      .dl-btn-secondary:hover { background: #e2e8f0; }
      .dl-btn-primary {
        background: var(--accent-green, #0e6b4e);
        color: #ffffff;
      }
      .dl-btn-primary:hover { filter: brightness(1.06); }
      .dl-progress-track {
        width: 100%;
        height: 8px;
        border-radius: 9999px;
        background: #e2e8f0;
        overflow: hidden;
        margin: 10px 0 10px;
      }
      .dl-progress-fill {
        height: 100%;
        width: 0%;
        border-radius: 9999px;
        background: var(--accent-green, #0e6b4e);
        transition: width 160ms ease-out;
      }
      .dl-progress-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12.5px;
        font-weight: 600;
        color: #475569;
      }
      .dl-progress-pct {
        color: var(--accent-green, #0e6b4e);
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }
      .dl-toast {
        position: fixed;
        bottom: 72px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 12500;
        background: #0f172a;
        color: #ffffff;
        padding: 9px 18px;
        border-radius: 9999px;
        font-size: 12.5px;
        font-weight: 600;
        box-shadow: 0 10px 26px rgba(15, 23, 42, 0.25);
        display: none;
        white-space: nowrap;
        font-family: "Plus Jakarta Sans", system-ui, sans-serif;
      }
      .dl-toast.is-open { display: block; animation: dlFadeIn 150ms ease; }
    </style>
  </head>
  <body>
    <div id="flipbook-wrapper">
      <!-- Top-Right Floating Controls (Download, Fullscreen, Sound) -->
      <div class="top-floating-controls" id="top-controls">
        <button
          class="float-icon-btn"
          id="btn-download"
          title="Download"
          onclick="triggerDownload()"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path
              d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"
            ></path>
            <polyline points="8 14 12 18 16 14"></polyline>
            <line x1="12" y1="10" x2="12" y2="18"></line>
          </svg>
        </button>

        <button
          class="float-icon-btn"
          id="btn-fullscreen"
          title="Toggle Fullscreen"
          onclick="toggleFullscreen()"
        >
          <svg
            id="icon-fullscreen"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"
            ></path>
          </svg>
        </button>

        <button
          class="float-icon-btn"
          id="btn-sound"
          title="Toggle Sound"
          onclick="toggleSound()"
        >
          <svg
            id="icon-sound"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>
        </button>
      </div>

      <!-- Center 3D Book Stage -->
      <div class="book-stage" id="book-stage">
        <div class="flipbook-container" id="book-container">
          <div class="book-spine-shadow"></div>
        </div>
      </div>

      <!-- Bottom Navigation Curved Arrows & Center Page No. Input Box -->
      <button
        class="corner-nav-btn btn-prev-corner"
        id="btn-prev-corner"
        title="Previous Page (Left Arrow)"
        onclick="flipPrev()"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polyline points="9 14 4 9 9 4"></polyline>
          <path d="M20 20v-7a4 4 0 0 0-4-4H4"></path>
        </svg>
      </button>

      <div
        id="page-jump-pill"
        title="Type page number and press Enter to jump"
        style="position:absolute;bottom:22px;left:50%;transform:translateX(-50%);z-index:1000;background:rgba(255,255,255,0.88);backdrop-filter:blur(8px);border:1px solid rgba(14,107,78,0.16);padding:5px 12px;border-radius:9999px;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#334155;box-shadow:0 4px 12px rgba(10,32,23,0.08);"
      >
        <span style="color:#64748b;font-size:11px;">Page</span>
        <input
          id="page-jump-input"
          type="number"
          min="1"
          value="1"
          onkeydown="handlePageJumpKey(event)"
          onblur="handlePageJumpBlur(this)"
          style="width:44px;padding:2px 4px;text-align:center;font-family:monospace;font-weight:700;font-size:12px;color:#0f172a;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;outline:none;-moz-appearance:textfield;"
        />
        <span id="page-jump-total" style="color:#64748b;font-size:11px;font-family:monospace;">/ 1</span>
      </div>

      <button
        class="corner-nav-btn btn-next-corner"
        id="btn-next-corner"
        title="Next Page (Right Arrow)"
        onclick="flipNext()"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polyline points="15 14 20 9 15 4"></polyline>
          <path d="M4 20v-7a4 4 0 0 1 4-4h12"></path>
        </svg>
      </button>

      ${
        !isPro
          ? `<!-- Free Starter Watermark Badge (Pro users get 100% white-label) -->
      <a
        href="https://tabrej6.gumroad.com/l/3d-flipbook-pro"
        target="_blank"
        rel="noopener noreferrer"
        id="badge-watermark"
        style="position:fixed;top:20px;left:24px;z-index:9999;background:rgba(15,23,42,0.88);backdrop-filter:blur(8px);border:1px solid rgba(16,185,129,0.35);padding:6px 14px;border-radius:9999px;display:flex;align-items:center;gap:6px;color:#ffffff;text-decoration:none;font-size:11px;font-family:system-ui,-apple-system,sans-serif;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,0.3);transition:transform 0.2s;"
        onmouseover="this.style.transform='scale(1.04)'"
        onmouseout="this.style.transform='scale(1)'"
        title="Created with FlipApp 3D — Get Lifetime Pro"
      >
        <span style="color:#fbbf24;font-size:13px;line-height:1;">⚡</span>
        <span>Created with FlipApp 3D</span>
        <span style="color:#34d399;font-size:10px;padding-left:4px;border-left:1px solid rgba(255,255,255,0.2);">Get Pro</span>
      </a>`
          : book.customBrandLogo || book.customBrandName
          ? `<!-- Pro Custom Brand Logo / Link -->
      <a
        href="${(book.customBrandUrl || '#').replace(/"/g, '&quot;')}"
        ${book.customBrandUrl ? 'target="_blank" rel="noopener noreferrer"' : ''}
        id="badge-custom-brand"
        style="position:fixed;top:20px;left:24px;z-index:9999;background:rgba(255,255,255,0.92);backdrop-filter:blur(8px);border:1px solid rgba(15,23,42,0.12);padding:5px 12px;border-radius:12px;display:flex;align-items:center;gap:8px;color:#0f172a;text-decoration:none;font-size:12px;font-family:system-ui,-apple-system,sans-serif;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,0.12);transition:transform 0.2s;"
        onmouseover="this.style.transform='scale(1.03)'"
        onmouseout="this.style.transform='scale(1)'"
      >
        ${
          book.customBrandLogo
            ? `<img src="${book.customBrandLogo.replace(/"/g, '&quot;')}" alt="Brand" style="height:22px;width:auto;max-width:90px;object-fit:contain;border-radius:4px;display:block;" />`
            : ''
        }
        ${
          book.customBrandName
            ? `<span>${book.customBrandName.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`
            : ''
        }
      </a>`
          : ''
      }
    </div>

    <script>
      ${INLINE_PAGE_FLIP_ENGINE}
      (function () {
        var soundEnabled = ${book.soundEnabled !== false};
        var initialTargetPage = ${initialPage};
        var hasInitializedPage = false;
        var currentPageIndex = 0;
        var totalPagesCount = 0;
        var isAnimating = false;
        var audioCtx = null;
        var toneInput = null;
        var coverToneInput = null;
        var masterCompressor = null;
        var masterGain = null;
        var paperFlipWavBase64 = "${PAPER_FLIP_WAV_BASE64}";
        var coverFlipWavBase64 = "${COVER_FLIP_WAV_BASE64}";
        var paperBuffer = null;
        var paperDecoding = false;
        var coverBuffer = null;
        var coverDecoding = false;
        var pendingFlipPlay = null;
        var pendingCoverPlay = null;
        var activeVoices = [];
        var activeCurl = null;
        var pendingCurlStart = null;
        var CURL_IDLE_MS = 95;
        var MAX_ACTIVE_VOICES = 4;
        var MIN_RETRIGGER_MS = 140;
        var lastTriggerMs = 0;
        var lastFlipTime = 0;
        var pageFlipInstance = null;
        var currentPageW = 400;
        var currentPageH = 566;
        var lastBuiltPageW = 0;
        var lastBuiltPageH = 0;
        var lastBuiltMobile = null;
        var lastViewportW = 0;
        var lastViewportH = 0;
        var lastIsFull = false;

        var bookProject = ${bookJson};
        var theme = ${JSON.stringify(theme)};

        function base64ToArrayBuffer(b64) {
          var binary = atob(b64);
          var len = binary.length;
          var bytes = new Uint8Array(len);
          for (var i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          return bytes.buffer;
        }

        function ensureAudioGraph() {
          if (!audioCtx) {
            var AudioContextClass =
              window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) audioCtx = new AudioContextClass();
          }
          if (!audioCtx) return null;
          if (audioCtx.state === "suspended") {
            try {
              audioCtx.resume();
            } catch (e) {}
          }
          if (!masterGain || !masterCompressor || !toneInput) {
            var t = audioCtx.currentTime;

            var hpFilter = audioCtx.createBiquadFilter();
            hpFilter.type = "highpass";
            hpFilter.frequency.setValueAtTime(350, t);
            hpFilter.Q.setValueAtTime(0.6, t);

            var crispFilter = audioCtx.createBiquadFilter();
            crispFilter.type = "peaking";
            crispFilter.frequency.setValueAtTime(3000, t);
            crispFilter.Q.setValueAtTime(0.9, t);
            crispFilter.gain.setValueAtTime(0, t);

            var airShelf = audioCtx.createBiquadFilter();
            airShelf.type = "highshelf";
            airShelf.frequency.setValueAtTime(5200, t);
            airShelf.gain.setValueAtTime(-3.0, t);

            var softCap = audioCtx.createBiquadFilter();
            softCap.type = "lowpass";
            softCap.frequency.setValueAtTime(6400, t);
            softCap.Q.setValueAtTime(0.65, t);

            masterCompressor = audioCtx.createDynamicsCompressor();
            masterCompressor.threshold.setValueAtTime(-18, t);
            masterCompressor.knee.setValueAtTime(18, t);
            masterCompressor.ratio.setValueAtTime(2.5, t);
            masterCompressor.attack.setValueAtTime(0.002, t);
            masterCompressor.release.setValueAtTime(0.09, t);

            masterGain = audioCtx.createGain();
            masterGain.gain.setValueAtTime(0.13, t);

            hpFilter.connect(crispFilter);
            crispFilter.connect(airShelf);
            airShelf.connect(softCap);
            softCap.connect(masterCompressor);
            masterCompressor.connect(masterGain);
            masterGain.connect(audioCtx.destination);
            toneInput = hpFilter;

            var coverHp = audioCtx.createBiquadFilter();
            coverHp.type = "highpass";
            coverHp.frequency.setValueAtTime(160, t);
            coverHp.Q.setValueAtTime(0.6, t);

            var coverPresence = audioCtx.createBiquadFilter();
            coverPresence.type = "peaking";
            coverPresence.frequency.setValueAtTime(2500, t);
            coverPresence.Q.setValueAtTime(0.9, t);
            coverPresence.gain.setValueAtTime(0, t);

            var coverLp = audioCtx.createBiquadFilter();
            coverLp.type = "lowpass";
            coverLp.frequency.setValueAtTime(6200, t);
            coverLp.Q.setValueAtTime(0.65, t);

            coverHp.connect(coverPresence);
            coverPresence.connect(coverLp);
            coverLp.connect(masterCompressor);
            coverToneInput = coverHp;
          }
          if (!paperBuffer && !paperDecoding) {
            paperDecoding = true;
            try {
              var ab = base64ToArrayBuffer(paperFlipWavBase64);
              var onDecoded = function (decoded) {
                paperBuffer = decoded;
                paperDecoding = false;
                if (pendingCurlStart && !activeCurl) {
                  var pc = pendingCurlStart;
                  pendingCurlStart = null;
                  mountCurlVoice(pc.dir);
                  if (pc.vel > 0.02) {
                    updateCurlSound(pc.prog, pc.vel, pc.dir);
                  }
                }
                if (pendingFlipPlay) {
                  var p = pendingFlipPlay;
                  pendingFlipPlay = null;
                  playBufferSegment(decoded, toneInput || masterCompressor, 0, decoded.duration, p.vol, p.rate, p.dir);
                }
              };
              var onDecodeErr = function () {
                paperDecoding = false;
                pendingFlipPlay = null;
                pendingCurlStart = null;
              };
              var res = audioCtx.decodeAudioData(ab, onDecoded, onDecodeErr);
              if (res && typeof res.then === "function") {
                res.then(onDecoded)["catch"](onDecodeErr);
              }
            } catch (e) {
              paperDecoding = false;
              pendingCurlStart = null;
            }
          }
          if (!coverBuffer && !coverDecoding) {
            coverDecoding = true;
            try {
              var cab = base64ToArrayBuffer(coverFlipWavBase64);
              var onCoverDecoded = function (decoded) {
                coverBuffer = decoded;
                coverDecoding = false;
                if (pendingCoverPlay) {
                  var cp = pendingCoverPlay;
                  pendingCoverPlay = null;
                  playBufferSegment(decoded, coverToneInput || masterCompressor, 0, decoded.duration, cp.vol, cp.rate, cp.dir);
                }
              };
              var onCoverErr = function () {
                coverDecoding = false;
                pendingCoverPlay = null;
              };
              var cres = audioCtx.decodeAudioData(cab, onCoverDecoded, onCoverErr);
              if (cres && typeof cres.then === "function") {
                cres.then(onCoverDecoded)["catch"](onCoverErr);
              }
            } catch (e) {
              coverDecoding = false;
            }
          }
          return audioCtx;
        }

        function warmUpAudio() {
          if (!soundEnabled) return;
          try {
            ensureAudioGraph();
          } catch (e) {}
        }

        function panForDir(dir) {
          if (dir === "forward") return { start: 0.28, end: -0.22 };
          if (dir === "backward") return { start: -0.28, end: 0.22 };
          return { start: 0.08, end: -0.08 };
        }

        function clearCurlIdleTimer(voice) {
          if (voice && voice.idleTimer !== null) {
            clearTimeout(voice.idleTimer);
            voice.idleTimer = null;
          }
        }

        function disposeCurlVoice(voice, fadeSec) {
          if (!voice) return;
          voice.active = false;
          clearCurlIdleTimer(voice);
          if (!audioCtx) return;
          var now = audioCtx.currentTime;
          try {
            voice.gain.gain.cancelScheduledValues(now);
            voice.gain.gain.setTargetAtTime(0.0001, now, fadeSec);
            voice.src.stop(now + Math.max(0.08, fadeSec * 4));
          } catch (e) {}
          voice.src.onended = function () {
            try {
              voice.src.disconnect();
              voice.filter.disconnect();
              voice.gain.disconnect();
              if (voice.panner) voice.panner.disconnect();
            } catch (e) {}
          };
        }

        function mountCurlVoice(dir) {
          var ctx = ensureAudioGraph();
          var dest = toneInput || masterCompressor;
          if (!ctx || !dest || !paperBuffer) return null;
          if (activeCurl) {
            disposeCurlVoice(activeCurl, 0.03);
            activeCurl = null;
          }
          var dur = paperBuffer.duration;
          var loopStart = Math.min(0.06, dur * 0.14);
          var loopEnd = Math.max(loopStart + 0.14, dur * 0.86);

          var src = ctx.createBufferSource();
          src.buffer = paperBuffer;
          src.loop = true;
          src.loopStart = loopStart;
          src.loopEnd = Math.min(dur, loopEnd);
          src.playbackRate.setValueAtTime(0.56, ctx.currentTime);

          var filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(1600, ctx.currentTime);
          filter.Q.setValueAtTime(0.65, ctx.currentTime);

          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);

          var panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
          var panRange = panForDir(dir);
          if (panner) {
            panner.pan.setValueAtTime(panRange.start, ctx.currentTime);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(panner);
            panner.connect(dest);
          } else {
            src.connect(filter);
            filter.connect(gain);
            gain.connect(dest);
          }
          try {
            src.start(ctx.currentTime, loopStart);
          } catch (e) {
            return null;
          }
          activeCurl = {
            src: src,
            filter: filter,
            gain: gain,
            panner: panner,
            active: true,
            smoothedVel: 0,
            dir: dir || "neutral",
            idleTimer: null,
          };
          return activeCurl;
        }

        function startCurlSound(dir) {
          if (!soundEnabled) return;
          try {
            var ctx = ensureAudioGraph();
            if (!ctx) return;
            if (paperBuffer) {
              mountCurlVoice(dir || "neutral");
              pendingCurlStart = null;
            } else {
              pendingCurlStart = { dir: dir || "neutral", prog: 0, vel: 0 };
            }
          } catch (e) {}
        }

        function updateCurlSound(progress, velocity, dir) {
          if (!soundEnabled) return;
          try {
            var clampedProg = Math.max(0, Math.min(1, progress || 0));
            var safeVel = Math.max(0, isFinite(velocity) ? velocity : 0);
            if (!activeCurl) {
              if (pendingCurlStart) {
                pendingCurlStart.prog = clampedProg;
                pendingCurlStart.vel = safeVel;
                if (dir) pendingCurlStart.dir = dir;
              }
              return;
            }
            if (!activeCurl.active || !audioCtx) return;
            var voice = activeCurl;
            if (dir && dir !== "neutral") voice.dir = dir;

            var normVel = Math.min(1.4, safeVel * 0.55);
            voice.smoothedVel = voice.smoothedVel * 0.58 + normVel * 0.42;

            var now = audioCtx.currentTime;
            if (voice.smoothedVel > 0.025) {
              var speed01 = Math.min(1, voice.smoothedVel / 1.15);
              var targetRate = 0.52 + speed01 * 0.64;
              var targetCutoff = 1150 + speed01 * 3400;
              var arcBoost = 0.8 + 0.35 * Math.sin(clampedProg * Math.PI);
              var targetGain = Math.min(0.52, (0.08 + speed01 * 0.38) * arcBoost);

              voice.src.playbackRate.setTargetAtTime(targetRate, now, 0.045);
              voice.filter.frequency.setTargetAtTime(targetCutoff, now, 0.05);
              voice.gain.gain.setTargetAtTime(targetGain, now, 0.032);
            } else {
              voice.gain.gain.setTargetAtTime(0.0001, now, 0.055);
            }

            if (voice.panner) {
              var panRange = panForDir(voice.dir);
              var panVal = panRange.start + (panRange.end - panRange.start) * clampedProg;
              voice.panner.pan.setTargetAtTime(panVal, now, 0.04);
            }

            clearCurlIdleTimer(voice);
            voice.idleTimer = setTimeout(function () {
              if (activeCurl === voice && voice.active && audioCtx) {
                voice.smoothedVel = 0;
                try {
                  voice.gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.055);
                } catch (e) {}
              }
              voice.idleTimer = null;
            }, CURL_IDLE_MS);
          } catch (e) {}
        }

        function stopCurlSound(completed) {
          pendingCurlStart = null;
          if (!activeCurl) return;
          var voice = activeCurl;
          activeCurl = null;
          disposeCurlVoice(voice, completed ? 0.075 : 0.045);
        }

        function playBufferSegment(buf, destNode, offset, duration, volume, rate, dir) {
          var ctx = ensureAudioGraph();
          if (!ctx || !destNode || !buf) return;
          var now = ctx.currentTime;
          for (var i = activeVoices.length - 1; i >= 0; i--) {
            if (activeVoices[i].stopAt <= now) {
              activeVoices.splice(i, 1);
            }
          }
          while (activeVoices.length >= MAX_ACTIVE_VOICES) {
            var oldest = activeVoices.shift();
            if (oldest) oldest.fadeOut(now);
          }
          var safeOffset = Math.max(0, Math.min(buf.duration - 0.05, offset));
          var safeDur = Math.max(0.05, Math.min(buf.duration - safeOffset, duration));
          var playDur = safeDur / Math.max(0.5, rate);

          var src = ctx.createBufferSource();
          src.buffer = buf;
          src.playbackRate.setValueAtTime(rate, now);

          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.018, Math.max(0.01, playDur * 0.1)));
          gain.gain.setValueAtTime(volume, now + Math.max(0.03, playDur - 0.05));
          gain.gain.exponentialRampToValueAtTime(0.0001, now + playDur + 0.012);

          var panRange = panForDir(dir);
          var panner = null;
          if (typeof ctx.createStereoPanner === "function") {
            panner = ctx.createStereoPanner();
            panner.pan.setValueAtTime(panRange.start, now);
            panner.pan.linearRampToValueAtTime(panRange.end, now + playDur);
            src.connect(gain);
            gain.connect(panner);
            panner.connect(destNode);
          } else {
            src.connect(gain);
            gain.connect(destNode);
          }

          var stopAt = now + playDur + 0.025;
          var voiceHandle = {
            stopAt: stopAt,
            fadeOut: function (tNow) {
              try {
                gain.gain.cancelScheduledValues(tNow);
                gain.gain.setTargetAtTime(0.0001, tNow, 0.012);
                src.stop(tNow + 0.045);
              } catch (e) {}
            }
          };
          activeVoices.push(voiceHandle);

          src.start(now, safeOffset, safeDur);
          src.stop(stopAt);
          src.onended = function () {
            var idx = activeVoices.indexOf(voiceHandle);
            if (idx !== -1) activeVoices.splice(idx, 1);
            try {
              src.disconnect();
              gain.disconnect();
              if (panner) panner.disconnect();
            } catch (e) {}
          };
        }

        // Real recorded paper flip sound (unhurried natural base speed + velocity scaling)
        function playPageTurnSound(speedScale, direction) {
          if (!soundEnabled) return;
          try {
            var perfNow = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (perfNow - lastTriggerMs < MIN_RETRIGGER_MS) return;

            var isRapid = perfNow - lastTriggerMs < 260;
            lastTriggerMs = perfNow;

            var ctx = ensureAudioGraph();
            if (!ctx) return;

            var safeScale = typeof speedScale === "number" && speedScale > 0 ? speedScale : 1;
            var baseRate = isRapid
              ? Math.min(1.02, Math.max(0.76, 0.78 * safeScale))
              : Math.min(0.98, Math.max(0.58, 0.72 * safeScale));
            var jitter = 0.97 + Math.random() * 0.06;
            var rate = baseRate * jitter;
            var vol = isRapid ? 0.56 : 0.72;
            var dir = direction || "neutral";

            if (paperBuffer) {
              playBufferSegment(paperBuffer, toneInput || masterCompressor, 0, paperBuffer.duration, vol, rate, dir);
            } else {
              pendingFlipPlay = { vol: vol, rate: rate, dir: dir };
            }
          } catch (err) {}
        }

        function playCoverFlipSound(direction, speedScale) {
          if (!soundEnabled) return;
          try {
            var perfNow = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (perfNow - lastTriggerMs < MIN_RETRIGGER_MS) return;
            lastTriggerMs = perfNow;

            var ctx = ensureAudioGraph();
            if (!ctx) return;

            var safeScale = typeof speedScale === "number" && speedScale > 0 ? speedScale : 1;
            var baseRate = Math.min(0.96, Math.max(0.66, 0.78 * safeScale));
            var rate = baseRate * (0.97 + Math.random() * 0.06);
            var vol = 0.84;
            var dir = direction || "neutral";

            if (coverBuffer) {
              playBufferSegment(coverBuffer, coverToneInput || masterCompressor, 0, coverBuffer.duration, vol, rate, dir);
            } else {
              pendingCoverPlay = { vol: vol, rate: rate, dir: dir };
            }
          } catch (err) {}
        }

        // SVG Icon Provider
        function getIconSVG(name) {
          switch (name) {
            case "grid":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect width="7" height="7" x="3" y="3" rx="1.5"></rect><rect width="7" height="7" x="14" y="3" rx="1.5"></rect><rect width="7" height="7" x="14" y="14" rx="1.5"></rect><rect width="7" height="7" x="3" y="14" rx="1.5"></rect></svg>';
            case "link":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
            case "eye":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
            case "book":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path><path d="M6 6h10M6 10h10"></path></svg>';
            case "edit":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 5 4 4"></path></svg>';
            case "play":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>';
            case "lock":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';
            case "shield":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path></svg>';
            case "settings":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
            case "share":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>';
            case "code":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>';
            case "cloud":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"></path></svg>';
            case "chart":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 3v18h18"></path><path d="m19 9-5 5-4-4-3 3"></path></svg>';
            case "user":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8" r="5"></circle><path d="M20 21a8 8 0 0 0-16 0"></path></svg>';
            case "check":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            case "star":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
            case "sparkle":
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"></path></svg>';
            default:
              return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
          }
        }

        // Render Page Faces
        function buildFaceHTML(faceData, sideClass, pageIndex) {
          var rawHtml = buildFaceRawHTML(faceData, sideClass, pageIndex);
          if (
            !faceData ||
            faceData.template === "cover-front" ||
            faceData.template === "cover-back" ||
            faceData.template === "ultra-magazine" ||
            faceData.ultra
          ) {
            return rawHtml;
          }
          var isLeftPage = (pageIndex || 1) % 2 === 0;
          var circleOverlay = isLeftPage
            ? "<div style='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5;'><div style='position:absolute;width:56%;aspect-ratio:1/1;top:-16%;right:10%;border-radius:50%;border:1px solid rgba(15,23,42,0.25);pointer-events:none;'></div></div>"
            : "<div style='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5;'><div style='position:absolute;width:58%;aspect-ratio:1/1;bottom:-18%;right:-12%;border-radius:50%;border:1px solid rgba(15,23,42,0.25);pointer-events:none;'></div></div>";
          return rawHtml.replace(
            "<div class='page-content-wrapper'",
            circleOverlay + "<div class='page-content-wrapper'"
          );
        }

        function buildFaceRawHTML(faceData, sideClass, pageIndex) {
          if (!faceData) {
            return (
              "<div class='leaf-face " +
              sideClass +
              "'><div class='page-content-wrapper'></div></div>"
            );
          }

          // Render Block-based pages for exported standalone HTML
          function renderBlocksToHTML(blocks, sideClass, pIndex, hTag) {
            var bHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            bHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (hTag || bookProject.title) + "</span><span>Page " + (pIndex !== undefined ? pIndex : "") + "</span></div>";
            bHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(9px*var(--page-scale));'>";

            blocks.forEach(function(b) {
              if (b.type === 'chapter-header') {
                bHtml += "<div style='text-align:" + (b.align || 'center') + ";border-bottom:2px solid var(--accent-green);padding-bottom:calc(6px*var(--page-scale));margin-bottom:calc(4px*var(--page-scale));'>";
                if (b.chapterNumber) bHtml += "<div style='font-size:calc(10px*var(--page-scale));font-weight:800;letter-spacing:2px;color:var(--accent-green);text-transform:uppercase;margin-bottom:2px;'>" + b.chapterNumber + "</div>";
                if (b.title) bHtml += "<h2 style='font-size:calc(22px*var(--page-scale));font-weight:800;color:#0b241c;letter-spacing:-0.5px;line-height:1.15;margin:0 0 2px 0;'>" + b.title + "</h2>";
                if (b.tag) bHtml += "<span style='font-size:calc(9.5px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:#799185;text-transform:uppercase;'>" + b.tag + "</span>";
                bHtml += "</div>";
              } else if (b.type === 'heading-1') {
                bHtml += "<h1 style='font-size:calc(24px*var(--page-scale));font-weight:800;color:#0b241c;line-height:1.15;letter-spacing:-0.5px;margin:0;text-align:" + (b.align || 'left') + ";'>" + (b.title || '') + "</h1>";
              } else if (b.type === 'heading-2') {
                bHtml += "<h2 style='font-size:calc(18px*var(--page-scale));font-weight:800;color:#0b241c;line-height:1.2;margin:0;text-align:" + (b.align || 'left') + ";'>" + (b.title || '') + "</h2>";
              } else if (b.type === 'heading-3') {
                bHtml += "<h3 style='font-size:calc(14px*var(--page-scale));font-weight:700;color:#183b2e;margin:0;text-align:" + (b.align || 'left') + ";'>" + (b.title || '') + "</h3>";
              } else if (b.type === 'subtitle') {
                bHtml += "<p style='font-size:calc(12px*var(--page-scale));font-style:italic;color:#5a6e66;margin:0;line-height:1.45;text-align:" + (b.align || 'left') + ";'>" + (b.subtitle || '') + "</p>";
              } else if (b.type === 'paragraph') {
                bHtml += "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.6;color:#33443e;margin:0;text-align:" + (b.align || 'left') + ";'>" + (b.paragraph1 || '') + "</p>";
              } else if (b.type === 'dropcap-paragraph') {
                var pText = b.paragraph1 || '';
                if (pText.length > 1) {
                  bHtml += "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.6;color:#33443e;margin:0;'><span class='drop-cap-letter'>" + pText[0] + "</span>" + pText.slice(1) + "</p>";
                } else {
                  bHtml += "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.6;color:#33443e;margin:0;'>" + pText + "</p>";
                }
              } else if (b.type === 'two-column-text') {
                bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(12px*var(--page-scale));font-size:calc(10.5px*var(--page-scale));line-height:1.55;color:#3b4e46;'>";
                bHtml += "<div>" + (b.paragraph1 || '') + "</div><div>" + (b.paragraph2 || '') + "</div></div>";
              } else if (b.type === 'quote-block') {
                bHtml += "<blockquote class='editorial-blockquote' style='margin:0;'>“" + (b.quoteText || '') + "”";
                if (b.quoteAuthor) {
                  bHtml += "<cite class='editorial-cite'>— " + b.quoteAuthor + (b.quoteRole ? ", " + b.quoteRole : "") + "</cite>";
                }
                bHtml += "</blockquote>";
              } else if (b.type === 'grid-cards') {
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(13px*var(--page-scale));font-weight:800;color:#0b241c;margin-bottom:calc(6px*var(--page-scale));'>" + b.title + "</div>";
                bHtml += "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:calc(7px*var(--page-scale));'>";
                (b.items || []).forEach(function(card) {
                  bHtml += "<div style='background:#f7faf8;border:1px solid #e1ece5;border-radius:6px;padding:calc(7px*var(--page-scale));'>";
                  if (card.tag) bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-weight:800;color:var(--accent-green);letter-spacing:1px;text-transform:uppercase;'>" + card.tag + "</div>";
                  bHtml += "<div style='font-size:calc(11px*var(--page-scale));font-weight:700;color:#0c2b20;'>" + card.title + "</div>";
                  if (card.description) bHtml += "<div style='font-size:calc(9.5px*var(--page-scale));color:#556b61;line-height:1.35;margin-top:2px;'>" + card.description + "</div>";
                  if (card.highlight) bHtml += "<div style='font-size:calc(10.5px*var(--page-scale));font-weight:800;color:var(--accent-green);margin-top:3px;'>" + card.highlight + "</div>";
                  bHtml += "</div>";
                });
                bHtml += "</div></div>";
              } else if (b.type === 'feature-cards') {
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(13px*var(--page-scale));font-weight:800;color:#0b241c;margin-bottom:calc(6px*var(--page-scale));'>" + b.title + "</div>";
                bHtml += "<div style='display:flex;flex-direction:column;gap:calc(6px*var(--page-scale));'>";
                (b.items || []).forEach(function(item) {
                  bHtml += "<div style='display:flex;align-items:flex-start;gap:calc(8px*var(--page-scale));padding:calc(6px*var(--page-scale)) calc(8px*var(--page-scale));border-radius:6px;background:#f9fbf9;border:1px solid #e4ece7;'>";
                  bHtml += "<div style='width:6px;height:6px;border-radius:50%;background:var(--accent-green);margin-top:5px;'></div>";
                  bHtml += "<div style='flex:1;'><div style='font-size:calc(11.5px*var(--page-scale));font-weight:700;color:#0c2b20;'>" + item.title + "</div>";
                  if (item.description) bHtml += "<div style='font-size:calc(10px*var(--page-scale));color:#556b61;line-height:1.35;'>" + item.description + "</div>";
                  bHtml += "</div></div>";
                });
                bHtml += "</div></div>";
              } else if (b.type === 'checklist-block') {
                bHtml += "<div style='display:flex;flex-direction:column;gap:calc(5px*var(--page-scale));'>";
                (b.items || []).forEach(function(item) {
                  bHtml += "<div style='display:flex;align-items:center;gap:calc(8px*var(--page-scale));font-size:calc(11px*var(--page-scale));color:#253c33;'>";
                  bHtml += "<span style='color:var(--accent-green);font-weight:bold;'>✓</span><span>" + (item.title || '') + "</span></div>";
                });
                bHtml += "</div>";
              } else if (b.type === 'numbered-steps') {
                bHtml += "<div style='display:flex;flex-direction:column;gap:calc(6px*var(--page-scale));'>";
                (b.items || []).forEach(function(step, sIdx) {
                  bHtml += "<div style='display:flex;align-items:flex-start;gap:calc(8px*var(--page-scale));padding:calc(6px*var(--page-scale));border-radius:6px;background:#f8faf8;border:1px solid #e2ebe6;'>";
                  bHtml += "<div style='width:calc(18px*var(--page-scale));height:calc(18px*var(--page-scale));border-radius:50%;background:var(--accent-green);color:#fff;font-size:calc(9.5px*var(--page-scale));font-weight:bold;display:flex;align-items:center;justify-content:center;'>" + (sIdx + 1) + "</div>";
                  bHtml += "<div style='flex:1;'><div style='font-size:calc(11px*var(--page-scale));font-weight:700;color:#0c2b20;'>" + step.title + "</div>";
                  if (step.description) bHtml += "<div style='font-size:calc(9.5px*var(--page-scale));color:#5a6e66;'>" + step.description + "</div>";
                  bHtml += "</div></div>";
                });
                bHtml += "</div>";
              } else if (b.type === 'table-specs') {
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(12px*var(--page-scale));font-weight:800;color:#0b241c;margin-bottom:calc(4px*var(--page-scale));'>" + b.title + "</div>";
                bHtml += "<div style='border:1px solid #e1ece5;border-radius:6px;overflow:hidden;'>";
                (b.items || []).forEach(function(row, rIdx) {
                  bHtml += "<div style='display:flex;justify-content:space-between;padding:calc(5px*var(--page-scale)) calc(8px*var(--page-scale));font-size:calc(10.5px*var(--page-scale));background:" + (rIdx % 2 === 0 ? '#ffffff' : '#f8faf9') + ";border-bottom:1px solid #eef3f0;'>";
                  bHtml += "<span style='font-weight:700;color:#17382d;'>" + row.title + "</span><span style='color:#556b61;'>" + row.description + "</span></div>";
                });
                bHtml += "</div></div>";
              } else if (b.type === 'image-block') {
                if (b.imageUrl) {
                  var align = b.imageAlign || 'center';
                  var size = b.imageSize || 'full';
                  var widthVal = size === 'small' ? '33%' : size === 'medium' ? '50%' : size === 'large' ? '75%' : '100%';
                  var marginStyle = align === 'left' ? 'margin:0 auto 0 0;' : align === 'right' ? 'margin:0 0 0 auto;' : 'margin:0 auto;';
                  var floatStyle = b.imageFloat === 'left' ? 'float:left;margin-right:12px;margin-bottom:8px;max-width:50%;' : b.imageFloat === 'right' ? 'float:right;margin-left:12px;margin-bottom:8px;max-width:50%;' : '';
                  var fitMode = b.imageFit || 'contain';
                  var heightStyle = b.imageHeight && b.imageHeight !== 'auto' ? 'height:' + b.imageHeight + ';' : 'height:auto;max-height:calc(260px*var(--page-scale));';

                  bHtml += "<div style='width:100%;box-sizing:border-box;margin:calc(4px*var(--page-scale)) 0;" + floatStyle + "'>";
                  bHtml += "<div style='width:" + widthVal + ";" + marginStyle + "border-radius:6px;overflow:hidden;border:1px solid #d4dfd9;'>";
                  bHtml += "<img src='" + b.imageUrl + "' alt='Exhibit' style='width:100%;" + heightStyle + "object-fit:" + fitMode + ";display:block;' />";
                  if (b.imageCaption) bHtml += "<div style='font-size:calc(9px*var(--page-scale));font-style:italic;color:#6d8279;padding:2px 4px;text-align:center;background:rgba(0,0,0,0.02);'>" + b.imageCaption + "</div>";
                  bHtml += "</div></div>";
                }
              } else if (b.type === 'image-full-fit') {
                if (b.imageUrl) {
                  var vAlign = b.imageVerticalAlign || 'middle';
                  var hAlign = b.imageAlign || 'center';
                  var size = b.imageSize || 'full';
                  var widthVal = size === 'small' ? '45%' : size === 'medium' ? '65%' : size === 'large' ? '85%' : '98%';
                  var vJustify = vAlign === 'top' ? 'flex-start' : vAlign === 'bottom' ? 'flex-end' : 'center';
                  var hJustify = hAlign === 'left' ? 'flex-start' : hAlign === 'right' ? 'flex-end' : 'center';
                  var fitMode = b.imageFit || 'contain';

                  bHtml += "<div style='width:100%;height:100%;display:flex;flex-direction:column;align-items:" + hJustify + ";justify-content:" + vJustify + ";padding:1%;box-sizing:border-box;'>";
                  bHtml += "<div style='position:relative;display:flex;align-items:center;justify-content:center;width:" + widthVal + ";max-height:98%;border-radius:8px;overflow:hidden;border:1px solid rgba(0,0,0,0.1);box-shadow:0 2px 8px rgba(0,0,0,0.06);'>";
                  bHtml += "<img src='" + b.imageUrl + "' alt='Full Frame' style='max-width:100%;max-height:98%;width:auto;height:auto;object-fit:" + fitMode + ";display:block;border-radius:8px;' />";
                  bHtml += "</div>";
                  if (b.imageCaption) bHtml += "<div style='font-size:calc(9px*var(--page-scale));font-style:italic;color:#6d8279;margin-top:3px;text-align:center;'>" + b.imageCaption + "</div>";
                  bHtml += "</div>";
                }
              } else if (b.type === 'image-text-split') {
                bHtml += "<div style='display:grid;grid-template-columns:1fr 1.2fr;gap:calc(10px*var(--page-scale));align-items:center;'>";
                if (b.imageUrl) {
                  bHtml += "<div><img src='" + b.imageUrl + "' alt='Visual' style='width:100%;height:auto;max-height:calc(130px*var(--page-scale));object-fit:contain;border-radius:6px;border:1px solid #d4dfd9;display:block;' /></div>";
                }
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(12px*var(--page-scale));font-weight:800;color:#0b241c;margin-bottom:2px;'>" + b.title + "</div>";
                if (b.paragraph1) bHtml += "<p style='font-size:calc(10px*var(--page-scale));line-height:1.45;color:#3f544c;margin:0;'>" + b.paragraph1 + "</p>";
                bHtml += "</div></div>";
              } else if (b.type === 'author-card') {
                bHtml += "<div style='display:flex;align-items:center;gap:calc(10px*var(--page-scale));padding:calc(8px*var(--page-scale));border-radius:8px;background:#f6f9f7;border:1px solid #e0eae4;'>";
                if (b.authorAvatarUrl) {
                  bHtml += "<img src='" + b.authorAvatarUrl + "' alt='Avatar' style='width:calc(42px*var(--page-scale));height:calc(42px*var(--page-scale));border-radius:50%;object-fit:cover;border:2px solid var(--accent-green);' />";
                }
                bHtml += "<div style='flex:1;'><div style='font-size:calc(12px*var(--page-scale));font-weight:800;color:#0b241c;'>" + (b.authorName || '') + "</div>";
                if (b.authorBio) bHtml += "<div style='font-size:calc(9.5px*var(--page-scale));color:#556b61;line-height:1.35;'>" + b.authorBio + "</div>";
                if (b.authorSocials) bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-weight:700;color:var(--accent-green);margin-top:2px;'>" + b.authorSocials + "</div>";
                bHtml += "</div></div>";
              } else if (b.type === 'callout-box') {
                bHtml += "<div style='padding:calc(8px*var(--page-scale)) calc(10px*var(--page-scale));border-radius:6px;background:rgba(18,74,54,0.06);border-left:3px solid var(--accent-green);'>";
                if (b.title) bHtml += "<div style='font-size:calc(10px*var(--page-scale));font-weight:800;color:var(--accent-green);letter-spacing:1px;text-transform:uppercase;margin-bottom:2px;'>" + b.title + "</div>";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(10.5px*var(--page-scale));color:#284237;line-height:1.45;'>" + b.paragraph1 + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'button-cta') {
                var ctaLabel = b.buttonLabel || b.buttonText || 'Learn More';
                if (b.buttonTargetPage && b.buttonTargetPage > 0) {
                  bHtml += "<div style='text-align:" + (b.align || 'center') + ";padding:calc(4px*var(--page-scale)) 0;'><button type='button' data-book-page='" + b.buttonTargetPage + "' style='display:inline-block;padding:calc(6px*var(--page-scale)) calc(14px*var(--page-scale));border-radius:2px;border:0;background:var(--accent-green);color:#ffffff;font-size:calc(10.5px*var(--page-scale));font-weight:600;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.15);'>" + ctaLabel + " →</button></div>";
                } else {
                  var ctaHref = b.buttonLink || b.buttonUrl || '#';
                  bHtml += "<div style='text-align:" + (b.align || 'center') + ";padding:calc(4px*var(--page-scale)) 0;'><a href='" + ctaHref + "' target='_blank' rel='noopener noreferrer' data-book-link='" + ctaHref + "' style='display:inline-block;padding:calc(6px*var(--page-scale)) calc(14px*var(--page-scale));border-radius:2px;background:var(--accent-green);color:#ffffff;font-size:calc(10.5px*var(--page-scale));font-weight:600;text-decoration:none;box-shadow:0 2px 6px rgba(0,0,0,0.15);'>" + ctaLabel + " →</a></div>";
                }
              } else if (b.type === 'divider-ornament') {
                bHtml += "<div style='display:flex;align-items:center;justify-content:center;gap:8px;opacity:0.4;margin:calc(4px*var(--page-scale)) 0;'><div style='height:1px;width:30px;background:var(--accent-green);'></div><span style='font-size:10px;color:var(--accent-green);'>✦</span><div style='height:1px;width:30px;background:var(--accent-green);'></div></div>";
              } else if (b.type === 'barcode-imprint') {
                bHtml += "<div style='text-align:center;padding:calc(6px*var(--page-scale));background:#ffffff;border:1px solid #e1ece5;border-radius:6px;margin:0 auto;width:calc(130px*var(--page-scale));'>";
                bHtml += "<div class='barcode-lines' style='width:100%;height:calc(22px*var(--page-scale));background:repeating-linear-gradient(to right,#000 0,#000 2px,#fff 2px,#fff 4px);'></div>";
                bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-family:monospace;margin-top:2px;'>" + (b.isbn || 'ISBN 978-0-123456-78-9') + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'menu-course-item') {
                bHtml += "<div style='padding:calc(6px*var(--page-scale)) 0;border-bottom:1px solid rgba(0,0,0,0.06);'>";
                if (b.courseCategory) bHtml += "<span style='font-size:calc(8.5px*var(--page-scale));font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:var(--accent-green);display:inline-block;margin-bottom:2px;'>" + b.courseCategory + "</span>";
                bHtml += "<div style='display:flex;align-items:baseline;justify-content:space-between;gap:6px;'>";
                bHtml += "<span style='font-size:calc(12px*var(--page-scale));font-weight:800;'>" + (b.title || '') + "</span>";
                bHtml += "<span style='flex:1;border-bottom:1px dotted var(--accent-green);opacity:0.4;margin:0 6px;'></span>";
                bHtml += "<span style='font-size:calc(12px*var(--page-scale));font-family:monospace;font-weight:800;color:var(--accent-green);'>" + (b.price || '') + "</span>";
                bHtml += "</div>";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(10px*var(--page-scale));font-style:italic;opacity:0.8;margin-top:2px;'>" + b.paragraph1 + "</div>";
                if (b.sommelierNote) bHtml += "<div style='font-size:calc(9px*var(--page-scale));color:var(--accent-green);font-weight:600;margin-top:3px;'>🍷 " + b.sommelierNote + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'recipe-step-card') {
                bHtml += "<div style='padding:calc(8px*var(--page-scale));border-radius:8px;border:1px solid rgba(0,0,0,0.12);background:rgba(0,0,0,0.02);'>";
                bHtml += "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(0,0,0,0.08);padding-bottom:4px;margin-bottom:6px;'>";
                bHtml += "<span style='font-size:calc(11.5px*var(--page-scale));font-weight:800;color:var(--accent-green);'>🍳 " + (b.title || '') + "</span>";
                bHtml += "<span style='font-size:calc(9px*var(--page-scale));font-family:monospace;opacity:0.75;'>" + (b.prepTime ? "Prep: " + b.prepTime + " " : "") + (b.cookTime ? "| Cook: " + b.cookTime : "") + "</span>";
                bHtml += "</div>";
                if (b.ingredients && b.ingredients.length) {
                  bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:3px;font-size:calc(9.5px*var(--page-scale));margin-bottom:6px;padding:4px 6px;background:rgba(0,0,0,0.03);border-radius:4px;'>";
                  b.ingredients.forEach(function(ing) { bHtml += "<div>• " + ing + "</div>"; });
                  bHtml += "</div>";
                }
                if (b.paragraph1) bHtml += "<div style='font-size:calc(10.5px*var(--page-scale));line-height:1.45;'>" + b.paragraph1 + "</div>";
                if (b.chefTip) bHtml += "<div style='margin-top:5px;padding:4px 6px;border-radius:4px;background:rgba(245,158,11,0.12);font-size:calc(9.5px*var(--page-scale));'>💡 <strong>Chef’s Secret:</strong> " + b.chefTip + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'product-catalog-grid') {
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(11px*var(--page-scale));font-weight:800;text-transform:uppercase;color:var(--accent-green);margin-bottom:4px;'>" + b.title + "</div>";
                bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(7px*var(--page-scale));'>";
                (b.items || []).forEach(function(item) {
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;border:1px solid rgba(0,0,0,0.1);background:rgba(0,0,0,0.02);'>";
                  if (item.imageUrl) bHtml += "<img src='" + item.imageUrl + "' alt='Product' style='width:100%;height:calc(68px*var(--page-scale));object-fit:cover;border-radius:4px;margin-bottom:4px;display:block;' />";
                  bHtml += "<div style='font-size:calc(8px*var(--page-scale));font-family:monospace;opacity:0.65;'>" + (item.sku || 'COLLECTION') + " • " + (item.status || 'In Stock') + "</div>";
                  bHtml += "<div style='font-size:calc(10.5px*var(--page-scale));font-weight:800;margin-top:1px;'>" + (item.title || '') + "</div>";
                  if (item.description) bHtml += "<div style='font-size:calc(9px*var(--page-scale));opacity:0.75;line-height:1.3;'>" + item.description + "</div>";
                  if (item.price) bHtml += "<div style='font-size:calc(10.5px*var(--page-scale));font-weight:800;color:var(--accent-green);margin-top:3px;'>" + item.price + "</div>";
                  bHtml += "</div>";
                });
                bHtml += "</div></div>";
              } else if (b.type === 'travel-itinerary-step') {
                bHtml += "<div style='padding:calc(8px*var(--page-scale));border-radius:8px;border:1px solid rgba(0,0,0,0.12);background:rgba(0,0,0,0.02);'>";
                bHtml += "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;'>";
                bHtml += "<span style='font-size:calc(9px*var(--page-scale));font-family:monospace;font-weight:800;padding:2px 6px;border-radius:4px;background:var(--accent-green);color:#000;'>📍 " + (b.itineraryTime || 'DAY 01') + "</span>";
                if (b.travelDuration) bHtml += "<span style='font-size:calc(9px*var(--page-scale));opacity:0.7;'>" + b.travelDuration + "</span>";
                bHtml += "</div>";
                bHtml += "<div style='font-size:calc(12px*var(--page-scale));font-weight:800;margin-bottom:4px;'>" + (b.title || '') + "</div>";
                if (b.imageUrl) bHtml += "<img src='" + b.imageUrl + "' alt='Destination' style='width:100%;height:calc(88px*var(--page-scale));object-fit:cover;border-radius:6px;margin-bottom:4px;display:block;' />";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(10px*var(--page-scale));line-height:1.45;'>" + b.paragraph1 + "</div>";
                if (b.travelTips) bHtml += "<div style='margin-top:4px;padding:4px 6px;border-radius:4px;background:rgba(6,182,212,0.1);font-size:calc(9px*var(--page-scale));'>🗺️ <strong>Insider Tip:</strong> " + b.travelTips + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'newspaper-headline-columns') {
                bHtml += "<div style='border-top:2px solid currentColor;border-bottom:1px solid rgba(0,0,0,0.15);padding:calc(6px*var(--page-scale)) 0;'>";
                if (b.newspaperSection) bHtml += "<div style='font-size:calc(8px*var(--page-scale));font-family:monospace;letter-spacing:1.5px;text-transform:uppercase;text-align:center;opacity:0.75;'>" + b.newspaperSection + (b.issueDate ? " • " + b.issueDate : "") + "</div>";
                bHtml += "<div style='font-size:calc(14px*var(--page-scale));font-weight:900;text-transform:uppercase;text-align:center;margin:2px 0;'>" + (b.title || '') + "</div>";
                if (b.byline) bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-style:italic;text-align:center;opacity:0.7;margin-bottom:5px;'>By " + b.byline + (b.dateline ? " — " + b.dateline : "") + "</div>";
                bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(10px*var(--page-scale));font-size:calc(10px*var(--page-scale));line-height:1.5;text-align:justify;'>";
                bHtml += "<div>" + (b.paragraph1 || '') + "</div><div>" + (b.paragraph2 || '') + "</div></div></div>";
              } else if (b.type === 'presentation-pitch-slide') {
                bHtml += "<div style='display:flex;flex-direction:column;gap:calc(6px*var(--page-scale));'>";
                if (b.title) bHtml += "<div style='font-size:calc(12px*var(--page-scale));font-weight:800;text-transform:uppercase;color:var(--accent-green);'>" + b.title + "</div>";
                if (b.problemStatement || b.solutionStatement) {
                  bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(6px*var(--page-scale));font-size:calc(9.5px*var(--page-scale));'>";
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;background:rgba(244,63,94,0.1);border:1px solid rgba(244,63,94,0.3);'><strong>⚠️ Problem:</strong><br/>" + (b.problemStatement || '') + "</div>";
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);'><strong>✨ Solution:</strong><br/>" + (b.solutionStatement || '') + "</div>";
                  bHtml += "</div>";
                }
                if (b.marketSizeTAM || b.marketSizeSAM) {
                  bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(6px*var(--page-scale));text-align:center;'>";
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;border:1px solid rgba(6,182,212,0.35);'><div style='font-size:calc(13px*var(--page-scale));font-weight:900;font-family:monospace;color:var(--accent-green);'>" + (b.marketSizeTAM || '') + "</div><div style='font-size:calc(8px*var(--page-scale));opacity:0.7;'>TOTAL ADDRESSABLE MARKET</div></div>";
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;border:1px solid rgba(6,182,212,0.35);'><div style='font-size:calc(13px*var(--page-scale));font-weight:900;font-family:monospace;color:var(--accent-green);'>" + (b.marketSizeSAM || '') + "</div><div style='font-size:calc(8px*var(--page-scale));opacity:0.7;'>SERVICEABLE MARKET</div></div>";
                  bHtml += "</div>";
                }
                bHtml += "</div>";
              } else if (b.type === 'invitation-rsvp-card') {
                bHtml += "<div style='padding:calc(12px*var(--page-scale));border-radius:10px;border:1px solid var(--accent-green);text-align:center;'>";
                bHtml += "<div style='font-size:calc(12.5px*var(--page-scale));font-style:italic;font-weight:800;color:var(--accent-green);margin-bottom:4px;'>" + (b.title || '') + "</div>";
                if (b.eventDate) bHtml += "<div style='font-size:calc(11px*var(--page-scale));font-weight:700;'>" + b.eventDate + "</div>";
                if (b.eventTime) bHtml += "<div style='font-size:calc(10px*var(--page-scale));opacity:0.85;'>" + b.eventTime + "</div>";
                if (b.eventVenue) bHtml += "<div style='font-size:calc(10px*var(--page-scale));font-style:italic;opacity:0.85;margin-bottom:4px;'>" + b.eventVenue + "</div>";
                if (b.dressCode) bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-family:monospace;text-transform:uppercase;opacity:0.7;'>DRESS CODE: " + b.dressCode + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'handbook-policy-card') {
                bHtml += "<div style='padding:calc(8px*var(--page-scale));border-radius:8px;border:1px solid rgba(0,0,0,0.12);background:rgba(0,0,0,0.02);'>";
                bHtml += "<div style='display:flex;justify-content:space-between;font-size:calc(8.5px*var(--page-scale));font-family:monospace;font-weight:800;color:var(--accent-green);margin-bottom:3px;'><span>" + (b.policyCode || 'POLICY') + "</span><span>✓ " + (b.complianceStatus || 'Mandatory') + "</span></div>";
                bHtml += "<div style='font-size:calc(11.5px*var(--page-scale));font-weight:800;margin-bottom:3px;'>" + (b.title || '') + "</div>";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(10px*var(--page-scale));line-height:1.45;margin-bottom:4px;'>" + b.paragraph1 + "</div>";
                (b.items || []).forEach(function(item) {
                  bHtml += "<div style='font-size:calc(9.5px*var(--page-scale));margin-top:2px;'>✓ <strong>" + item.title + ":</strong> " + item.description + "</div>";
                });
                bHtml += "</div>";
              } else if (b.type === 'code-terminal') {
                bHtml += "<div style='border-radius:8px;overflow:hidden;background:#0d1117;color:#e6edf3;font-family:monospace;padding:calc(8px*var(--page-scale));border:1px solid #30363d;'>";
                bHtml += "<div style='font-size:calc(9px*var(--page-scale));color:#8b949e;margin-bottom:4px;'>$ " + (b.title || 'system --execute') + "</div>";
                bHtml += "<pre style='margin:0;font-size:calc(9.5px*var(--page-scale));color:#79c0ff;white-space:pre-wrap;'>" + (b.codeSnippet || '') + "</pre>";
                if (b.terminalOutput) bHtml += "<div style='margin-top:4px;padding-top:4px;border-top:1px solid #21262d;font-size:calc(9px*var(--page-scale));color:#d29922;'>" + b.terminalOutput + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'stat-gauge-matrix' || b.type === 'specs-badge-grid') {
                bHtml += "<div>";
                if (b.title) bHtml += "<div style='font-size:calc(11px*var(--page-scale));font-weight:800;text-transform:uppercase;color:var(--accent-green);margin-bottom:4px;'>" + b.title + "</div>";
                bHtml += "<div style='display:grid;grid-template-columns:repeat(2,1fr);gap:calc(6px*var(--page-scale));'>";
                (b.items || []).forEach(function(stat) {
                  bHtml += "<div style='padding:calc(6px*var(--page-scale));border-radius:6px;border:1px solid rgba(0,0,0,0.12);background:rgba(0,0,0,0.02);'>";
                  bHtml += "<div style='font-size:calc(8.5px*var(--page-scale));font-weight:700;text-transform:uppercase;opacity:0.75;'>" + (stat.title || stat.tag || '') + "</div>";
                  bHtml += "<div style='font-size:calc(14px*var(--page-scale));font-weight:900;font-family:monospace;color:var(--accent-green);'>" + (stat.highlight || stat.description || '') + "</div>";
                  bHtml += "</div>";
                });
                bHtml += "</div></div>";
              } else if (b.type === 'polaroid-gallery') {
                bHtml += "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(8px*var(--page-scale));padding:calc(4px*var(--page-scale)) 0;'>";
                if (b.imageUrl) {
                  bHtml += "<div style='background:#fff;padding:calc(6px*var(--page-scale));border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,0.12);text-align:center;color:#1e293b;'><img src='" + b.imageUrl + "' alt='Polaroid' style='width:100%;height:calc(80px*var(--page-scale));object-fit:cover;display:block;' /><div style='font-size:calc(9.5px*var(--page-scale));font-style:italic;margin-top:4px;'>" + (b.title || '') + "</div></div>";
                }
                if (b.imageUrl2) {
                  bHtml += "<div style='background:#fff;padding:calc(6px*var(--page-scale));border-radius:4px;box-shadow:0 2px 6px rgba(0,0,0,0.12);text-align:center;color:#1e293b;'><img src='" + b.imageUrl2 + "' alt='Polaroid 2' style='width:100%;height:calc(80px*var(--page-scale));object-fit:cover;display:block;' /><div style='font-size:calc(9.5px*var(--page-scale));font-style:italic;margin-top:4px;'>" + (b.subtitle || '') + "</div></div>";
                }
                bHtml += "</div>";
              } else if (b.type === 'comic-panel-grid') {
                bHtml += "<div style='border:3px solid #000;border-radius:8px;overflow:hidden;background:#fff;color:#000;box-shadow:3px 3px 0 #000;'>";
                if (b.soundFxBadge) bHtml += "<div style='background:#facc15;color:#000;font-weight:900;font-size:calc(10px*var(--page-scale));padding:2px 8px;text-transform:uppercase;border-bottom:2px solid #000;'>" + b.soundFxBadge + "</div>";
                if (b.imageUrl) bHtml += "<img src='" + b.imageUrl + "' alt='Panel' style='width:100%;height:calc(115px*var(--page-scale));object-fit:cover;display:block;' />";
                if (b.speechBubbleText) bHtml += "<div style='padding:calc(6px*var(--page-scale));font-size:calc(10px*var(--page-scale));font-weight:700;background:#fff;border-top:2px solid #000;'>💬 " + b.speechBubbleText + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'blueprint-spec') {
                bHtml += "<div style='padding:calc(8px*var(--page-scale));border-radius:8px;border:1px dashed var(--accent-green);font-family:monospace;'>";
                bHtml += "<div style='display:flex;justify-content:space-between;font-size:calc(8.5px*var(--page-scale));opacity:0.75;margin-bottom:4px;'><span>" + (b.specCoordinates || '') + "</span><span>" + (b.scaleRatio || '') + "</span></div>";
                if (b.title) bHtml += "<div style='font-size:calc(11.5px*var(--page-scale));font-weight:800;margin-bottom:2px;'>" + b.title + "</div>";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(9.5px*var(--page-scale));line-height:1.4;margin-bottom:4px;'>" + b.paragraph1 + "</div>";
                if (b.materialDetails) bHtml += "<div style='font-size:calc(9px*var(--page-scale));color:var(--accent-green);font-weight:700;'>⚙ " + b.materialDetails + "</div>";
                bHtml += "</div>";
              } else if (b.type === 'poetry-calligraphy') {
                bHtml += "<div style='text-align:center;padding:calc(8px*var(--page-scale));'>";
                if (b.title) bHtml += "<div style='font-size:calc(12.5px*var(--page-scale));font-style:italic;font-weight:800;color:var(--accent-green);margin-bottom:4px;'>" + b.title + "</div>";
                if (b.paragraph1) bHtml += "<div style='font-size:calc(11px*var(--page-scale));font-style:italic;line-height:1.65;white-space:pre-line;'>" + b.paragraph1 + "</div>";
                if (b.authorName) bHtml += "<div style='font-size:calc(9px*var(--page-scale));text-transform:uppercase;letter-spacing:1.5px;color:var(--accent-green);margin-top:6px;'>— " + b.authorName + " —</div>";
                bHtml += "</div>";
              }
            });

            bHtml += "</div>";
            bHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pIndex !== undefined ? pIndex : "") + "</span></div>";
            bHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return bHtml;
          }

          // 0. TheUltra Magazine Template (handles front cover, back cover & all interior spreads)
          if (faceData.ultra) {
            var u = faceData.ultra;
            var uFont = "Plus Jakarta Sans,Helvetica Neue,Arial,sans-serif";
            var uBg = u.bgColor || "#fbe2ec";
            var uInk = u.textColor || "#1f1c1d";
            var uTeal = u.accentColor || "#119795";
            var uFolio = u.folioNumber !== undefined ? String(u.folioNumber) : String((typeof pIndex === "number" ? pIndex : 0) + 1);
            var uEsc = function (v) {
              return String(v || "").replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            };
            var uBr = function (v) {
              return uEsc(v).replace(/\\n/g, "<br/>");
            };
            var uHdr = function (l, rt, rs, col) {
              if (!l && !rt) return "";
              var hCol = col || uInk;
              var h = "<div style='display:flex;align-items:flex-start;gap:calc(28px*var(--page-scale));padding-bottom:calc(10px*var(--page-scale));color:" + hCol + ";font-family:" + uFont + ";flex-shrink:0;'>";
              h += "<div style='font-size:calc(7px*var(--page-scale));font-weight:800;line-height:1.15;min-width:calc(74px*var(--page-scale));'>" + uEsc(l || "New magazine") + "</div>";
              if (rt) {
                h += "<div style='line-height:1.15;'><div style='font-size:calc(7px*var(--page-scale));font-weight:800;'>" + uEsc(rt) + "</div>";
                if (rs) h += "<div style='font-size:calc(6.5px*var(--page-scale));opacity:0.75;'>" + uEsc(rs) + "</div>";
                h += "</div>";
              }
              return h + "</div>";
            };
            var uFolioHtml = function (col) {
              return "<div style='font-size:calc(7px*var(--page-scale));font-weight:800;color:" + (col || uInk) + ";padding-top:calc(5px*var(--page-scale));font-family:" + uFont + ";flex-shrink:0;'>" + uEsc(uFolio) + "</div>";
            };
            var uIsCover = u.layout === "cover-front" || u.layout === "cover-back";
            var uFaceCls = "leaf-face " + sideClass + (u.layout === "cover-front" ? " cover-front cover-front-image is-cover" : u.layout === "cover-back" ? " cover-back-outer is-bespoke-back is-cover" : " is-editorial-surface");
            var uBody = "";

            if (u.layout === "cover-front") {
              var teasersHtml = "";
              if (u.teasers && u.teasers.length) {
                teasersHtml = "<div style='position:relative;z-index:10;padding:0 calc(18px*var(--page-scale));margin-top:calc(20px*var(--page-scale));max-width:calc(145px*var(--page-scale));'>";
                for (var ti = 0; ti < u.teasers.length; ti++) {
                  teasersHtml += "<div style='font-size:calc(14.5px*var(--page-scale));font-weight:600;line-height:1.18;letter-spacing:-0.02em;color:#1b191a;'>" + uEsc(u.teasers[ti]) + "</div>";
                }
                teasersHtml += "</div>";
              }
              uBody = "<div style='position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;background:#b7c7cf;padding:calc(14px*var(--page-scale)) calc(14px*var(--page-scale)) 0;font-family:" + uFont + ";box-sizing:border-box;'>" +
                "<div style='position:relative;flex:1;width:100%;overflow:hidden;display:flex;flex-direction:column;border-top:3px solid #fff;border-left:3px solid #fff;border-right:3px solid #fff;background:#cfdbe0;'>" +
                (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' alt='Cover' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center bottom;pointer-events:none;' />" : "") +
                "<div style='position:absolute;top:0;left:0;right:0;height:44%;pointer-events:none;z-index:1;background:linear-gradient(to bottom,rgba(242,247,249,0.52) 0%,rgba(242,247,249,0.18) 65%,rgba(242,247,249,0) 100%);'></div>" +
                "<div style='position:relative;z-index:10;padding:calc(12px*var(--page-scale)) calc(16px*var(--page-scale)) 0;text-align:center;'>" +
                "<div style='font-size:calc(60px*var(--page-scale));font-weight:800;line-height:0.86;letter-spacing:-0.055em;color:#171516;'>" + uEsc(u.brandName || "TheUltra") + "</div>" +
                "<div style='display:flex;align-items:center;justify-content:space-between;padding:0 calc(12px*var(--page-scale));margin-top:calc(6px*var(--page-scale));'>" +
                "<span style='font-size:calc(7.5px*var(--page-scale));font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#171516;'>" + uEsc(u.edition || "EDITION 001 – SUMMER ISSUE") + "</span>" +
                "<span style='width:calc(32px*var(--page-scale));height:2px;background:" + uTeal + ";display:inline-block;'></span></div></div>" +
                teasersHtml + "</div>" +
                "<div style='position:relative;z-index:10;margin:0 calc(-14px*var(--page-scale));padding:calc(16px*var(--page-scale)) calc(28px*var(--page-scale));background:#fff;min-height:19%;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;flex-shrink:0;'>" +
                "<div style='font-size:calc(33px*var(--page-scale));font-weight:800;line-height:1;letter-spacing:-0.04em;color:" + uTeal + ";text-align:right;'>" + uEsc(u.headline || "Beach beauty") + "</div>" +
                "<div style='font-size:calc(15px*var(--page-scale));font-weight:600;line-height:1.2;color:" + uTeal + ";text-align:right;margin-top:calc(4px*var(--page-scale));'>" + uEsc(u.subHeadline || "Battle for the sun/") + "</div></div>" +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:calc(22px*var(--page-scale));pointer-events:none;z-index:30;background:linear-gradient(to right,rgba(0,0,0,0.48) 0%,rgba(255,255,255,0.22) 18%,rgba(255,255,255,0.05) 38%,rgba(0,0,0,0.42) 68%,rgba(0,0,0,0.18) 76%,rgba(255,255,255,0.18) 84%,transparent 100%);'></div>" +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:calc(14px*var(--page-scale));pointer-events:none;z-index:30;opacity:0.32;background-image:repeating-linear-gradient(to bottom,transparent 0%,transparent 16%,rgba(0,0,0,0.5) 16.8%,rgba(255,255,255,0.28) 17.5%,rgba(0,0,0,0.35) 18.2%,transparent 19%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:30;background:linear-gradient(130deg,rgba(255,255,255,0.14) 0%,rgba(255,255,255,0.03) 28%,rgba(0,0,0,0) 52%,rgba(0,0,0,0.16) 100%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:30;box-shadow:inset 0 1.5px 1px rgba(255,255,255,0.38),inset -1.5px 0 2px rgba(255,255,255,0.18),inset 0 -2px 3px rgba(0,0,0,0.35),inset 0 0 20px rgba(0,0,0,0.18);'></div>" +
                "</div>";
            } else if (u.layout === "cover-back") {
              uBody = "<div style='position:relative;width:100%;height:100%;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#232022;font-family:" + uFont + ";'>" +
                (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' alt='Back' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;pointer-events:none;' />" : "") +
                "<div style='flex:1;position:relative;z-index:10;'></div>" +
                "<div style='position:relative;z-index:10;margin:0 calc(24px*var(--page-scale)) calc(20px*var(--page-scale));padding:calc(24px*var(--page-scale)) calc(22px*var(--page-scale));background:rgba(26,24,25,0.92);border-top:2px solid rgba(251,226,236,0.45);text-align:center;'>" +
                "<div style='font-size:calc(38px*var(--page-scale));font-weight:800;line-height:0.9;letter-spacing:-0.055em;color:#fbe2ec;'>" + uEsc(u.brandName || "TheUltra") + "</div>" +
                "<div style='margin-top:calc(6px*var(--page-scale));font-size:calc(6.8px*var(--page-scale));font-weight:700;letter-spacing:0.09em;text-transform:uppercase;color:rgba(251,226,236,0.88);'>" + uEsc(u.edition || "EDITION 001 – SUMMER ISSUE") + "</div>" +
                (u.quoteText ? "<p style='margin:calc(12px*var(--page-scale)) auto 0;font-size:calc(8px*var(--page-scale));line-height:1.5;max-width:28ch;color:rgba(255,255,255,0.82);'>" + uEsc(u.quoteText) + "</p>" : "") +
                "</div>" +
                "<div style='position:relative;z-index:10;padding:calc(12px*var(--page-scale)) calc(24px*var(--page-scale));background:rgba(20,18,19,0.86);display:flex;align-items:center;justify-content:space-between;'>" +
                "<span style='font-size:calc(6.5px*var(--page-scale));text-transform:uppercase;letter-spacing:0.14em;color:rgba(255,255,255,0.75);font-weight:600;'>" + uEsc(u.runningLeft || "TheUltra Press") + "</span>" +
                "<div style='background:#fff;padding:3px 6px;display:flex;flex-direction:column;align-items:center;'><div style='width:calc(60px*var(--page-scale));height:calc(11px*var(--page-scale));background:repeating-linear-gradient(to right,#111 0,#111 1.5px,#fff 1.5px,#fff 3.5px,#111 3.5px,#111 5.5px,#fff 5.5px,#fff 7px);'></div><span style='font-size:calc(5.5px*var(--page-scale));font-family:monospace;color:#000;margin-top:2px;'>" + uEsc(faceData.isbn || "978-1-9084-0015") + "</span></div></div>" +
                "<div style='position:absolute;top:0;bottom:0;right:0;width:calc(24px*var(--page-scale));pointer-events:none;z-index:30;background:linear-gradient(to left,rgba(0,0,0,0.68) 0%,rgba(255,255,255,0.16) 18%,rgba(255,255,255,0.03) 38%,rgba(0,0,0,0.46) 68%,rgba(0,0,0,0.22) 76%,rgba(255,255,255,0.12) 84%,transparent 100%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:30;background:linear-gradient(230deg,rgba(255,255,255,0.09) 0%,rgba(255,255,255,0.01) 32%,rgba(0,0,0,0) 58%,rgba(0,0,0,0.24) 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,0.2),inset 0 -2px 3px rgba(0,0,0,0.48);'></div>" +
                "</div>";
            } else if (u.layout === "contents-grid") {
              var cGrid = "";
              var cList = u.cards || [];
              for (var ci = 0; ci < cList.length; ci++) {
                var cr = cList[ci];
                cGrid += "<div " + (cr.targetPage ? "data-book-page='" + cr.targetPage + "' style='cursor:pointer;display:flex;flex-direction:column;text-align:left;'" : "style='display:flex;flex-direction:column;text-align:left;'") + ">" +
                  "<div style='width:100%;aspect-ratio:16/10;overflow:hidden;background:rgba(255,255,255,0.7);border:1px solid rgba(0,0,0,0.06);margin-bottom:calc(6px*var(--page-scale));box-sizing:border-box;'>" + (cr.imageUrl ? "<img src='" + uEsc(cr.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' />" : "") + "</div>" +
                  "<div style='font-size:calc(11px*var(--page-scale));font-weight:500;line-height:1.15;color:" + uInk + ";'>" + uEsc(cr.title) + " <strong>" + uEsc(cr.pageRef || "") + "</strong></div>" +
                  (cr.description ? "<div style='font-size:calc(6.5px*var(--page-scale));line-height:1.35;opacity:0.75;margin-top:calc(3px*var(--page-scale));'>" + uEsc(cr.description) + "</div>" : "") + "</div>";
              }
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                "<div>" + uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                (u.headline ? "<h2 style='font-size:calc(36px*var(--page-scale));font-weight:800;letter-spacing:-0.04em;line-height:1;margin:calc(30px*var(--page-scale)) 0 calc(16px*var(--page-scale));'>" + uEsc(u.headline) + "</h2>" : "<div style='height:calc(82px*var(--page-scale));'></div>") +
                "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(16px*var(--page-scale));'>" + cGrid + "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "teal-frame") {
              var tfLines = "";
              var lArr = u.headlineLines || ["ULTRA", "MAGAZINE", "MAKES", "YOU", "BETTER", "LOOKING"];
              for (var tli = 0; tli < lArr.length; tli++) {
                tfLines += "<div style='font-size:calc(30px*var(--page-scale));font-weight:800;text-transform:uppercase;line-height:0.98;letter-spacing:-0.03em;color:" + uTeal + ";'>" + uEsc(lArr[tli]) + "</div>";
              }
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                uHdr(u.runningLeft || "New magazine") +
                "<div style='margin:auto calc(8px*var(--page-scale));padding:calc(28px*var(--page-scale)) calc(18px*var(--page-scale));border:4px solid " + uTeal + ";text-align:center;'>" + tfLines +
                (u.leadDeck ? "<p style='margin:calc(16px*var(--page-scale)) auto 0;font-size:calc(7.8px*var(--page-scale));font-weight:700;line-height:1.45;color:" + uTeal + ";max-width:34ch;'>" + uEsc(u.leadDeck) + "</p>" : "") + "</div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "products-grid") {
              var pGrid = "";
              var pList = u.cards || [];
              for (var pi = 0; pi < pList.length; pi++) {
                var pr = pList[pi];
                pGrid += "<div style='display:flex;flex-direction:column;text-align:left;'>" +
                  "<div style='width:100%;aspect-ratio:4/3;background:#fff;padding:calc(6px*var(--page-scale));border:1px solid rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:center;overflow:hidden;margin-bottom:calc(7px*var(--page-scale));box-sizing:border-box;'>" + (pr.imageUrl ? "<img src='" + uEsc(pr.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' />" : "") + "</div>" +
                  "<div style='font-size:calc(11px*var(--page-scale));font-weight:800;line-height:1.15;'>" + uEsc(pr.title) + "</div>" +
                  (pr.description ? "<div style='font-size:calc(5.8px*var(--page-scale));line-height:1.35;opacity:0.8;margin-top:3px;'>" + uEsc(pr.description) + "</div>" : "") +
                  "<div style='margin-top:calc(5px*var(--page-scale));font-size:calc(6px*var(--page-scale));line-height:1.35;'>" +
                  (pr.retailer ? "<div><strong>Retailer:</strong> " + uEsc(pr.retailer) + "</div>" : "") +
                  (pr.webLink ? "<div><strong>Web link:</strong> " + uEsc(pr.webLink) + "</div>" : "") +
                  (pr.price ? "<div><strong>Price:</strong> " + uEsc(pr.price) + "</div>" : "") + "</div></div>";
              }
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                "<div>" + uHdr(u.runningLeft || "New magazine") +
                "<h2 style='font-size:calc(34px*var(--page-scale));font-weight:800;letter-spacing:-0.04em;line-height:1;margin:calc(8px*var(--page-scale)) 0 calc(14px*var(--page-scale));'>" + uEsc(u.headline || "Stuff") + "</h2>" +
                "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(16px*var(--page-scale));'>" + pGrid + "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "full-photo") {
              var fpRun = !!(u.runningLeft || u.runningRightTitle);
              uBody = "<div style='position:relative;width:100%;height:100%;overflow:hidden;background:" + uBg + ";font-family:" + uFont + ";'>" +
                (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;pointer-events:none;' />" : "") +
                (fpRun ? "<div style='position:absolute;top:0;left:0;right:0;padding:calc(16px*var(--page-scale)) calc(24px*var(--page-scale)) calc(12px*var(--page-scale));background:linear-gradient(to bottom,rgba(255,255,255,0.72) 0%,rgba(255,255,255,0.28) 65%,rgba(255,255,255,0) 100%);z-index:10;'>" + uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) + "</div>" : (u.kicker ? "<div style='position:absolute;top:0;left:0;right:0;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale)) calc(12px*var(--page-scale));background:linear-gradient(to bottom,rgba(251,226,236,0.92),rgba(251,226,236,0));z-index:10;'><div style='font-size:calc(7px*var(--page-scale));font-weight:800;color:#1f1c1d;'>" + uEsc(u.kicker) + "</div>" + (u.kickerSub ? "<div style='font-size:calc(6px*var(--page-scale));color:#1f1c1d;opacity:0.8;'>" + uEsc(u.kickerSub) + "</div>" : "") + "</div>" : "")) +
                "<div style='position:absolute;bottom:calc(12px*var(--page-scale));left:calc(24px*var(--page-scale));font-size:calc(7px*var(--page-scale));font-weight:800;z-index:10;" + (fpRun ? "" : "background:rgba(251,226,236,0.72);padding:2px 6px;") + "color:" + uInk + ";'>" + uEsc(uFolio) + "</div></div>";
            } else if (u.layout === "photo-top-headline") {
              uBody = "<div style='width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                "<div style='flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;'>" +
                "<div style='padding:calc(16px*var(--page-scale)) calc(24px*var(--page-scale)) calc(8px*var(--page-scale));flex-shrink:0;'>" + uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) + "</div>" +
                "<div style='width:100%;height:47%;overflow:hidden;flex-shrink:0;'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:center;pointer-events:none;' />" : "") + "</div>" +
                "<div style='padding:calc(36px*var(--page-scale)) calc(24px*var(--page-scale)) 0;flex:1;min-height:0;'>" +
                (u.headline ? "<h2 style='font-size:calc(42px*var(--page-scale));font-weight:800;letter-spacing:-0.045em;line-height:0.96;margin:0;color:" + uInk + ";'>" + uBr(u.headline) + "</h2>" : "") +
                (u.leadDeck ? "<p style='margin:calc(24px*var(--page-scale)) 0 0;font-size:calc(9.5px*var(--page-scale));font-weight:700;line-height:1.42;max-width:42ch;'>" + uEsc(u.leadDeck) + "</p>" : "") +
                "</div></div><div style='padding:0 calc(24px*var(--page-scale)) calc(14px*var(--page-scale));'>" + uFolioHtml() + "</div></div>";
            } else if (u.layout === "quote-2col-subheads") {
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                "<div style='flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;'>" +
                (u.quoteText ? "<div style='margin-bottom:calc(20px*var(--page-scale));flex-shrink:0;'><div style='width:100%;height:calc(5px*var(--page-scale));background:" + uInk + ";'></div><div style='padding:calc(20px*var(--page-scale));text-align:center;'><p style='font-size:calc(12.5px*var(--page-scale));font-weight:800;font-style:italic;line-height:1.3;margin:0;'>" + uEsc(u.quoteText) + "</p>" + (u.quoteAuthor ? "<div style='margin-top:calc(10px*var(--page-scale));font-size:calc(6.8px*var(--page-scale));font-weight:700;opacity:0.85;'>" + uEsc(u.quoteAuthor) + "</div>" : "") + "</div><div style='width:100%;height:calc(5px*var(--page-scale));background:" + uInk + ";'></div></div>" : "") +
                "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(16px*var(--page-scale));flex:1;min-height:0;overflow:hidden;font-size:calc(5.8px*var(--page-scale));line-height:1.42;text-align:justify;opacity:0.9;'>" +
                "<div style='overflow:hidden;'>" + (u.bodyCol1 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol1) + "</p>" : "") + (u.subhead1 ? "<h3 style='font-size:calc(12.5px*var(--page-scale));font-weight:800;letter-spacing:-0.025em;line-height:1.15;text-align:left;margin:calc(6px*var(--page-scale)) 0;'>" + uEsc(u.subhead1) + "</h3>" : "") + (u.bodyCol1After ? "<p style='margin:0;'>" + uEsc(u.bodyCol1After) + "</p>" : "") + "</div>" +
                "<div style='overflow:hidden;'>" + (u.bodyCol2 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol2) + "</p>" : "") + (u.subhead2 ? "<h3 style='font-size:calc(12.5px*var(--page-scale));font-weight:800;letter-spacing:-0.025em;line-height:1.15;text-align:left;margin:calc(6px*var(--page-scale)) 0;'>" + uEsc(u.subhead2) + "</h3>" : "") + (u.bodyCol2After ? "<p style='margin:0;'>" + uEsc(u.bodyCol2After) + "</p>" : "") + "</div>" +
                "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "framed-full-photo") {
              uBody = "<div style='width:100%;height:100%;padding:calc(16px*var(--page-scale)) calc(20px*var(--page-scale)) calc(14px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                "<div style='flex:1;width:100%;min-height:0;overflow:hidden;margin-top:calc(6px*var(--page-scale));'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:center;pointer-events:none;' />" : "") + "</div>" +
                uFolioHtml() + "</div>";
            } else if (u.layout === "quote-headline-photo-2col") {
              uBody = "<div style='width:100%;height:100%;padding:calc(16px*var(--page-scale)) calc(20px*var(--page-scale)) calc(14px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                "<div style='flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;'>" +
                (u.showTopBar !== false ? "<div style='width:100%;height:calc(5px*var(--page-scale));background:" + uInk + ";margin-bottom:calc(12px*var(--page-scale));flex-shrink:0;'></div>" : "") +
                "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(14px*var(--page-scale));margin-bottom:calc(16px*var(--page-scale));flex-shrink:0;'>" +
                "<div style='display:flex;flex-direction:column;justify-content:space-between;padding:calc(4px*var(--page-scale)) 0;'>" +
                "<div>" + (u.quoteText ? "<p style='font-size:calc(9.6px*var(--page-scale));font-weight:800;font-style:italic;line-height:1.3;margin:0;'>" + uEsc(u.quoteText) + "</p>" : "") + (u.quoteAuthor ? "<div style='margin-top:calc(8px*var(--page-scale));font-size:calc(6.2px*var(--page-scale));font-weight:700;opacity:0.85;'>" + uEsc(u.quoteAuthor) + "</div>" : "") + "</div>" +
                (u.headline ? "<h2 style='font-size:calc(18.5px*var(--page-scale));font-weight:800;letter-spacing:-0.035em;line-height:1.06;margin:calc(14px*var(--page-scale)) 0 0;'>" + uBr(u.headline) + "</h2>" : "") + "</div>" +
                "<div style='width:100%;height:calc(182px*var(--page-scale));overflow:hidden;'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:top;pointer-events:none;' />" : "") + "</div></div>" +
                "<div style='display:grid;grid-template-columns:1fr 1fr;gap:calc(14px*var(--page-scale));flex:1;min-height:0;overflow:hidden;font-size:calc(5.75px*var(--page-scale));line-height:1.42;text-align:justify;opacity:0.9;'>" +
                "<div style='overflow:hidden;'>" + (u.bodyCol1 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol1) + "</p>" : "") + (u.bodyCol1After ? "<p style='margin:0;'>" + uEsc(u.bodyCol1After) + "</p>" : "") + "</div>" +
                "<div style='overflow:hidden;'>" + (u.bodyCol2 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol2) + "</p>" : "") + (u.bodyCol2After ? "<p style='margin:0;'>" + uEsc(u.bodyCol2After) + "</p>" : "") + "</div>" +
                "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "centered-circle-quote-2col") {
              uBody = "<div style='width:100%;height:100%;padding:calc(16px*var(--page-scale)) calc(20px*var(--page-scale)) calc(14px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                "<div style='flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;'>" +
                (u.showTopBar !== false ? "<div style='width:100%;height:calc(5px*var(--page-scale));background:" + uInk + ";margin-bottom:calc(28px*var(--page-scale));flex-shrink:0;'></div>" : "") +
                "<div style='text-align:center;flex-shrink:0;margin-bottom:calc(20px*var(--page-scale));'>" +
                (u.kicker ? "<div style='font-size:calc(12.5px*var(--page-scale));font-weight:800;opacity:0.85;'>" + uEsc(u.kicker) + "</div>" : "") +
                (u.headline ? "<h2 style='font-size:calc(48px*var(--page-scale));font-weight:800;letter-spacing:-0.045em;line-height:0.94;margin:calc(4px*var(--page-scale)) 0 0;'>" + uEsc(u.headline) + "</h2>" : "") +
                (u.leadDeck ? "<p style='margin:calc(16px*var(--page-scale)) auto 0;font-size:calc(8.4px*var(--page-scale));font-weight:700;line-height:1.42;max-width:42ch;'>" + uEsc(u.leadDeck) + "</p>" : "") + "</div>" +
                "<div style='position:relative;flex:1;min-height:0;overflow:hidden;display:grid;grid-template-columns:1fr 1fr;gap:calc(10px*var(--page-scale));font-size:calc(5.7px*var(--page-scale));line-height:1.42;text-align:justify;opacity:0.9;'>" +
                "<div style='overflow:hidden;'><div style='float:right;width:calc(58px*var(--page-scale));height:calc(116px*var(--page-scale));margin:calc(30px*var(--page-scale)) 0 calc(6px*var(--page-scale)) calc(5px*var(--page-scale));shape-outside:circle(50% at 100% 50%);'></div>" + (u.bodyCol1 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol1) + "</p>" : "") + (u.bodyCol1After ? "<p style='margin:0;'>" + uEsc(u.bodyCol1After) + "</p>" : "") + "</div>" +
                "<div style='overflow:hidden;'><div style='float:left;width:calc(58px*var(--page-scale));height:calc(116px*var(--page-scale));margin:calc(30px*var(--page-scale)) calc(5px*var(--page-scale)) calc(6px*var(--page-scale)) 0;shape-outside:circle(50% at 0% 50%);'></div>" + (u.bodyCol2 ? "<p style='margin:0 0 calc(6px*var(--page-scale));'>" + uEsc(u.bodyCol2) + "</p>" : "") + (u.bodyCol2After ? "<p style='margin:0;'>" + uEsc(u.bodyCol2After) + "</p>" : "") + "</div>" +
                (u.quoteText ? "<div style='position:absolute;left:50%;top:calc(34px*var(--page-scale));transform:translateX(-50%);width:calc(108px*var(--page-scale));height:calc(108px*var(--page-scale));border-radius:999px;background:" + uTeal + ";color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:calc(14px*var(--page-scale));box-sizing:border-box;z-index:10;'><p style='font-size:calc(9.2px*var(--page-scale));font-weight:800;line-height:1.18;margin:0;'>" + uEsc(u.quoteText) + "</p>" + (u.quoteAuthor ? "<div style='margin-top:calc(6px*var(--page-scale));font-size:calc(5.8px*var(--page-scale));font-style:italic;opacity:0.95;'>" + uEsc(u.quoteAuthor) + "</div>" : "") + "</div>" : "") +
                "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "magenta-splash") {
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + (u.bgColor || "#cf4d7d") + ";color:#fff;font-family:" + uFont + ";box-sizing:border-box;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub, "#1f1c1d") +
                "<div style='margin:auto 0;padding:calc(12px*var(--page-scale)) 0;'><h2 style='font-size:calc(38px*var(--page-scale));font-weight:800;letter-spacing:-0.04em;line-height:0.96;color:#fff;margin:0;'>" + uBr(u.headline || "") + "</h2>" +
                (u.leadDeck ? "<p style='margin:calc(14px*var(--page-scale)) 0 0;font-size:calc(8.6px*var(--page-scale));font-weight:700;line-height:1.45;color:rgba(255,255,255,0.95);'>" + uEsc(u.leadDeck) + "</p>" : "") + "</div>" +
                "<div style='width:46%;height:34%;overflow:hidden;background:rgba(255,255,255,0.1);flex-shrink:0;'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:top;pointer-events:none;' />" : "") + "</div>" + uFolioHtml("#1f1c1d") + "</div>";
            } else if (u.layout === "circle-feature") {
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                "<div style='position:relative;flex:1;display:flex;align-items:center;justify-content:center;'>" +
                "<div style='width:calc(210px*var(--page-scale));height:calc(210px*var(--page-scale));border-radius:999px;overflow:hidden;transform:translate(-18px,14px);'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' />" : "") + "</div>" +
                "<div style='position:absolute;right:calc(8px*var(--page-scale));top:calc(30px*var(--page-scale));width:calc(142px*var(--page-scale));height:calc(142px*var(--page-scale));border-radius:999px;background:" + uTeal + ";color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:calc(16px*var(--page-scale));box-sizing:border-box;font-size:calc(15px*var(--page-scale));font-weight:800;line-height:1.08;'>" + uEsc(u.headline || "") + "</div></div>" +
                (u.leadDeck ? "<p style='font-size:calc(8.6px*var(--page-scale));font-weight:700;line-height:1.45;margin:0 0 calc(12px*var(--page-scale));'>" + uEsc(u.leadDeck) + "</p>" : "") + uFolioHtml() + "</div>";
            } else if (u.layout === "photo-mosaic") {
              var mCells = "";
              var mArr = u.mosaicImages || [];
              for (var mi = 0; mi < mArr.length && mi < 6; mi++) {
                mCells += "<div style='width:100%;height:100%;overflow:hidden;background:rgba(255,255,255,0.4);'><img src='" + uEsc(mArr[mi]) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' /></div>";
              }
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                "<div style='display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:calc(10px*var(--page-scale));flex:1;min-height:0;'>" + mCells + "</div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "stacked-photos") {
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                "<div style='display:flex;flex-direction:column;gap:calc(12px*var(--page-scale));flex:1;min-height:0;'>" +
                "<div style='flex:1;overflow:hidden;'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' />" : "") + "</div>" +
                "<div style='flex:1;overflow:hidden;'>" + (u.imageUrl2 ? "<img src='" + uEsc(u.imageUrl2) + "' style='width:100%;height:100%;object-fit:cover;pointer-events:none;' />" : "") + "</div></div>" + uFolioHtml() + "</div>";
            } else if (u.layout === "dotted-quote-circle") {
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;'>" +
                "<div style='display:flex;flex:1;min-height:0;gap:calc(16px*var(--page-scale));padding-top:calc(10px*var(--page-scale));overflow:hidden;'>" +
                "<div style='flex:1;font-size:calc(6px*var(--page-scale));line-height:1.48;opacity:0.85;overflow:hidden;'><p style='margin:0 0 8px;'>" + uEsc(u.bodyCol1 || "") + "</p><p style='margin:0;'>" + uEsc(u.bodyCol2 || "") + "</p></div>" +
                "<div style='width:46%;padding-left:calc(14px*var(--page-scale));border-left:1.5px dotted " + uInk + ";display:flex;flex-direction:column;align-items:center;'>" +
                (u.quoteText ? "<p style='font-size:calc(10px*var(--page-scale));font-weight:800;font-style:italic;line-height:1.3;margin:0;width:100%;'>" + uEsc(u.quoteText) + "</p>" : "") +
                (u.quoteAuthor ? "<div style='font-size:calc(6px*var(--page-scale));font-weight:700;opacity:0.75;margin:calc(6px*var(--page-scale)) 0 calc(14px*var(--page-scale));width:100%;'>" + uEsc(u.quoteAuthor) + "</div>" : "") +
                "<div style='width:calc(122px*var(--page-scale));height:calc(122px*var(--page-scale));border-radius:999px;overflow:hidden;flex-shrink:0;'>" + (u.imageUrl ? "<img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:top;pointer-events:none;' />" : "") + "</div></div></div>" + uFolioHtml() + "</div>";
            } else {
              // Unified clean fallback covering portrait-intro, headline-deck-2col, split-top-headline, article-photo-quote, world-travel, bar-headline-col, wide-photo-headline
              uBody = "<div style='width:100%;height:100%;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;background:" + uBg + ";color:" + uInk + ";font-family:" + uFont + ";box-sizing:border-box;overflow:hidden;'>" +
                "<div style='flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden;'>" +
                uHdr(u.runningLeft, u.runningRightTitle, u.runningRightSub) +
                (u.showTopBar ? "<div style='width:100%;height:4px;background:" + uInk + ";margin-bottom:calc(20px*var(--page-scale));'></div>" : "") +
                (u.imageUrl && u.layout !== "bar-headline-col" ? "<div style='width:100%;max-height:48%;overflow:hidden;margin:calc(8px*var(--page-scale)) 0;flex-shrink:0;'><img src='" + uEsc(u.imageUrl) + "' style='width:100%;height:100%;object-fit:cover;object-position:top;pointer-events:none;' /></div>" : "") +
                (u.headline ? "<h2 style='font-size:calc(33px*var(--page-scale));font-weight:800;letter-spacing:-0.04em;line-height:0.98;margin:calc(12px*var(--page-scale)) 0 calc(8px*var(--page-scale));'>" + uBr(u.headline) + "</h2>" : "") +
                (u.subHeadline ? "<h3 style='font-size:calc(18px*var(--page-scale));font-weight:800;letter-spacing:-0.03em;line-height:1.05;margin:0 0 calc(8px*var(--page-scale));'>" + uBr(u.subHeadline) + "</h3>" : "") +
                (u.quoteText ? "<blockquote style='margin:calc(8px*var(--page-scale)) 0;padding-bottom:calc(10px*var(--page-scale));border-bottom:1px solid rgba(31,28,29,0.22);'><p style='font-size:calc(11px*var(--page-scale));font-weight:800;font-style:italic;line-height:1.3;margin:0;'>" + uEsc(u.quoteText) + "</p>" + (u.quoteAuthor ? "<div style='font-size:calc(6.5px*var(--page-scale));font-weight:700;opacity:0.75;margin-top:4px;'>" + uEsc(u.quoteAuthor) + "</div>" : "") + "</blockquote>" : "") +
                (u.leadDeck ? "<p style='font-size:calc(8.6px*var(--page-scale));font-weight:700;line-height:1.45;margin:calc(6px*var(--page-scale)) 0 calc(10px*var(--page-scale));'>" + uEsc(u.leadDeck) + "</p>" : "") +
                ((u.bodyCol1 || u.bodyCol2) ? "<div style='display:grid;grid-template-columns:" + (u.bodyCol2 ? "1fr 1fr" : "1fr") + ";gap:calc(14px*var(--page-scale));font-size:calc(6px*var(--page-scale));line-height:1.46;opacity:0.85;overflow:hidden;'><div>" + uEsc(u.bodyCol1 || "") + (u.subhead1 ? "<div style='font-size:calc(11px*var(--page-scale));font-weight:800;margin-top:8px;'>" + uEsc(u.subhead1) + "</div>" : "") + "</div>" + (u.bodyCol2 ? "<div>" + uEsc(u.bodyCol2) + (u.subhead2 ? "<div style='font-size:calc(11px*var(--page-scale));font-weight:800;margin-top:8px;'>" + uEsc(u.subhead2) + "</div>" : "") + "</div>" : "") + "</div>" : "") +
                (u.showArrow ? "<div style='display:flex;align-items:center;margin-top:auto;padding-top:calc(10px*var(--page-scale));'><div style='height:3px;flex:1;background:" + uInk + ";'></div><div style='width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid " + uInk + ";'></div></div>" : "") +
                "</div>" + uFolioHtml() + "</div>";
            }

            return "<div class='" + uFaceCls + "' style='padding:0;border:none;overflow:hidden;background:" + uBg + ";'><div class='page-content-wrapper' style='padding:0;margin:0;width:100%;height:100%;overflow:hidden;'>" + uBody + "</div>" + (uIsCover ? "<div class='leaf-lighting-overlay'></div>" : "<div class='leaf-lighting-overlay'></div>") + "</div>";
          }

          // 1. Front Cover Page
          if (faceData.template === "cover-front") {
            if (faceData.isPdfPage && faceData.imageUrl) {
              return (
                "<div class='leaf-face " +
                sideClass +
                " cover-front cover-front-image is-pdf-cover is-cover' style='padding:0;background:#ffffff;'>" +
                "<div class='page-content-wrapper' style='position:relative;padding:0;margin:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#ffffff;overflow:hidden;'>" +
                "<img src='" +
                faceData.imageUrl +
                "' alt='" +
                (faceData.title || bookProject.title) +
                "' style='width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;user-select:none;' />" +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:calc(22px*var(--page-scale));pointer-events:none;z-index:10;background:linear-gradient(to right,rgba(0,0,0,0.45) 0%,rgba(255,255,255,0.25) 18%,rgba(0,0,0,0.04) 40%,rgba(0,0,0,0.38) 68%,rgba(255,255,255,0.22) 82%,transparent 100%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:10;background:linear-gradient(130deg,rgba(255,255,255,0.14) 0%,rgba(255,255,255,0.03) 28%,rgba(0,0,0,0) 55%,rgba(0,0,0,0.14) 100%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,0.4),inset -1.5px 0 2px rgba(0,0,0,0.15),inset 0 -2px 3px rgba(0,0,0,0.3);'></div>" +
                "</div>" +
                "<div class='leaf-lighting-overlay'></div>" +
                "</div>"
              );
            }

            var coverImg = faceData.coverImageUrl || faceData.imageUrl || bookProject.coverImageUrl || "";
            if (coverImg) {
              return (
                "<div class='leaf-face " +
                sideClass +
                " cover-front cover-front-image is-cover' style='padding:0;overflow:hidden;position:relative;cursor:pointer;'>" +
                "<img src='" +
                coverImg +
                "' alt='" +
                (faceData.title || bookProject.title) +
                "' style='width:100%;height:100%;object-fit:cover;display:block;position:absolute;inset:0;pointer-events:none;' onerror='this.style.opacity=0;' />" +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:calc(18px*var(--page-scale));pointer-events:none;z-index:10;background:linear-gradient(to right,rgba(0,0,0,0.48) 0%,rgba(255,255,255,0.16) 20%,rgba(255,255,255,0.03) 40%,rgba(0,0,0,0.34) 68%,rgba(0,0,0,0.14) 78%,rgba(255,255,255,0.12) 86%,transparent 100%);'></div>" +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:calc(11px*var(--page-scale));pointer-events:none;z-index:10;opacity:0.35;background-image:repeating-linear-gradient(to bottom,transparent 0%,transparent 16%,rgba(0,0,0,0.45) 16.8%,rgba(255,255,255,0.22) 17.5%,rgba(0,0,0,0.32) 18.2%,transparent 19%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:10;background:linear-gradient(130deg,rgba(255,255,255,0.16) 0%,rgba(255,255,255,0.04) 28%,rgba(0,0,0,0) 52%,rgba(0,0,0,0.24) 100%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:10;box-shadow:inset 0 1.5px 1px rgba(255,255,255,0.32),inset -1.5px 0 2px rgba(255,255,255,0.15),inset 0 -2px 3px rgba(0,0,0,0.55),inset 0 0 28px rgba(0,0,0,0.32);'></div>" +
                "<div class='leaf-lighting-overlay'></div>" +
                "</div>"
              );
            }

            return (
              "<div class='leaf-face " +
              sideClass +
              " cover-front is-cover'>" +
              "<div class='cover-container'>" +
              "<div class='cover-corner-ornament tl'></div>" +
              "<div class='cover-corner-ornament tr'></div>" +
              "<div class='cover-corner-ornament bl'></div>" +
              "<div class='cover-corner-ornament br'></div>" +
              "<div class='cover-edition-tag'>" +
              "<span>" +
              (faceData.headerTag || "COLLECTOR'S EDITION") +
              "</span>" +
              "<span>" + (bookProject.year || "2026 Release") + "</span>" +
              "</div>" +
              "<div class='cover-main-badge'>" +
              "<div class='cover-emblem-icon'>" +
              getIconSVG("book") +
              "</div>" +
              "<h1 class='cover-main-title'>" +
              (faceData.title || bookProject.title) +
              "</h1>" +
              "<p class='cover-sub-title'>" +
              (faceData.subtitle || bookProject.subtitle) +
              "</p>" +
              "<div class='cover-open-action'>" +
              "<span>Tap or Click to Open</span>" +
              "<svg style='width:16px;height:16px;' viewBox='0 0 24 24' fill='none' stroke='currentColor'><polyline points='9 18 15 12 9 6'></polyline></svg>" +
              "</div>" +
              "</div>" +
              "<div class='cover-footer-meta'>" +
              "<span>" +
              (faceData.footerNote || bookProject.author) +
              "</span>" +
              "<span>" + (bookProject.edition || "Volume I") + "</span>" +
              "</div>" +
              "</div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          // 2. Back Cover (Outer)
          if (faceData.template === "cover-back") {
            if (faceData.isPdfPage && faceData.imageUrl) {
              return (
                "<div class='leaf-face " +
                sideClass +
                " cover-back-outer is-pdf-cover is-bespoke-back is-cover' style='padding:0;background:#ffffff;'>" +
                "<div class='page-content-wrapper' style='position:relative;padding:0;margin:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#ffffff;overflow:hidden;'>" +
                "<img src='" +
                faceData.imageUrl +
                "' alt='" +
                (faceData.title || "Back Cover") +
                "' style='width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;user-select:none;' />" +
                "<div style='position:absolute;top:0;bottom:0;right:0;width:calc(22px*var(--page-scale));pointer-events:none;z-index:10;background:linear-gradient(to left,rgba(0,0,0,0.45) 0%,rgba(255,255,255,0.25) 18%,rgba(0,0,0,0.04) 40%,rgba(0,0,0,0.38) 68%,rgba(255,255,255,0.22) 82%,transparent 100%);'></div>" +
                "</div>" +
                "<div class='leaf-lighting-overlay'></div>" +
                "</div>"
              );
            }

            var bcId = (theme && theme.id) || "";
            var bcBg = (theme && theme.bgGradient) || "#111";
            var bcFg = (theme && theme.textColor) || "#fff";
            var bcAcc = (theme && theme.accentColor) || "#c9ae72";
            var bcEsc = function (v) { return String(v || "").replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;"); };
            var bcImg = faceData.imageUrl || "";
            var bcPhoto = function (pos, opacity, scrim, extra) {
              if (!bcImg) return "";
              return (
                "<img src='" + bcEsc(bcImg) + "' alt='' aria-hidden='true' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:" + (pos || "center") + ";opacity:" + (opacity || "0.5") + ";pointer-events:none;z-index:0;" + (extra || "") + "' />" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:1;background:" + scrim + ";'></div>"
              );
            };
            var bcWrap = function (rawFace) {
              var sKey = " style='";
              var sIdx = rawFace.indexOf(sKey);
              var overlayTag = "<div class='leaf-lighting-overlay'></div></div>";
              var endIdx = rawFace.lastIndexOf(overlayTag);
              if (sIdx === -1 || endIdx === -1) return rawFace;
              var styleStart = sIdx + sKey.length;
              var styleEnd = rawFace.indexOf("'>", styleStart);
              if (styleEnd === -1) return rawFace;
              var styleStr = rawFace.slice(styleStart, styleEnd);
              var innerHtml = rawFace.slice(styleEnd + 2, endIdx);
              return (
                "<div class='leaf-face " + sideClass + " cover-back-outer is-bespoke-back is-cover' style='padding:0;overflow:hidden;'>" +
                "<div style='width:100%;height:100%;box-sizing:border-box;position:relative;overflow:hidden;" + styleStr + "'>" +
                "<div style='position:absolute;top:0;bottom:0;right:0;width:calc(18px*var(--page-scale));pointer-events:none;z-index:20;background:linear-gradient(to left,rgba(0,0,0,0.48) 0%,rgba(255,255,255,0.14) 20%,rgba(255,255,255,0.03) 40%,rgba(0,0,0,0.34) 68%,rgba(0,0,0,0.14) 78%,rgba(255,255,255,0.1) 86%,transparent 100%);'></div>" +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:20;background:linear-gradient(230deg,rgba(255,255,255,0.09) 0%,rgba(255,255,255,0.01) 32%,rgba(0,0,0,0) 58%,rgba(0,0,0,0.24) 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,0.2),inset 0 -2px 3px rgba(0,0,0,0.48);'></div>" +
                innerHtml +
                "</div><div class='leaf-lighting-overlay'></div></div>"
              );
            };

            if (bcId === "obsidian-gold") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(36px*var(--page-scale)) calc(32px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;'>" +
                bcPhoto("center", "0.5", "radial-gradient(circle at 50% 48%,rgba(10,10,10,0.52) 0%,rgba(7,7,7,0.82) 72%,rgba(5,5,5,0.92) 100%)") +
                "<div style='display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;z-index:10;'><div style='width:1px;height:calc(28px*var(--page-scale));background:" + bcAcc + ";'></div><div style='font-size:calc(9px*var(--page-scale));letter-spacing:0.34em;text-transform:uppercase;color:" + bcAcc + ";'>First Edition · 2026</div></div>" +
                "<div style='padding:calc(24px*var(--page-scale)) 0;border-top:1px solid rgba(201,174,114,0.24);border-bottom:1px solid rgba(201,174,114,0.24);max-width:calc(260px*var(--page-scale));position:relative;z-index:10;'><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(14.5px*var(--page-scale));line-height:1.65;margin:0;'>“" + bcEsc(faceData.paragraph1 || "A quiet monograph uniting classical proportion with enduring digital craft.") + "”</p><div style='margin-top:calc(16px*var(--page-scale));font-size:calc(9.5px*var(--page-scale));letter-spacing:0.22em;text-transform:uppercase;color:" + bcAcc + ";'>" + bcEsc(faceData.authorName || "Alexander Sterling") + "</div></div>" +
                "<div style='display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;z-index:10;'><div style='width:calc(88px*var(--page-scale));height:calc(14px*var(--page-scale));opacity:0.8;background:repeating-linear-gradient(to right,#f3f0ea 0,#f3f0ea 1.5px,transparent 1.5px,transparent 4px,#f3f0ea 4px,#f3f0ea 6.5px,transparent 6.5px,transparent 9px);'></div><div style='font-size:calc(8px*var(--page-scale));font-family:JetBrains Mono,monospace;letter-spacing:0.16em;opacity:0.65;'>" + bcEsc(faceData.isbn || "ISBN 978-0-201-89683-1") + "</div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "couture-taupe") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(32px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;'>" +
                bcPhoto("50% 18%", "0.85", "linear-gradient(180deg,rgba(28,24,22,0.78) 0%,rgba(28,24,22,0.22) 34%,rgba(28,24,22,0.34) 58%,rgba(22,19,17,0.92) 100%)") +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;align-items:flex-start;width:100%;'><div><div style='font-family:Playfair Display,serif;font-size:calc(28px*var(--page-scale));letter-spacing:0.06em;line-height:1;'>L’ATELIER</div><div style='margin-top:6px;font-size:calc(8.5px*var(--page-scale));letter-spacing:0.32em;text-transform:uppercase;color:" + bcAcc + ";'>Haute Couture · Paris</div></div><span style='font-family:Playfair Display,serif;font-size:calc(12px*var(--page-scale));color:" + bcAcc + ";'>N° 28</span></div>" +
                "<div style='position:relative;z-index:10;width:100%;'><div style='width:42px;height:1px;background:" + bcAcc + ";margin-bottom:14px;'></div><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(12.5px*var(--page-scale));line-height:1.68;margin:0;opacity:0.9;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='margin-top:12px;font-size:calc(9px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;color:" + bcAcc + ";'>" + bcEsc(faceData.authorName || "") + "</div><div style='margin-top:18px;padding-top:10px;border-top:1px solid rgba(246,244,239,0.16);display:flex;justify-content:space-between;font-size:calc(8px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.6;'><span>" + bcEsc(faceData.publisherName || "Maison L’Atelier Paris") + "</span><span>" + bcEsc(faceData.isbn || "ISSN 2459-8828") + "</span></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "spatial-navy") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(28px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;'>" +
                bcPhoto("center", "0.45", "linear-gradient(180deg,rgba(6,16,34,0.8) 0%,rgba(6,16,34,0.52) 48%,rgba(5,12,26,0.9) 100%)") +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;font-family:monospace;font-size:calc(8.5px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;padding-bottom:10px;border-bottom:1px solid rgba(124,180,245,0.22);color:" + bcAcc + ";'><span>DOC // " + bcEsc(faceData.isbn || "AUR-WP-2026-04") + "</span><span>v4.2</span></div>" +
                "<div style='position:relative;z-index:10;margin:auto 0;display:flex;flex-direction:column;gap:16px;'><div style='font-family:monospace;font-size:calc(9px*var(--page-scale));letter-spacing:0.16em;line-height:1.9;opacity:0.65;'>LAT 37.7749° N<br/>LON 122.4194° W<br/>ALT 512.4 m MSL<br/>REF PRPA-SPATIAL-CORE</div><div style='padding-left:12px;border-left:2px solid " + bcAcc + ";'><p style='font-size:calc(11.5px*var(--page-scale));line-height:1.68;margin:0;opacity:0.9;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='margin-top:10px;font-family:monospace;font-size:calc(8.5px*var(--page-scale));letter-spacing:0.14em;text-transform:uppercase;color:" + bcAcc + ";'>" + bcEsc(faceData.authorName || "") + "</div></div></div>" +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;font-family:monospace;font-size:calc(8px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;padding-top:10px;border-top:1px solid rgba(124,180,245,0.18);opacity:0.55;'><span>" + bcEsc(faceData.publisherName || "Aurelian Systems") + "</span><span>" + bcEsc(faceData.priceTag || "$45.00 USD") + "</span></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "bistro-obsidian") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(18px*var(--page-scale));display:flex;flex-direction:column;'>" +
                bcPhoto("center", "0.48", "radial-gradient(circle at 50% 50%,rgba(16,12,10,0.62) 0%,rgba(10,8,6,0.84) 75%,rgba(6,5,4,0.92) 100%)") +
                "<div style='position:relative;z-index:10;flex:1;border:1px solid rgba(209,178,114,0.45);background:rgba(10,8,6,0.34);padding:5px;display:flex;flex-direction:column;'><div style='flex:1;border:1px solid rgba(209,178,114,0.2);padding:calc(22px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;'>" +
                "<div style='color:" + bcAcc + ";letter-spacing:0.3em;font-size:calc(13px*var(--page-scale));'>✦ ✦ ✦</div>" +
                "<div><div style='font-family:Playfair Display,serif;font-size:calc(20px*var(--page-scale));letter-spacing:0.16em;color:" + bcAcc + ";'>L’ÉTOILE</div><div style='margin-top:4px;font-size:calc(8px*var(--page-scale));letter-spacing:0.3em;text-transform:uppercase;opacity:0.65;'>Bistro &amp; Wine · Paris</div><div style='width:36px;height:1px;background:" + bcAcc + ";margin:12px auto;opacity:0.6;'></div><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(12px*var(--page-scale));line-height:1.68;margin:0;opacity:0.9;'>" + bcEsc(faceData.paragraph1 || "") + "</p></div>" +
                "<div style='font-size:calc(8px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.62;line-height:1.8;'>14 Rue du Faubourg Saint-Honoré<br/><span style='color:" + bcAcc + ";'>Tue – Sun · 19:00 · " + bcEsc(faceData.priceTag || "€285") + "</span></div>" +
                "</div></div><div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "haven-slate") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(32px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;position:relative;'>" +
                bcPhoto("center", "0.85", "linear-gradient(180deg,rgba(13,20,26,0.72) 0%,rgba(13,20,26,0.18) 36%,rgba(13,20,26,0.45) 60%,rgba(10,16,22,0.94) 100%)") +
                "<div style='position:absolute;left:18px;top:30px;bottom:30px;width:2px;background:" + bcAcc + ";opacity:0.7;z-index:10;'></div>" +
                "<div style='position:relative;z-index:10;padding-left:10px;'><div style='font-size:calc(26px*var(--page-scale));font-weight:300;letter-spacing:0.34em;line-height:1;'>HAVEN</div><div style='margin-top:8px;font-size:calc(8px*var(--page-scale));letter-spacing:0.26em;text-transform:uppercase;color:" + bcAcc + ";'>Coastal Estates · Portfolio 2026</div></div>" +
                "<div style='position:relative;z-index:10;padding-left:10px;'><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(12px*var(--page-scale));line-height:1.65;margin:0 0 16px;opacity:0.88;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='display:flex;justify-content:space-between;align-items:flex-end;padding-top:12px;border-top:1px solid rgba(217,179,132,0.22);'><div style='font-size:calc(8px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.65;line-height:1.7;'>" + bcEsc(faceData.authorName || "Kengo Studio") + "<br/>" + bcEsc(faceData.publisherName || "Haven Private Estates") + "</div><div style='background:#fff;padding:4px 8px;border-radius:1px;text-align:center;'><div style='width:68px;height:12px;background:repeating-linear-gradient(to right,#0d141a 0,#0d141a 1.5px,#fff 1.5px,#fff 3.5px,#0d141a 3.5px,#0d141a 6px,#fff 6px,#fff 8px);'></div><div style='font-size:7px;font-family:monospace;color:#0d141a;margin-top:2px;'>" + bcEsc(faceData.isbn || "HVN-2026-CA") + "</div></div></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "enchanted-plum") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(24px*var(--page-scale));display:flex;flex-direction:column;position:relative;'>" +
                bcPhoto("50% 58%", "0.5", "radial-gradient(circle at 50% 42%,rgba(36,22,48,0.58) 0%,rgba(24,14,34,0.82) 72%,rgba(16,9,24,0.92) 100%)", "transform:scale(1.12);") +
                "<div style='position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(circle at 50% 34%,rgba(244,208,125,0.16) 0%,rgba(244,208,125,0.04) 36%,transparent 66%);'></div>" +
                "<div style='position:relative;z-index:10;flex:1;border:1px solid rgba(244,208,125,0.42);border-radius:999px 999px 10px 10px;padding:calc(28px*var(--page-scale)) calc(20px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;'>" +
                "<div style='padding-top:10px;'><div style='color:" + bcAcc + ";letter-spacing:0.25em;font-size:calc(13px*var(--page-scale));'>✧ ☾ ✧</div><div style='margin-top:6px;font-size:calc(8px*var(--page-scale));letter-spacing:0.26em;text-transform:uppercase;color:" + bcAcc + ";opacity:0.78;'>Woodland Fable</div></div>" +
                "<div><div style='font-family:Playfair Display,serif;font-size:calc(21px*var(--page-scale));line-height:1.15;letter-spacing:0.04em;'>Enchanted Tales</div><div style='margin:10px auto;color:" + bcAcc + ";opacity:0.65;font-size:calc(10px*var(--page-scale));letter-spacing:0.3em;'>— ✿ —</div><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(12px*var(--page-scale));line-height:1.68;margin:0;opacity:0.9;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='margin-top:12px;font-size:calc(8.5px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;color:" + bcAcc + ";opacity:0.82;'>" + bcEsc(faceData.authorName || "Clara & Timothy Nightingale") + "</div></div>" +
                "<div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.65;line-height:1.8;'>First Illustrated Edition · Ages 4–10<br/><span style='color:" + bcAcc + ";'>" + bcEsc(faceData.publisherName || "Fable & Quill Press · London") + "</span></div>" +
                "</div><div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "wild-graphite") {
              var whWin = bcImg
                ? "<div style='position:relative;z-index:10;width:100%;height:38%;margin:calc(10px*var(--page-scale)) 0;overflow:hidden;border:2px solid " + bcAcc + ";box-shadow:0 10px 26px rgba(0,0,0,0.45);'><img src='" + bcEsc(bcImg) + "' alt='Wild Horizons field dispatch' style='width:100%;height:100%;object-fit:cover;object-position:50% 72%;display:block;pointer-events:none;' /></div>"
                : "";
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(28px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;'>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:center;gap:12px;padding-bottom:12px;border-bottom:1px solid rgba(242,197,44,0.32);'><div style='width:18px;height:28px;border:3px solid " + bcAcc + ";flex-shrink:0;'></div><div><div style='font-size:calc(17px*var(--page-scale));font-weight:800;letter-spacing:0.14em;line-height:1;'>WILD HORIZONS</div><div style='margin-top:4px;font-size:calc(8px*var(--page-scale));letter-spacing:0.24em;text-transform:uppercase;opacity:0.75;'>Wildlife Journal · Vol. VI</div></div></div>" +
                whWin +
                "<div style='position:relative;z-index:10;margin:auto 0;'><p style='font-size:calc(11.5px*var(--page-scale));line-height:1.58;margin:0 0 12px;opacity:0.92;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='padding:6px 10px;border-left:3px solid " + bcAcc + ";background:rgba(255,255,255,0.05);font-family:monospace;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.15em;color:" + bcAcc + ";'>" + bcEsc(faceData.headerTag || "4,850M · 600MM F/4 · ISO 800 · LADAKH") + "</div><div style='margin-top:10px;font-size:calc(8px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.7;'>Photo Dispatch — " + bcEsc(faceData.authorName || "Marcus Vance, FRGS") + "</div></div>" +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;align-items:flex-end;gap:10px;padding-top:10px;border-top:1px solid rgba(242,245,247,0.14);'><div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;opacity:0.65;line-height:1.7;'>" + bcEsc(faceData.publisherName || "Wild Horizons Society Press") + "<br/><span style='color:" + bcAcc + ";'>30% Supports Snow Leopard Trust</span></div><div style='background:#fff;padding:4px 8px;border-radius:1px;text-align:center;'><div style='font-size:6.5px;font-weight:700;color:#111;'>" + bcEsc(faceData.priceTag || "USD 9.99") + "</div><div style='width:68px;height:13px;margin:2px 0;background:repeating-linear-gradient(to right,#111 0,#111 1.5px,#fff 1.5px,#fff 3.5px,#111 3.5px,#111 5.5px,#fff 5.5px,#fff 8px);'></div><div style='font-size:6px;font-family:monospace;color:#111;'>" + bcEsc(faceData.isbn || "978-1-84976-552-1") + "</div></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "vertex-indigo") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(28px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;position:relative;'>" +
                bcPhoto("center", "0.38", "linear-gradient(180deg,rgba(13,18,40,0.78) 0%,rgba(13,18,40,0.68) 48%,rgba(9,12,28,0.92) 100%)") +
                "<div style='position:absolute;top:-40px;right:-40px;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,rgba(167,139,250,0.22) 0%,transparent 70%);pointer-events:none;z-index:2;'></div>" +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;align-items:center;'><div style='display:flex;align-items:center;gap:10px;'><div style='width:20px;height:20px;background:linear-gradient(135deg,#a78bfa,#38bdf8);clip-path:polygon(50% 0%,100% 100%,0% 100%);'></div><div><div style='font-size:calc(13px*var(--page-scale));font-weight:700;letter-spacing:0.2em;line-height:1;'>VERTEX</div><div style='font-size:calc(7px*var(--page-scale));letter-spacing:0.28em;text-transform:uppercase;opacity:0.6;margin-top:3px;'>Q3 Report</div></div></div><span style='font-family:monospace;font-size:calc(8px*var(--page-scale));letter-spacing:0.16em;padding:2px 8px;border:1px solid rgba(167,139,250,0.35);color:" + bcAcc + ";border-radius:2px;'>" + bcEsc(faceData.headerTag || "NYSE: VRTX") + "</span></div>" +
                "<div style='position:relative;z-index:10;margin:auto 0;'><div style='display:grid;grid-template-columns:1fr 1fr;gap:10px;'>" +
                "<div style='padding:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(167,139,250,0.22);border-radius:4px;'><div style='font-size:7px;letter-spacing:0.22em;opacity:0.6;'>ARR</div><div style='font-size:calc(18px*var(--page-scale));font-weight:700;margin-top:4px;'>$48.7M</div><div style='font-family:monospace;font-size:8px;color:" + bcAcc + ";margin-top:4px;'>↑ +28.4%</div></div>" +
                "<div style='padding:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(167,139,250,0.22);border-radius:4px;'><div style='font-size:7px;letter-spacing:0.22em;opacity:0.6;'>CUSTOMERS</div><div style='font-size:calc(18px*var(--page-scale));font-weight:700;margin-top:4px;'>3,842</div><div style='font-family:monospace;font-size:8px;color:" + bcAcc + ";margin-top:4px;'>↑ +21.7%</div></div>" +
                "<div style='padding:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(167,139,250,0.22);border-radius:4px;'><div style='font-size:7px;letter-spacing:0.22em;opacity:0.6;'>REVENUE</div><div style='font-size:calc(18px*var(--page-scale));font-weight:700;margin-top:4px;'>$12.9M</div><div style='font-family:monospace;font-size:8px;color:" + bcAcc + ";margin-top:4px;'>↑ +26.3%</div></div>" +
                "<div style='padding:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(167,139,250,0.22);border-radius:4px;'><div style='font-size:7px;letter-spacing:0.22em;opacity:0.6;'>NRR</div><div style='font-size:calc(18px*var(--page-scale));font-weight:700;margin-top:4px;'>118%</div><div style='font-family:monospace;font-size:8px;color:" + bcAcc + ";margin-top:4px;'>↑ +6.5pp</div></div>" +
                "</div><p style='font-size:calc(11px*var(--page-scale));line-height:1.6;margin:14px 0 0;opacity:0.76;'>" + bcEsc(faceData.paragraph1 || "") + "</p></div>" +
                "<div style='position:relative;z-index:10;display:flex;justify-content:space-between;font-family:monospace;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.15em;text-transform:uppercase;padding-top:10px;border-top:1px solid rgba(241,244,255,0.14);opacity:0.55;'><span>" + bcEsc(faceData.publisherName || "Vertex Enterprise Cloud") + "</span><span>" + bcEsc(faceData.priceTag || "Form 10-Q") + "</span></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "chronicle-sepia") {
              var chPlate = bcImg
                ? "<div style='position:relative;z-index:10;margin:calc(8px*var(--page-scale)) 0;padding:4px;border:1px solid " + bcFg + ";background:#efe5cf;'><div style='width:100%;height:calc(142px*var(--page-scale));overflow:hidden;border:1px solid rgba(31,26,20,0.45);'><img src='" + bcEsc(bcImg) + "' alt='London archival engraving' style='width:100%;height:100%;object-fit:cover;object-position:center;transform:scale(1.06);display:block;filter:sepia(0.25) contrast(1.05);pointer-events:none;' /></div><div style='font-size:calc(6.5px*var(--page-scale));font-style:italic;letter-spacing:0.12em;text-transform:uppercase;text-align:center;padding-top:4px;opacity:0.75;'>London · St. Paul&#39;s Cathedral &amp; Thames Bridge, 1920</div></div>"
                : "";
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;text-align:left;font-family:Playfair Display,Georgia,serif;'>" +
                "<div style='position:relative;z-index:10;border-top:2px solid " + bcFg + ";border-bottom:1px solid " + bcFg + ";padding:8px 0;text-align:center;'><div style='font-size:calc(21px*var(--page-scale));font-weight:700;letter-spacing:0.06em;line-height:1;'>The Chronicle</div><div style='margin-top:6px;padding-top:4px;border-top:1px solid rgba(31,26,20,0.35);display:flex;justify-content:space-between;font-size:calc(7px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span>Est. 1810</span><span>Tuesday, May 18, 1920</span><span>" + bcEsc(faceData.priceTag || "One Penny") + "</span></div></div>" +
                chPlate +
                "<div style='position:relative;z-index:10;display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:auto 0;padding:8px 0;'><div style='padding-right:10px;border-right:1px solid rgba(31,26,20,0.28);'><div style='font-size:7.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;padding-bottom:4px;border-bottom:1px solid rgba(31,26,20,0.25);margin-bottom:6px;'>Editorial Notice</div><p style='font-size:calc(9.5px*var(--page-scale));line-height:1.52;margin:0;opacity:0.88;'>" + bcEsc(faceData.paragraph1 || "") + "</p><div style='font-size:7.5px;font-style:italic;margin-top:6px;opacity:0.7;'>" + bcEsc(faceData.authorName || "A. Sterling, Editor") + "</div></div><div><div style='font-size:7.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;padding-bottom:4px;border-bottom:1px solid rgba(31,26,20,0.25);margin-bottom:6px;'>Postal Rates</div><div style='font-size:calc(8.5px*var(--page-scale));line-height:1.6;opacity:0.86;'>London Daily · 1d<br/>Inland Post · 1½d<br/>Imperial Mail · 2d<br/>Air-Mail Paris · 6d</div><div style='font-size:7px;letter-spacing:0.14em;margin-top:6px;padding-top:4px;border-top:1px solid rgba(31,26,20,0.22);opacity:0.7;'>" + bcEsc(faceData.isbn || "ISSN 0963-1810") + "</div></div></div>" +
                "<div style='position:relative;z-index:10;border:1px solid " + bcFg + ";padding:8px 12px;text-align:center;'><div style='font-size:7.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;'>" + bcEsc(faceData.publisherName || "The Chronicle Printing House") + "</div><div style='font-size:7px;letter-spacing:0.12em;opacity:0.75;margin-top:2px;'>142 Fleet Street, Ludgate Circus, London EC4</div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "nordic-sand") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(30px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;'>" +
                bcPhoto("38% center", "0.62", "radial-gradient(circle at 50% 48%,rgba(232,223,207,0.82) 0%,rgba(226,216,198,0.58) 54%,rgba(214,202,182,0.72) 100%)") +
                "<div style='position:relative;z-index:10;width:100%;display:flex;justify-content:space-between;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.24em;text-transform:uppercase;opacity:0.75;'><span>Stockholm</span><span>Copenhagen</span></div>" +
                "<div style='position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;gap:20px;'><div style='width:calc(104px*var(--page-scale));height:calc(104px*var(--page-scale));border-radius:50%;border:1px solid " + bcFg + ";background:rgba(241,235,223,0.42);backdrop-filter:blur(1px);display:flex;flex-direction:column;align-items:center;justify-content:center;'><span style='font-size:calc(24px*var(--page-scale));font-weight:300;letter-spacing:0.2em;padding-left:0.2em;line-height:1;'>N</span><span style='width:36px;height:1px;background:" + bcFg + ";margin:7px 0;'></span><span style='font-size:calc(24px*var(--page-scale));font-weight:300;letter-spacing:0.2em;padding-left:0.2em;line-height:1;'>E</span></div><div><div style='font-size:calc(10px*var(--page-scale));font-weight:500;letter-spacing:0.24em;text-transform:uppercase;'>" + bcEsc(faceData.title || "Nordic Essentials") + "</div><p style='font-size:calc(11px*var(--page-scale));line-height:1.6;margin:6px 0 0;opacity:0.78;'>" + bcEsc(faceData.paragraph1 || "Inspired by nature. Made for modern life.") + "</p></div></div>" +
                "<div style='position:relative;z-index:10;width:100%;display:flex;justify-content:space-between;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;opacity:0.65;padding-top:10px;border-top:1px solid rgba(44,39,31,0.18);'><span>Birger Jarlsgatan 18</span><span>Collection 2026</span></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "metropolis-steel") {
              var mpPhoto = bcImg
                ? "<img src='" + bcEsc(bcImg) + "' alt='' aria-hidden='true' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top;opacity:0.5;pointer-events:none;z-index:0;' /><div style='position:absolute;inset:0;pointer-events:none;z-index:0;background:linear-gradient(155deg,rgba(10,24,42,0.88) 0%,rgba(12,30,51,0.52) 48%,rgba(10,22,38,0.82) 100%);'></div>"
                : "";
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(30px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;text-align:left;'>" +
                mpPhoto +
                "<div style='position:absolute;inset:0;background:linear-gradient(135deg,rgba(77,163,232,0.42) 0%,rgba(215,221,228,0.5) 100%);clip-path:polygon(100% 31%,100% 34%,16% 100%,12.5% 100%);pointer-events:none;z-index:1;'></div>" +
                "<div style='position:absolute;inset:0;background:linear-gradient(135deg,#d7dde4 0%,#b3bdc8 55%,#8f9ba8 100%);clip-path:polygon(100% 34%,100% 100%,16% 100%);pointer-events:none;z-index:2;'></div>" +
                "<div style='position:relative;z-index:10;max-width:78%;'>" +
                "<div style='display:flex;align-items:center;gap:10px;margin-bottom:14px;'>" +
                "<div style='width:calc(32px*var(--page-scale));height:calc(32px*var(--page-scale));border:1px solid rgba(201,209,218,0.5);background:rgba(77,163,232,0.12);border-radius:2px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:calc(14px*var(--page-scale));'>M</div>" +
                "<div style='line-height:1.1;'><div style='font-size:calc(11px*var(--page-scale));font-weight:700;letter-spacing:0.26em;text-transform:uppercase;'>Metropolis</div><div style='font-size:calc(8px*var(--page-scale));letter-spacing:0.28em;text-transform:uppercase;opacity:0.75;margin-top:2px;'>Enterprises</div></div></div>" +
                "<div style='width:38px;height:2px;background:#4da3e8;margin-bottom:14px;'></div>" +
                "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.6;margin:0;opacity:0.86;max-width:26ch;'>" + bcEsc(faceData.paragraph1 || "Building the future through clean energy, mobility, and global infrastructure.") + "</p></div>" +
                "<div style='position:relative;z-index:10;align-self:flex-end;text-align:right;color:#0c1e33;'>" +
                "<div style='font-size:calc(8px*var(--page-scale));font-weight:700;letter-spacing:0.2em;text-transform:uppercase;line-height:1.75;'>Strategic Growth<br/>Innovative Solutions<br/>Global Impact</div>" +
                "<div style='width:32px;height:1.5px;background:rgba(12,30,51,0.4);margin:9px 0 8px auto;'></div>" +
                "<div style='font-size:calc(7.5px*var(--page-scale));font-weight:600;letter-spacing:0.2em;text-transform:uppercase;opacity:0.75;'>" + bcEsc(faceData.footerNote || "LSE: MTP · NYSE: MTPE") + "</div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "toscana-terracotta") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:#261810;padding:calc(30px*var(--page-scale));display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;'>" +
                bcPhoto("center", "0.85", "radial-gradient(circle at 50% 50%,rgba(42,22,12,0.34) 0%,rgba(28,14,8,0.7) 100%)") +
                "<div style='position:relative;z-index:10;width:92%;height:88%;background:#f2e6d0;border-radius:4px;padding:6px;box-shadow:0 18px 40px rgba(0,0,0,0.45);box-sizing:border-box;'>" +
                "<div style='width:100%;height:100%;border:1.5px solid #c46d45;border-radius:2px;padding:calc(20px*var(--page-scale)) calc(18px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;position:relative;box-sizing:border-box;'>" +
                "<div style='width:100%;'><div style='font-size:calc(7.5px*var(--page-scale));font-weight:700;letter-spacing:0.24em;text-transform:uppercase;color:#c46d45;'>" + bcEsc(faceData.headerTag || "Ricette della Tradizione") + "</div><div style='display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px;opacity:0.6;'><span style='width:26px;height:1px;background:#c46d45;'></span><span style='width:5px;height:5px;background:#c46d45;transform:rotate(45deg);'></span><span style='width:26px;height:1px;background:#c46d45;'></span></div></div>" +
                "<div style='margin:auto 0;'><div style='font-family:Playfair Display,Georgia,serif;font-size:calc(19px*var(--page-scale));font-weight:700;letter-spacing:0.08em;text-transform:uppercase;line-height:1.1;'>Il Forno</div><div style='font-family:Playfair Display,Georgia,serif;font-size:calc(10px*var(--page-scale));font-style:italic;letter-spacing:0.14em;opacity:0.75;margin-top:2px;'>della Toscana</div><p style='font-family:Playfair Display,Georgia,serif;font-size:calc(11.5px*var(--page-scale));font-style:italic;line-height:1.6;margin:12px auto 8px;opacity:0.86;max-width:22ch;'>\u201C" + bcEsc(faceData.paragraph1 || "La buona tavola è il cuore della casa.") + "\u201D</p><div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.65;'>" + bcEsc(faceData.authorName || "Nonna Beatrice & Marco") + "</div></div>" +
                "<div style='width:100%;padding-top:10px;border-top:1px solid rgba(196,109,69,0.35);display:flex;justify-content:space-between;font-size:calc(7px*var(--page-scale));font-weight:600;letter-spacing:0.18em;text-transform:uppercase;opacity:0.75;'><span>Chianti</span><span>Est. 1934</span><span>Firenze</span></div>" +
                "<div style='position:absolute;bottom:-20px;left:50%;transform:translateX(-50%);width:46px;height:46px;border-radius:50%;background:#b85c36;border:2px solid #f2e6d0;box-shadow:0 6px 14px rgba(0,0,0,0.38);color:#f7eee0;display:flex;align-items:center;justify-content:center;font-size:6px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;line-height:1.25;'>Cucina<br/>1934</div>" +
                "</div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "amalfi-turquoise") {
              var amStrip = bcImg
                ? "<div style='position:relative;z-index:10;width:100%;margin:calc(10px*var(--page-scale)) 0;padding:4px;background:rgba(255,255,255,0.92);border:1px solid rgba(15,41,61,0.18);box-sizing:border-box;'><div style='width:100%;height:calc(142px*var(--page-scale));overflow:hidden;'><img src='" + bcEsc(bcImg) + "' alt='Amalfi Coast' style='width:100%;height:100%;object-fit:cover;object-position:50% 56%;display:block;pointer-events:none;' /></div></div>"
                : "";
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:linear-gradient(155deg,#f6efe2 0%,#ede3d0 100%);color:#0f293d;padding:calc(28px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;text-align:left;'>" +
                "<div style='position:relative;z-index:10;width:100%;display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid rgba(15,41,61,0.18);'><div><div style='font-size:calc(8px*var(--page-scale));font-weight:700;letter-spacing:0.24em;text-transform:uppercase;color:#0d5c6e;'>Carte Postale</div><div style='font-size:calc(7px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;opacity:0.55;margin-top:2px;'>Positano · Isola di Capri</div></div>" +
                "<div style='width:calc(42px*var(--page-scale));height:calc(50px*var(--page-scale));padding:3px;border:1px dashed #0d5c6e;background:#faf7f1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;box-sizing:border-box;'><div style='width:100%;height:62%;background:linear-gradient(160deg,#16869b,#0b3c53);color:#faf7f1;display:flex;align-items:center;justify-content:center;font-size:6px;font-weight:700;letter-spacing:0.12em;'>40\u00b0N</div><div style='font-size:5.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#0f293d;'>Italia</div></div></div>" +
                amStrip +
                "<div style='position:relative;z-index:10;display:grid;grid-template-columns:1.1fr 0.9fr;gap:14px;margin:auto 0;padding:8px 0;'>" +
                "<div style='padding-right:12px;border-right:1px solid rgba(15,41,61,0.18);'><div style='font-family:Playfair Display,Georgia,serif;font-size:calc(15px*var(--page-scale));font-weight:600;line-height:1.15;'>Amalfi Coast<br/><span style='color:#c29e53;'>&amp; Capri</span></div><p style='font-family:Playfair Display,Georgia,serif;font-size:calc(10px*var(--page-scale));font-style:italic;line-height:1.52;margin:8px 0;opacity:0.8;'>\u201C" + bcEsc(faceData.paragraph1 || "Clifftop villages, turquoise seas, private coves & timeless Italian beauty.") + "\u201D</p><div style='font-size:7px;letter-spacing:0.18em;text-transform:uppercase;opacity:0.6;'>" + bcEsc(faceData.authorName || "Matteo Rossi · Sorrento") + "</div></div>" +
                "<div style='display:flex;flex-direction:column;justify-content:center;gap:10px;font-size:calc(8.5px*var(--page-scale));'><div style='padding-bottom:3px;border-bottom:1px solid rgba(15,41,61,0.28);font-weight:500;'>" + bcEsc(faceData.publisherName || "Tuscany Publishing") + "</div><div style='padding-bottom:3px;border-bottom:1px solid rgba(15,41,61,0.28);opacity:0.8;'>Via dei Mulini, Positano</div><div style='padding-bottom:3px;border-bottom:1px solid rgba(15,41,61,0.28);opacity:0.8;'>84017 Salerno · Italia</div><div style='font-size:7px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:#c82b6e;'>Par Avion · Summer 2026</div></div></div>" +
                "<div style='position:relative;z-index:10;width:100%;'><div style='width:100%;height:3px;display:flex;margin-bottom:8px;'><div style='width:66%;background:#0d5c6e;'></div><div style='width:34%;background:#c29e53;'></div></div><div style='display:flex;justify-content:space-between;font-size:calc(7.5px*var(--page-scale));font-weight:600;letter-spacing:0.2em;text-transform:uppercase;opacity:0.7;'><span>Live La Dolce Vita</span><span>" + bcEsc(faceData.isbn || "ISBN 978-88-341-9982-3") + "</span></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "nexus-cyber") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(30px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;position:relative;overflow:hidden;'>" +
                bcPhoto("center", "0.45", "radial-gradient(circle at 50% 45%,rgba(8,12,26,0.48) 0%,rgba(6,9,20,0.82) 72%,rgba(4,6,14,0.94) 100%)") +
                "<div style='position:absolute;inset:0;background:radial-gradient(circle at 50% 48%,rgba(34,211,238,0.16) 0%,rgba(124,58,237,0.12) 34%,transparent 66%);pointer-events:none;z-index:2;'></div>" +
                "<div style='position:relative;z-index:10;width:100%;display:flex;justify-content:space-between;font-family:monospace;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.22em;text-transform:uppercase;opacity:0.65;'><span>Series-A Deck</span><span style='color:#22d3ee;'>FY 2026</span></div>" +
                "<div style='position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;margin:auto 0;width:100%;'>" +
                "<div style='position:relative;width:calc(154px*var(--page-scale));height:calc(154px*var(--page-scale));display:flex;align-items:center;justify-content:center;'>" +
                "<div style='position:absolute;inset:0;border-radius:50%;border:1px dashed rgba(34,211,238,0.38);'></div>" +
                "<div style='position:absolute;inset:18px;border-radius:50%;border:1px solid rgba(139,92,246,0.48);'></div>" +
                "<div style='position:absolute;inset:36px;border-radius:50%;border:1px solid rgba(244,247,255,0.35);'></div>" +
                "<span style='position:absolute;top:-3px;left:50%;transform:translateX(-50%);width:7px;height:7px;border-radius:50%;background:#22d3ee;box-shadow:0 0 10px #22d3ee;'></span>" +
                "<span style='font-size:calc(32px*var(--page-scale));font-weight:800;letter-spacing:0.06em;background:linear-gradient(135deg,#22d3ee,#8b5cf6);-webkit-background-clip:text;color:transparent;'>N</span></div>" +
                "<div style='font-size:calc(13px*var(--page-scale));font-weight:700;letter-spacing:0.28em;text-transform:uppercase;margin-top:14px;'>Nexus</div>" +
                "<div style='font-size:calc(8.5px*var(--page-scale));font-weight:600;letter-spacing:0.34em;text-transform:uppercase;color:#22d3ee;margin-top:3px;'>Cognition</div>" +
                "<p style='font-size:calc(10.5px*var(--page-scale));line-height:1.6;margin:10px auto 0;opacity:0.76;max-width:26ch;'>" + bcEsc(faceData.paragraph1 || "Advancing intelligence. Transforming enterprise decisions.") + "</p>" +
                "<div style='width:100%;max-width:240px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:16px;font-family:monospace;font-size:6.5px;letter-spacing:0.12em;text-transform:uppercase;opacity:0.65;'><div><span style='display:block;color:#22d3ee;'>01</span>Insights</div><div><span style='display:block;color:#38bdf8;'>02</span>Adapt</div><div><span style='display:block;color:#6366f1;'>03</span>Scale</div><div><span style='display:block;color:#8b5cf6;'>04</span>Secure</div></div></div>" +
                "<div style='position:relative;z-index:10;width:100%;'><div style='width:100%;height:1px;background:linear-gradient(90deg,transparent,#22d3ee,#8b5cf6,transparent);margin-bottom:9px;'></div><div style='display:flex;justify-content:space-between;font-family:monospace;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.6;'><span>San Francisco</span><span>" + bcEsc(faceData.priceTag || "Series-A · $25M") + "</span></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "veridian-emerald") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(30px*var(--page-scale)) calc(28px*var(--page-scale)) calc(30px*var(--page-scale)) calc(34px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;text-align:left;'>" +
                bcPhoto("center", "0.32", "linear-gradient(160deg,rgba(6,24,19,0.82) 0%,rgba(5,18,14,0.78) 52%,rgba(4,14,11,0.92) 100%)") +
                "<div style='position:absolute;top:0;bottom:0;left:0;width:4px;background:linear-gradient(180deg,#34d399,#10b981,#065f46);z-index:10;'></div>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:center;gap:10px;'><div style='width:32px;height:32px;border:1px solid rgba(16,185,129,0.55);background:rgba(16,185,129,0.1);border-radius:4px;display:flex;align-items:center;justify-content:center;color:#34d399;font-weight:700;font-size:13px;'>V</div><div style='line-height:1.1;'><div style='font-size:calc(11px*var(--page-scale));font-weight:600;letter-spacing:0.22em;text-transform:uppercase;'>Veridian</div><div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.26em;text-transform:uppercase;opacity:0.65;margin-top:2px;'>Enterprises</div></div></div>" +
                "<div style='position:relative;z-index:10;margin:auto 0;width:100%;'><div style='font-size:calc(7.5px*var(--page-scale));font-weight:600;letter-spacing:0.24em;text-transform:uppercase;color:#34d399;margin-bottom:10px;'>Five Core Values</div>" +
                "<div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(239,247,244,0.1);'><span style='font-size:calc(10.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span style='color:#10b981;font-family:monospace;font-size:8px;margin-right:10px;'>01</span>Integrity</span><span style='font-family:Georgia,serif;font-style:italic;font-size:9.5px;opacity:0.65;'>Always</span></div>" +
                "<div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(239,247,244,0.1);'><span style='font-size:calc(10.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span style='color:#10b981;font-family:monospace;font-size:8px;margin-right:10px;'>02</span>Respect</span><span style='font-family:Georgia,serif;font-style:italic;font-size:9.5px;opacity:0.65;'>Everyone</span></div>" +
                "<div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(239,247,244,0.1);'><span style='font-size:calc(10.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span style='color:#10b981;font-family:monospace;font-size:8px;margin-right:10px;'>03</span>Accountability</span><span style='font-family:Georgia,serif;font-style:italic;font-size:9.5px;opacity:0.65;'>Own It</span></div>" +
                "<div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(239,247,244,0.1);'><span style='font-size:calc(10.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span style='color:#10b981;font-family:monospace;font-size:8px;margin-right:10px;'>04</span>Innovation</span><span style='font-family:Georgia,serif;font-style:italic;font-size:9.5px;opacity:0.65;'>Together</span></div>" +
                "<div style='display:flex;justify-content:space-between;padding:8px 0;'><span style='font-size:calc(10.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;'><span style='color:#10b981;font-family:monospace;font-size:8px;margin-right:10px;'>05</span>Excellence</span><span style='font-family:Georgia,serif;font-style:italic;font-size:9.5px;opacity:0.65;'>Every Day</span></div></div>" +
                "<div style='position:relative;z-index:10;width:100%;'><p style='font-size:calc(10px*var(--page-scale));line-height:1.5;margin:0 0 10px;opacity:0.7;'>" + bcEsc(faceData.paragraph1 || "Our foundation. Our responsibility. Our enterprise.") + "</p><div style='padding-top:9px;border-top:1px solid rgba(16,185,129,0.25);display:flex;justify-content:space-between;font-family:monospace;font-size:calc(7px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.6;'><span>SOC 2 Type II · ISO 27001</span><span>" + bcEsc(faceData.priceTag || "Rev. 2026") + "</span></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "balbianello-gold") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(20px*var(--page-scale));display:flex;position:relative;overflow:hidden;'>" +
                bcPhoto("50% 40%", "0.5", "linear-gradient(180deg,rgba(10,18,34,0.76) 0%,rgba(10,18,34,0.5) 45%,rgba(8,14,28,0.88) 100%)") +
                "<div style='position:relative;z-index:10;width:100%;height:100%;border:1px solid rgba(212,174,94,0.45);padding:calc(26px*var(--page-scale)) calc(18px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;box-sizing:border-box;'>" +
                "<div style='font-size:calc(8px*var(--page-scale));letter-spacing:0.26em;text-transform:uppercase;color:#d4ae5e;'>" + bcEsc(faceData.headerTag || "June 21 · Lake Como") + "</div>" +
                "<div style='display:flex;flex-direction:column;align-items:center;margin:auto 0;gap:24px;'>" +
                "<div style='position:relative;width:calc(104px*var(--page-scale));height:calc(104px*var(--page-scale));display:flex;align-items:center;justify-content:center;'>" +
                "<div style='position:absolute;inset:6px;border:1px solid #d4ae5e;background:rgba(212,174,94,0.06);transform:rotate(45deg);'></div>" +
                "<div style='position:absolute;inset:14px;border:1px solid rgba(212,174,94,0.45);transform:rotate(45deg);'></div>" +
                "<div style='position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;'><span style='width:5px;height:5px;border-radius:50%;background:#d4ae5e;margin-bottom:5px;'></span><span style='font-family:Playfair Display,Georgia,serif;font-size:calc(22px*var(--page-scale));letter-spacing:0.06em;line-height:1;color:#e8cb82;'>VB</span></div></div>" +
                "<div><div style='font-family:Playfair Display,Georgia,serif;font-size:calc(11.5px*var(--page-scale));letter-spacing:0.24em;text-transform:uppercase;color:#e8cb82;'>Villa Balbianello</div><p style='font-family:Playfair Display,Georgia,serif;font-size:calc(10.5px*var(--page-scale));font-style:italic;line-height:1.6;margin:8px auto 0;opacity:0.8;max-width:24ch;'>" + bcEsc(faceData.paragraph1 || "Strictly by personal invitation. Black Tie / Couture Evening.") + "</p></div></div>" +
                "<div style='width:100%;padding-top:10px;border-top:1px solid rgba(212,174,94,0.28);'><div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;opacity:0.75;'>" + bcEsc(faceData.publisherName || "Villa del Balbianello · Tremezzina") + "</div><div style='font-size:calc(7px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;opacity:0.55;margin-top:3px;'>" + bcEsc(faceData.footerNote || "rsvp@balbianellogala.it") + "</div></div>" +
                "</div><div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "philharmonic-brass") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;position:relative;overflow:hidden;box-sizing:border-box;'>" +
                bcPhoto("center", "0.38", "radial-gradient(circle at 50% 45%,rgba(20,16,12,0.58) 0%,rgba(12,10,8,0.86) 76%,rgba(8,7,6,0.94) 100%)") +
                "<div style='position:absolute;top:16px;left:16px;width:14px;height:14px;border-top:1px solid rgba(201,168,97,0.55);border-left:1px solid rgba(201,168,97,0.55);z-index:2;'></div>" +
                "<div style='position:absolute;top:16px;right:16px;width:14px;height:14px;border-top:1px solid rgba(201,168,97,0.55);border-right:1px solid rgba(201,168,97,0.55);z-index:2;'></div>" +
                "<div style='position:absolute;bottom:16px;left:16px;width:14px;height:14px;border-bottom:1px solid rgba(201,168,97,0.55);border-left:1px solid rgba(201,168,97,0.55);z-index:2;'></div>" +
                "<div style='position:absolute;bottom:16px;right:16px;width:14px;height:14px;border-bottom:1px solid rgba(201,168,97,0.55);border-right:1px solid rgba(201,168,97,0.55);z-index:2;'></div>" +
                "<div style='position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;'><div style='font-size:calc(7.5px*var(--page-scale));letter-spacing:0.3em;text-transform:uppercase;color:#c9a861;'>" + bcEsc(faceData.headerTag || "SEASON 2024 / 2025") + "</div><div style='width:32px;height:1px;background:rgba(201,168,97,0.45);margin-top:8px;'></div></div>" +
                "<div style='position:relative;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;width:76%;max-width:230px;padding:calc(38px*var(--page-scale)) calc(24px*var(--page-scale)) calc(30px*var(--page-scale));border:1px solid rgba(201,168,97,0.5);border-radius:999px 999px 4px 4px;background:linear-gradient(180deg,rgba(201,168,97,0.08) 0%,rgba(201,168,97,0.01) 100%);box-sizing:border-box;'>" +
                "<div style='position:absolute;inset:6px;border:1px solid rgba(201,168,97,0.2);border-radius:999px 999px 2px 2px;pointer-events:none;'></div>" +
                "<span style='width:6px;height:6px;border-radius:50%;background:#c9a861;margin-bottom:12px;'></span>" +
                "<div style='font-family:Playfair Display,Georgia,serif;font-size:calc(28px*var(--page-scale));letter-spacing:0.18em;line-height:1;padding-left:0.18em;color:#dfc07b;'>RPO</div>" +
                "<div style='display:flex;flex-direction:column;gap:3px;width:54px;margin:16px 0;opacity:0.55;'><div style='height:1px;background:#c9a861;'></div><div style='height:1px;background:#c9a861;'></div><div style='height:1px;background:#c9a861;'></div></div>" +
                "<div style='font-size:calc(8px*var(--page-scale));letter-spacing:0.26em;text-transform:uppercase;opacity:0.75;margin-bottom:12px;'>Official Programme</div>" +
                "<p style='font-family:Playfair Display,Georgia,serif;font-style:italic;font-size:calc(10.5px*var(--page-scale));line-height:1.55;opacity:0.8;max-width:20ch;margin:0;'>&ldquo;" + bcEsc(faceData.paragraph1 || "A symphony must be like the world. It must contain everything.") + "&rdquo;</p></div>" +
                "<div style='position:relative;z-index:10;width:100%;padding-top:12px;border-top:1px dashed rgba(201,168,97,0.38);'><div style='display:flex;justify-content:space-between;align-items:center;font-size:calc(7.5px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;'><span style='opacity:0.75;'>" + bcEsc(faceData.footerNote || "Royal Albert Hall · London") + "</span><span style='color:#dfc07b;'>" + bcEsc(faceData.priceTag || "£15.00") + "</span></div><div style='font-size:calc(6.5px*var(--page-scale));letter-spacing:0.2em;text-transform:uppercase;opacity:0.45;margin-top:6px;'>" + bcEsc(faceData.publisherName || "Royal Concert Hall Press") + "</div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "cyberblade-violet") {
              var cbBars = "";
              var cbWidths = [2,1,3,1,1,2,1,3,2,1,1,2,3,1,2,1];
              for (var cbi = 0; cbi < cbWidths.length; cbi++) {
                cbBars += "<span style='display:block;background:#09060f;width:" + cbWidths[cbi] + "px;'></span>";
              }
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(20px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;box-sizing:border-box;'>" +
                bcPhoto("center", "0.5", "linear-gradient(160deg,rgba(16,6,26,0.72) 0%,rgba(9,6,15,0.55) 48%,rgba(28,6,18,0.86) 100%)") +
                "<div style='position:absolute;left:-64px;right:-64px;top:44%;height:2px;transform:rotate(-16deg);background:linear-gradient(90deg,transparent 0%,#ef233c 25%,#a855f7 65%,transparent 100%);box-shadow:0 0 18px rgba(168,85,247,0.75);pointer-events:none;z-index:2;'></div>" +
                "<div style='position:absolute;left:-64px;right:-64px;top:45.5%;height:28px;transform:rotate(-16deg);background:linear-gradient(90deg,transparent 0%,#a855f7 45%,#ef233c 80%,transparent 100%);opacity:0.15;pointer-events:none;z-index:2;'></div>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:flex-start;justify-content:space-between;width:100%;'><div style='background:#ffffff;color:#09060f;padding:4px 8px;font-size:calc(8px*var(--page-scale));font-weight:900;letter-spacing:0.16em;line-height:1.15;text-align:left;'>SH&#332;NEN<br>NEXT</div><div style='text-align:right;'><div style='font-size:calc(11px*var(--page-scale));font-weight:900;letter-spacing:0.18em;color:#ef233c;'>VOL. 01</div><div style='font-size:calc(9px*var(--page-scale));letter-spacing:0.22em;color:#c084fc;opacity:0.85;margin-top:2px;'>&#26410;&#26469;&#26481;&#20140;</div></div></div>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:auto 0;width:100%;'>" +
                "<div style='flex:1;text-align:left;padding:calc(16px*var(--page-scale));border:2px solid #f5f2ff;background:rgba(9,6,15,0.88);box-shadow:5px 5px 0 #ef233c;'>" +
                "<div style='font-family:monospace;font-size:calc(8px*var(--page-scale));letter-spacing:0.22em;color:#c084fc;margin-bottom:6px;'>RAIKIRI · 12,000V</div>" +
                "<div style='font-size:calc(20px*var(--page-scale));font-weight:900;font-style:italic;letter-spacing:-0.02em;line-height:0.95;color:#fff;text-transform:uppercase;'>" + bcEsc(faceData.title || "CYBER BLADE") + "</div>" +
                "<div style='font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:0.2em;color:#ef233c;margin-top:4px;'>NEON NEMESIS</div>" +
                "<p style='font-size:calc(10.5px*var(--page-scale));line-height:1.45;opacity:0.85;margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(168,85,247,0.35);'>" + bcEsc(faceData.paragraph1 || "The future is cut in violet lightning.") + "</p></div>" +
                "<div style='display:flex;flex-direction:column;align-items:center;'><span style='font-size:calc(36px*var(--page-scale));font-weight:900;line-height:1;color:#ef233c;'>&#26028;</span><span style='font-family:monospace;font-size:calc(7px*var(--page-scale));letter-spacing:0.22em;opacity:0.6;margin-top:6px;'>MACH 2.8</span></div></div>" +
                "<div style='position:relative;z-index:10;width:100%;background:#f5f2ff;color:#09060f;padding:calc(10px*var(--page-scale)) calc(14px*var(--page-scale));display:flex;align-items:center;justify-content:space-between;box-sizing:border-box;'>" +
                "<div style='text-align:left;'><div style='font-size:calc(11px*var(--page-scale));font-weight:900;line-height:1;'>" + bcEsc(faceData.priceTag || "¥630") + "</div><div style='font-family:monospace;font-size:calc(6.5px*var(--page-scale));letter-spacing:0.12em;text-transform:uppercase;opacity:0.65;margin-top:3px;'>" + bcEsc(faceData.publisherName || "Studio Mirai Tokyo") + "</div></div>" +
                "<div style='display:flex;flex-direction:column;align-items:flex-end;'><div style='display:flex;align-items:stretch;gap:2px;height:18px;'>" + cbBars + "</div><div style='font-family:monospace;font-size:calc(6px*var(--page-scale));letter-spacing:0.12em;opacity:0.75;margin-top:3px;'>" + bcEsc(faceData.isbn || "978-4-08-872911-3") + "</div></div></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }
            if (bcId === "apex-crimson") {
              return bcWrap(
                "<div class='leaf-face " + sideClass + " cover-back-outer is-cover' style='background:" + bcBg + ";color:" + bcFg + ";padding:calc(24px*var(--page-scale));display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;box-sizing:border-box;'>" +
                bcPhoto("center", "0.38", "linear-gradient(180deg,rgba(14,14,16,0.78) 0%,rgba(16,14,16,0.56) 46%,rgba(10,10,12,0.92) 100%)", "filter:grayscale(1) contrast(1.25);") +
                "<div style='position:absolute;inset:0;background-image:repeating-linear-gradient(135deg,#ffffff 0px,#ffffff 1px,transparent 1px,transparent 8px);opacity:0.06;pointer-events:none;z-index:2;'></div>" +
                "<div style='position:absolute;top:0;left:0;right:0;height:4px;background:#dc2626;z-index:3;'></div>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:center;justify-content:space-between;padding-top:4px;'><span style='font-size:calc(8.5px*var(--page-scale));font-weight:700;letter-spacing:0.26em;text-transform:uppercase;opacity:0.8;'>" + bcEsc(faceData.headerTag || "APEX MOTORWORKS") + "</span><span style='font-family:monospace;font-size:calc(8px*var(--page-scale));letter-spacing:0.18em;padding:2px 8px;border:1px solid rgba(220,38,38,0.65);color:#fca5a5;'>" + bcEsc(faceData.isbn || "001 / 300") + "</span></div>" +
                "<div style='position:relative;z-index:10;margin:auto 0;width:100%;display:flex;flex-direction:column;gap:16px;'>" +
                "<div style='position:relative;padding:calc(22px*var(--page-scale)) calc(20px*var(--page-scale));border:1px solid rgba(229,231,235,0.28);background:linear-gradient(145deg,rgba(255,255,255,0.06) 0%,rgba(255,255,255,0.015) 100%);text-align:left;'>" +
                "<span style='position:absolute;top:8px;left:8px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.3);'></span><span style='position:absolute;top:8px;right:8px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.3);'></span><span style='position:absolute;bottom:8px;left:8px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.3);'></span><span style='position:absolute;bottom:8px;right:8px;width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,0.3);'></span>" +
                "<div style='font-family:monospace;font-size:calc(7px*var(--page-scale));letter-spacing:0.24em;text-transform:uppercase;opacity:0.55;margin-bottom:8px;'>LIMITED PRODUCTION · CHASSIS PLAQUE</div>" +
                "<div style='font-size:calc(28px*var(--page-scale));font-weight:900;font-style:italic;letter-spacing:-0.03em;line-height:1;'>GT-<span style='color:#dc2626;'>R</span></div>" +
                "<p style='font-size:calc(10px*var(--page-scale));letter-spacing:0.04em;opacity:0.7;margin:10px 0 0;'>" + bcEsc(faceData.paragraph1 || "Limited production. Unlimited potential.") + "</p></div>" +
                "<div style='display:flex;justify-content:space-between;border-top:1px solid rgba(229,231,235,0.16);border-bottom:1px solid rgba(229,231,235,0.16);padding:12px 0;'>" +
                "<div style='flex:1;text-align:left;'><div style='font-family:monospace;font-size:calc(6.5px*var(--page-scale));letter-spacing:0.18em;opacity:0.45;'>0&#8211;100</div><div style='font-size:calc(13px*var(--page-scale));font-weight:700;margin-top:2px;'>2.5s</div></div>" +
                "<div style='flex:1;text-align:center;border-left:1px solid rgba(229,231,235,0.12);border-right:1px solid rgba(229,231,235,0.12);'><div style='font-family:monospace;font-size:calc(6.5px*var(--page-scale));letter-spacing:0.18em;opacity:0.45;'>POWER</div><div style='font-size:calc(13px*var(--page-scale));font-weight:700;color:#ef4444;margin-top:2px;'>1,050 HP</div></div>" +
                "<div style='flex:1;text-align:right;'><div style='font-family:monospace;font-size:calc(6.5px*var(--page-scale));letter-spacing:0.18em;opacity:0.45;'>V-MAX</div><div style='font-size:calc(13px*var(--page-scale));font-weight:700;margin-top:2px;'>385 km/h</div></div></div></div>" +
                "<div style='position:relative;z-index:10;display:flex;align-items:center;justify-content:space-between;padding-top:12px;border-top:1px solid rgba(220,38,38,0.35);font-family:monospace;font-size:calc(7px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;'><span style='opacity:0.65;'>NORDSCHLEIFE <strong style='color:#fff;'>" + bcEsc(faceData.priceTag || "6:38.247") + "</strong></span><span style='color:#ef4444;'>" + bcEsc(faceData.footerNote || "APEXMOTORWORKS.COM") + "</span></div>" +
                "<div class='leaf-lighting-overlay'></div></div>"
              );
            }

            return (
              "<div class='leaf-face " +
              sideClass +
              " cover-back-outer is-cover'>" +
              "<div class='cover-container'>" +
              "<div class='cover-corner-ornament tl'></div>" +
              "<div class='cover-corner-ornament tr'></div>" +
              "<div class='cover-corner-ornament bl'></div>" +
              "<div class='cover-corner-ornament br'></div>" +
              "<div class='cover-edition-tag'><span>PUBLICATION COMPLETE</span><span>BACK COVER</span></div>" +
              "<div class='back-cover-blurb'>" +
              "<div style='font-size:calc(18px*var(--page-scale));font-weight:800;color:#fff;margin-bottom:10px;'>" +
              (faceData.title || bookProject.title) +
              "</div>" +
              "<p>" +
              (faceData.paragraph1 || "Engineered for high-fidelity digital publication previews with realistic page lighting, dual-mode layout, and responsive mobile gesture mechanics.") +
              "</p>" +
              "</div>" +
              "<div>" +
              "<div class='back-cover-barcode'>" +
              "<div class='barcode-lines'></div>" +
              "<div class='barcode-number'>" +
              (faceData.isbn || "ISBN 978-0-201-63361-0") +
              "</div>" +
              "</div>" +
              "<div class='cover-footer-meta'><span>" +
              (faceData.footerNote || "© 2025 All Rights Reserved") +
              "</span><span>Vanilla Engine</span></div>" +
              "</div>" +
              "</div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          // 2.5 Clean Modern Full-Bleed Editorial Plate / Shop Page
          if (faceData.fullBleedMode === "plate" || faceData.fullBleedMode === "shop") {
            var pageNum = (typeof pageIndex === "number" ? pageIndex : 0) + 1;
            var isShopEx = faceData.fullBleedMode === "shop";
            var goldEx = (theme && theme.accentColor) || "#c9ae72";
            var escAttr = function (v) {
              return String(v || "").replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
            };
            var actionsHtmlEx = "";
            if (faceData.editorialActions && faceData.editorialActions.length > 0) {
              actionsHtmlEx += "<div style='display:flex;flex-wrap:wrap;gap:8px;margin-top:calc(14px*var(--page-scale));position:relative;z-index:20;pointer-events:auto;'>";
              for (var ai = 0; ai < faceData.editorialActions.length; ai++) {
                var act = faceData.editorialActions[ai];
                var isPrim = act.variant === "primary" || (!act.variant && act.kind === "cart");
                var isTxt = act.variant === "text";
                var aStyle = isTxt
                  ? "color:#f3f0ea;background:transparent;border:none;font-size:calc(10.5px*var(--page-scale));font-weight:500;text-decoration:underline;cursor:pointer;padding:2px 0;"
                  : isPrim
                  ? "background:" + goldEx + ";color:#0f1011;border:1px solid " + goldEx + ";border-radius:2px;padding:calc(7px*var(--page-scale)) calc(14px*var(--page-scale));font-size:calc(10px*var(--page-scale));font-weight:600;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;cursor:pointer;"
                  : "background:rgba(15,16,17,0.58);color:#f3f0ea;border:1px solid rgba(243,240,234,0.4);border-radius:2px;padding:calc(7px*var(--page-scale)) calc(14px*var(--page-scale));font-size:calc(10px*var(--page-scale));font-weight:500;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;cursor:pointer;";
                if (act.kind === "link") {
                  actionsHtmlEx += "<a href='" + escAttr(act.href || "#") + "' target='_blank' rel='noopener noreferrer' data-book-link='" + escAttr(act.href || "") + "' style='" + aStyle + "'>" + escAttr(act.label) + " ↗</a>";
                } else if (act.kind === "download") {
                  actionsHtmlEx += "<button type='button' data-book-download='true' data-download-name='" + escAttr(act.downloadFileName || "edition-guide.txt") + "' data-download-content='" + escAttr(act.downloadContent || "") + "' style='" + aStyle + "'>↓ " + escAttr(act.label) + "</button>";
                } else if (act.kind === "cart") {
                  actionsHtmlEx += "<button type='button' data-book-cart='true' data-cart-title='" + escAttr(act.itemTitle || bookProject.title) + "' data-cart-price='" + escAttr(act.price || faceData.priceTag || "") + "' data-original-label='" + escAttr(act.label) + "' style='" + aStyle + "'><span>" + escAttr(act.label) + "</span></button>";
                } else {
                  actionsHtmlEx += "<button type='button' data-book-page='" + (act.targetPage || 1) + "' style='" + aStyle + "'>" + escAttr(act.label) + " →</button>";
                }
              }
              actionsHtmlEx += "</div>";
            }
            var scrimBg = isShopEx
              ? "linear-gradient(to top, rgba(10,10,11,0.92) 0%, rgba(10,10,11,0.68) 48%, rgba(10,10,11,0) 100%)"
              : "linear-gradient(to top, rgba(10,10,11,0.82) 0%, rgba(10,10,11,0.34) 55%, rgba(10,10,11,0) 100%)";
            return (
              "<div class='leaf-face " + sideClass + " is-editorial-surface' style='background:#0f1011;padding:0;border:none;overflow:hidden;'>" +
              "<div class='page-content-wrapper' style='position:relative;width:100%;height:100%;padding:0;margin:0;background:#0f1011;overflow:hidden;'>" +
              (faceData.imageUrl ? "<img src='" + escAttr(faceData.imageUrl) + "' alt='" + escAttr(faceData.title || "Plate") + "' style='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;' />" : "") +
              "<div style='position:absolute;top:0;left:0;right:0;z-index:10;display:flex;justify-content:space-between;align-items:center;padding:calc(20px*var(--page-scale)) calc(24px*var(--page-scale));background:linear-gradient(to bottom,rgba(10,10,11,0.62) 0%,rgba(10,10,11,0) 100%);pointer-events:none;'>" +
              "<span style='font-size:calc(10px*var(--page-scale));letter-spacing:0.22em;font-weight:500;text-transform:uppercase;color:rgba(243,239,230,0.82);'>" + escAttr(faceData.headerTag || bookProject.title) + "</span>" +
              "<span style='font-size:calc(10px*var(--page-scale));letter-spacing:0.18em;font-variant-numeric:tabular-nums;color:rgba(243,239,230,0.72);'>" + (pageNum < 10 ? "0" + pageNum : pageNum) + "</span></div>" +
              "<div style='position:absolute;bottom:0;left:0;right:0;z-index:20;padding:calc(80px*var(--page-scale)) calc(24px*var(--page-scale)) calc(28px*var(--page-scale));background:" + scrimBg + ";display:flex;flex-direction:column;justify-content:flex-end;'>" +
              (faceData.chapterNumber ? "<div style='font-size:calc(10px*var(--page-scale));letter-spacing:0.24em;font-weight:500;text-transform:uppercase;color:" + goldEx + ";margin-bottom:calc(6px*var(--page-scale));'>" + escAttr(faceData.chapterNumber) + "</div>" : "") +
              (faceData.title ? "<h2 style='font-family:Playfair Display,serif;font-weight:400;line-height:1.12;letter-spacing:-0.015em;color:#f7f4ec;font-size:calc(" + (isShopEx ? 26 : 22) + "px*var(--page-scale));margin:0;'>" + escAttr(faceData.title) + "</h2>" : "") +
              ((faceData.subtitle || faceData.priceTag) ? "<div style='margin-top:calc(6px*var(--page-scale));font-size:calc(11.5px*var(--page-scale));line-height:1.5;color:rgba(243,239,230,0.8);'>" + escAttr(faceData.subtitle || "") + (faceData.subtitle && faceData.priceTag ? " · " : "") + (faceData.priceTag ? "<strong style='color:#f7f4ec;font-weight:500;font-variant-numeric:tabular-nums;'>" + escAttr(faceData.priceTag) + "</strong>" : "") + "</div>" : "") +
              (actionsHtmlEx ? "<div style='margin-top:calc(16px*var(--page-scale));'>" + actionsHtmlEx + "</div>" : "") +
              "</div></div><div class='leaf-lighting-overlay'></div></div>"
            );
          }

          // 2.6 Clean Modern Minimal Editorial Page
          if (faceData.template === "editorial-minimal") {
            var pageNum = (typeof pageIndex === "number" ? pageIndex : 0) + 1;
            var isDarkEm = !!faceData.editorialDark;
            var bgEm = isDarkEm ? ((theme && theme.darkPageBg) || "#0f1011") : ((theme && theme.pageBg) || "#f4f1ea");
            var fgEm = isDarkEm ? ((theme && theme.textColor) || "#f3f0ea") : ((theme && theme.pageTextColor) || "#1a1917");
            var mutedEm = isDarkEm ? "rgba(246,244,239,0.66)" : "rgba(28,25,22,0.58)";
            var lineEm = isDarkEm ? "rgba(246,244,239,0.16)" : "rgba(28,25,22,0.12)";
            var goldEm = (theme && theme.accentColor) || "#c9ae72";
            var escEm = function (v) {
              return String(v || "").replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/"/g, "&quot;");
            };
            var linksHtmlEm = "";
            if (faceData.editorialLinks && faceData.editorialLinks.length > 0) {
              linksHtmlEm += "<div style='display:flex;flex-direction:column;border-top:1px solid " + lineEm + ";position:relative;z-index:20;pointer-events:auto;'>";
              for (var li = 0; li < faceData.editorialLinks.length; li++) {
                var lk = faceData.editorialLinks[li];
                var lInner = "<span style='font-size:calc(12.5px*var(--page-scale));font-weight:500;letter-spacing:-0.01em;color:" + fgEm + ";'>" + escEm(lk.label) + "</span><span style='display:flex;align-items:center;gap:calc(8px*var(--page-scale));flex-shrink:0;font-size:calc(10.5px*var(--page-scale));letter-spacing:0.12em;font-variant-numeric:tabular-nums;color:" + mutedEm + ";'>" + escEm(lk.meta || "") + " <span style='color:" + goldEm + ";'>→</span></span>";
                if (lk.href) {
                  linksHtmlEm += "<a href='" + escEm(lk.href) + "' target='_blank' rel='noopener noreferrer' data-book-link='" + escEm(lk.href) + "' style='display:flex;justify-content:space-between;align-items:center;padding:calc(10px*var(--page-scale)) 0;border-bottom:1px solid " + lineEm + ";text-decoration:none;cursor:pointer;'>" + lInner + "</a>";
                } else {
                  linksHtmlEm += "<button type='button' data-book-page='" + (lk.targetPage || 1) + "' style='width:100%;display:flex;justify-content:space-between;align-items:center;padding:calc(10px*var(--page-scale)) 0;border:0;border-bottom:1px solid " + lineEm + ";background:transparent;cursor:pointer;text-align:left;'>" + lInner + "</button>";
                }
              }
              linksHtmlEm += "</div>";
            }
            var specsHtmlEm = "";
            if (faceData.editorialSpecs && faceData.editorialSpecs.length > 0) {
              specsHtmlEm += "<dl style='display:flex;flex-direction:column;margin:0;border-top:1px solid " + lineEm + ";'>";
              for (var si = 0; si < faceData.editorialSpecs.length; si++) {
                var sp = faceData.editorialSpecs[si];
                specsHtmlEm += "<div style='display:flex;justify-content:space-between;align-items:baseline;gap:calc(16px*var(--page-scale));padding:calc(10px*var(--page-scale)) 0;border-bottom:1px solid " + lineEm + ";'><dt style='font-size:calc(10px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;flex-shrink:0;color:" + mutedEm + ";'>" + escEm(sp.label) + "</dt><dd style='margin:0;font-size:calc(11.5px*var(--page-scale));font-weight:500;font-variant-numeric:tabular-nums;color:" + fgEm + ";text-align:right;'>" + escEm(sp.value) + "</dd></div>";
              }
              specsHtmlEm += "</dl>";
            }
            var actsHtmlEm = "";
            if (faceData.editorialActions && faceData.editorialActions.length > 0) {
              actsHtmlEm += "<div style='display:flex;flex-wrap:wrap;align-items:center;gap:calc(10px*var(--page-scale));padding-top:calc(4px*var(--page-scale));position:relative;z-index:20;pointer-events:auto;'>";
              for (var eai = 0; eai < faceData.editorialActions.length; eai++) {
                var ea = faceData.editorialActions[eai];
                var ePrim = ea.variant === "primary" || (!ea.variant && ea.kind === "cart");
                var eTxt = ea.variant === "text";
                var eStyle = eTxt
                  ? "display:inline-flex;align-items:center;gap:calc(6px*var(--page-scale));color:" + fgEm + ";background:transparent;border:none;font-size:calc(11px*var(--page-scale));font-weight:500;text-decoration:underline;cursor:pointer;padding:2px 0;white-space:nowrap;"
                  : ePrim
                  ? "display:inline-flex;align-items:center;justify-content:center;gap:calc(6px*var(--page-scale));background:" + goldEm + ";color:#0f1011;border:1px solid " + goldEm + ";border-radius:2px;padding:calc(8px*var(--page-scale)) calc(16px*var(--page-scale));font-size:calc(11px*var(--page-scale));font-weight:500;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;cursor:pointer;white-space:nowrap;"
                  : "display:inline-flex;align-items:center;justify-content:center;gap:calc(6px*var(--page-scale));background:transparent;color:" + fgEm + ";border:1px solid " + lineEm + ";border-radius:2px;padding:calc(8px*var(--page-scale)) calc(16px*var(--page-scale));font-size:calc(11px*var(--page-scale));font-weight:500;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;cursor:pointer;white-space:nowrap;";
                if (ea.kind === "link") {
                  actsHtmlEm += "<a href='" + escEm(ea.href || "#") + "' target='_blank' rel='noopener noreferrer' data-book-link='" + escEm(ea.href || "") + "' style='" + eStyle + "'>" + escEm(ea.label) + " ↗</a>";
                } else if (ea.kind === "download") {
                  actsHtmlEm += "<button type='button' data-book-download='true' data-download-name='" + escEm(ea.downloadFileName || "edition-guide.txt") + "' data-download-content='" + escEm(ea.downloadContent || "") + "' style='" + eStyle + "'>↓ " + escEm(ea.label) + "</button>";
                } else if (ea.kind === "cart") {
                  actsHtmlEm += "<button type='button' data-book-cart='true' data-cart-title='" + escEm(ea.itemTitle || bookProject.title) + "' data-cart-price='" + escEm(ea.price || faceData.priceTag || "") + "' data-original-label='" + escEm(ea.label) + "' style='" + eStyle + "'><span>" + escEm(ea.label) + "</span></button>";
                } else {
                  actsHtmlEm += "<button type='button' data-book-page='" + (ea.targetPage || 1) + "' style='" + eStyle + "'>" + escEm(ea.label) + " →</button>";
                }
              }
              actsHtmlEm += "</div>";
            }
            return (
              "<div class='leaf-face " + sideClass + " is-editorial-surface' style='background:" + bgEm + ";color:" + fgEm + ";padding:0;border:none;overflow:hidden;'>" +
              "<div class='page-content-wrapper' style='background:" + bgEm + ";color:" + fgEm + ";padding:calc(28px*var(--page-scale)) calc(30px*var(--page-scale)) calc(26px*var(--page-scale));width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;'>" +
              "<div style='display:flex;justify-content:space-between;align-items:center;padding-bottom:calc(12px*var(--page-scale));border-bottom:1px solid " + lineEm + ";font-size:calc(9.5px*var(--page-scale));letter-spacing:0.22em;text-transform:uppercase;color:" + mutedEm + ";flex-shrink:0;'><span style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:75%;'>" + escEm(faceData.headerTag || bookProject.title) + "</span><span style='font-variant-numeric:tabular-nums;'>" + (pageNum < 10 ? "0" + pageNum : pageNum) + "</span></div>" +
              "<div style='margin:auto 0;padding:calc(20px*var(--page-scale)) 0;display:flex;flex-direction:column;gap:calc(20px*var(--page-scale));'>" +
              "<div>" +
              (faceData.chapterNumber ? "<div style='font-size:calc(10px*var(--page-scale));font-weight:500;letter-spacing:0.24em;text-transform:uppercase;color:" + goldEm + ";margin-bottom:calc(8px*var(--page-scale));'>" + escEm(faceData.chapterNumber) + "</div>" : "") +
              (faceData.title ? "<h2 style='font-family:Playfair Display,serif;font-weight:400;line-height:1.15;letter-spacing:-0.015em;color:" + fgEm + ";font-size:calc(25px*var(--page-scale));margin:0;'>" + escEm(faceData.title) + "</h2>" : "") +
              (faceData.subtitle ? "<p style='margin:calc(10px*var(--page-scale)) 0 0;font-size:calc(12px*var(--page-scale));line-height:1.7;max-width:36ch;color:" + mutedEm + ";'>" + escEm(faceData.subtitle) + "</p>" : "") +
              "</div>" +
              (faceData.quoteText ? "<blockquote style='margin:0;padding:calc(16px*var(--page-scale)) 0;border-top:1px solid " + lineEm + ";border-bottom:1px solid " + lineEm + ";'><p style='font-family:Playfair Display,serif;font-style:italic;font-size:calc(17px*var(--page-scale));line-height:1.45;color:" + fgEm + ";margin:0;'>“" + escEm(faceData.quoteText) + "”</p>" + (faceData.quoteAuthor ? "<div style='margin-top:calc(12px*var(--page-scale));font-size:calc(10px*var(--page-scale));letter-spacing:0.18em;text-transform:uppercase;color:" + goldEm + ";'>" + escEm(faceData.quoteAuthor) + "</div>" : "") + "</blockquote>" : "") +
              linksHtmlEm + specsHtmlEm + actsHtmlEm +
              "</div>" +
              "<div style='display:flex;justify-content:space-between;align-items:center;padding-top:calc(12px*var(--page-scale));border-top:1px solid " + lineEm + ";font-size:calc(9.5px*var(--page-scale));letter-spacing:0.16em;text-transform:uppercase;color:" + mutedEm + ";flex-shrink:0;'><span style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:70%;'>" + escEm(faceData.footerNote || bookProject.author) + "</span><span>" + escEm(faceData.priceTag || ("Page " + pageNum)) + "</span></div>" +
              "</div><div class='leaf-lighting-overlay'></div></div>"
            );
          }

          // 3. PDF Page or Full-Bleed Image Page
          if (
            (faceData.isPdfPage && faceData.imageUrl) ||
            faceData.template === "pdf-page" ||
            faceData.template === "image-full-bleed"
          ) {
            return (
              "<div class='leaf-face " +
              sideClass +
              "' style='background:#ffffff;padding:0;'>" +
              "<div class='page-content-wrapper' style='padding:0;margin:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#ffffff;'>" +
              "<img src='" +
              faceData.imageUrl +
              "' alt='" +
              (faceData.title || "Page") +
              "' style='width:100%;height:100%;object-fit:contain;display:block;' />" +
              "</div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          // 4. Custom Modular Component Blocks
          if (
            faceData.blocks &&
            faceData.blocks.length > 0 &&
            faceData.template !== "cover-front" &&
            faceData.template !== "cover-back"
          ) {
            return renderBlocksToHTML(faceData.blocks, sideClass, pageIndex, faceData.headerTag);
          }

          // 5. Blank Endpaper / Inside Leaf Face
          if (faceData.id === "p-inside-back-blank") {
            return (
              "<div class='leaf-face " +
              sideClass +
              "'>" +
              "<div class='page-content-wrapper' style='background:var(--page-bg,#ffffff);'></div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          if (
            faceData.template === "blank" ||
            (!faceData.imageUrl &&
              !faceData.title &&
              !faceData.paragraph1 &&
              (!faceData.bulletItems || faceData.bulletItems.length === 0) &&
              (!faceData.gridCards || faceData.gridCards.length === 0) &&
              faceData.template !== "cover-front" &&
              faceData.template !== "cover-back")
          ) {
            return (
              "<div class='leaf-face " +
              sideClass +
              "'>" +
              "<div class='page-content-wrapper' style='justify-content:space-between;align-items:center;text-align:center;'>" +
              "<div style='font-size:calc(9px*var(--page-scale));font-family:monospace;letter-spacing:2px;opacity:0.35;text-transform:uppercase;'>" +
              (faceData.headerTag || bookProject.title) +
              "</div>" +
              "<div style='margin:auto 0;opacity:0.2;display:flex;flex-direction:column;align-items:center;'>" +
              "<div style='width:calc(32px*var(--page-scale));height:calc(32px*var(--page-scale));color:var(--accent-green);'>" +
              getIconSVG("sparkle") +
              "</div>" +
              "</div>" +
              "<div style='font-size:calc(9px*var(--page-scale));font-family:monospace;letter-spacing:2px;opacity:0.35;text-transform:uppercase;'>" +
              (faceData.footerNote || bookProject.author) +
              "</div>" +
              "</div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          // 3. Table of Contents
          if (faceData.template === "table-of-contents") {
            var tocItemsHtml = "";
            var tocBg = "${theme.pageBg || '#f4f1ea'}";
            var tocFg = "${theme.pageTextColor || '#1a1917'}";
            var tocAccent = "${theme.accentColor || '#c9ae72'}";
            (faceData.bulletItems || []).forEach(function (ch, idx) {
              var mNum = String(ch.description || "").match(/\d+/);
              var tPage = ch.targetPage && ch.targetPage > 0 ? ch.targetPage : (mNum ? parseInt(mNum[0], 10) : idx + 2);
              tocItemsHtml +=
                "<button type='button' data-book-page='" + tPage + "' class='toc-item' style='width:100%;display:flex;align-items:center;justify-content:space-between;padding:calc(8px*var(--page-scale)) calc(6px*var(--page-scale));border:0;border-bottom:1px solid rgba(125,125,125,0.22);background:transparent;cursor:pointer;text-align:left;font-size:calc(12px*var(--page-scale));'>" +
                "<span style='font-weight:700;font-family:monospace;color:" + tocAccent + ";width:26px;flex-shrink:0;'>" +
                (idx + 1 < 10 ? "0" + (idx + 1) : idx + 1) +
                "</span>" +
                "<span style='flex:1;font-weight:600;color:" + tocFg + ";'>" +
                ch.title +
                "</span>" +
                "<span style='font-weight:600;font-family:monospace;opacity:0.65;color:" + tocFg + ";margin-left:8px;'>" +
                (ch.description || ("p. " + tPage)) + " →" +
                "</span>" +
                "</button>";
            });

            return (
              "<div class='leaf-face " +
              sideClass +
              " cover-inside' style='background:" + tocBg + ";color:" + tocFg + ";'>" +
              "<div class='page-content-wrapper'>" +
              "<div>" +
              "<div style='font-size:calc(20px*var(--page-scale));font-weight:700;color:" + tocFg + ";margin-bottom:calc(14px*var(--page-scale));border-bottom:2px solid " + tocAccent + ";padding-bottom:calc(6px*var(--page-scale));display:flex;justify-content:space-between;align-items:baseline;'><span>" +
              (faceData.title || "Index") +
              "</span><span style='font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:" + tocAccent + ";font-weight:600;'>Clickable Index</span></div>" +
              "</div>" +
              "<div style='display:flex;flex-direction:column;margin:auto 0;position:relative;z-index:20;'>" +
              tocItemsHtml +
              "</div>" +
              "<div class='page-footer-tag' style='color:" + tocFg + ";opacity:0.55;'><span>Index</span><span>Tap any item to jump</span></div>" +
              "</div>" +
              "<div class='leaf-lighting-overlay'></div>" +
              "</div>"
            );
          }

          // 4. Chapter Intro Page
          if (faceData.template === "chapter-intro") {
            var chHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            chHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            chHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(8px*var(--page-scale));'>";
            if (faceData.chapterNumber) {
              chHtml += "<div class='chapter-number-tag'>" + faceData.chapterNumber + "</div>";
            }
            if (faceData.title) {
              chHtml += "<h2 class='page-hero-title' style='margin-bottom:2px;'>" + faceData.title + "</h2>";
            }
            if (faceData.subtitle) {
              chHtml += "<p style='font-size:calc(12px*var(--page-scale));color:#566861;margin-bottom:calc(6px*var(--page-scale));'>" + faceData.subtitle + "</p>";
            }
            if (faceData.quoteText) {
              chHtml += "<blockquote class='editorial-blockquote'>“" + faceData.quoteText + "”";
              if (faceData.quoteAuthor) {
                chHtml += "<cite class='editorial-cite'>— " + faceData.quoteAuthor + "</cite>";
              }
              chHtml += "</blockquote>";
            }
            if (faceData.paragraph1) {
              chHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'>" + faceData.paragraph1 + "</p>";
            }
            if (faceData.paragraph2) {
              chHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'>" + faceData.paragraph2 + "</p>";
            }
            chHtml += "</div>";
            chHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            chHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return chHtml;
          }

          // 5. Story / Editorial Leaf
          if (faceData.template === "story-article") {
            var stHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            stHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            stHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(8px*var(--page-scale));'>";
            if (faceData.title) {
              stHtml += "<h2 class='page-hero-title' style='margin-bottom:calc(8px*var(--page-scale));'>" + faceData.title + "</h2>";
            }
            if (faceData.paragraph1) {
              var p1 = faceData.paragraph1;
              if (faceData.dropCap && p1.length > 1) {
                stHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'><span class='drop-cap-letter'>" + p1[0] + "</span>" + p1.slice(1) + "</p>";
              } else {
                stHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'>" + p1 + "</p>";
              }
            }
            if (faceData.paragraph2) {
              stHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'>" + faceData.paragraph2 + "</p>";
            }
            if (faceData.paragraph3) {
              stHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.55;color:#3b4e46;'>" + faceData.paragraph3 + "</p>";
            }
            stHtml += "</div>";
            stHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            stHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return stHtml;
          }

          // 6. Image Showcase
          if (faceData.template === "image-showcase") {
            var imgHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            imgHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            imgHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(8px*var(--page-scale));'>";
            if (faceData.title) {
              imgHtml += "<h2 class='page-hero-title' style='margin-bottom:2px;'>" + faceData.title + "</h2>";
            }
            if (faceData.subtitle) {
              imgHtml += "<p style='font-size:calc(12px*var(--page-scale));color:#566861;margin-bottom:calc(4px*var(--page-scale));'>" + faceData.subtitle + "</p>";
            }
            if (faceData.imageUrl) {
              imgHtml += "<img class='image-showcase-img' src='" + faceData.imageUrl + "' alt='Visual Showcase' />";
              if (faceData.imageCaption) {
                imgHtml += "<div class='image-showcase-caption'>" + faceData.imageCaption + "</div>";
              }
            }
            if (faceData.paragraph1) {
              imgHtml += "<p style='font-size:calc(12px*var(--page-scale));line-height:1.5;color:#3b4e46;margin-top:calc(4px*var(--page-scale));'>" + faceData.paragraph1 + "</p>";
            }
            imgHtml += "</div>";
            imgHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            imgHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return imgHtml;
          }

          // 7. Image Text Split
          if (faceData.template === "image-text-split") {
            var spHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            spHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            spHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(8px*var(--page-scale));'>";
            if (faceData.title) {
              spHtml += "<h2 class='page-hero-title' style='margin-bottom:2px;'>" + faceData.title + "</h2>";
            }
            if (faceData.subtitle) {
              spHtml += "<p style='font-size:calc(12px*var(--page-scale));color:#566861;margin-bottom:calc(4px*var(--page-scale));'>" + faceData.subtitle + "</p>";
            }
            if (faceData.imageUrl) {
              spHtml += "<img class='image-showcase-img' style='height:calc(110px*var(--page-scale));' src='" + faceData.imageUrl + "' alt='Visual Split' />";
            }
            if (faceData.paragraph1) {
              spHtml += "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.5;color:#3b4e46;'>" + faceData.paragraph1 + "</p>";
            }
            if (faceData.paragraph2) {
              spHtml += "<p style='font-size:calc(11.5px*var(--page-scale));line-height:1.5;color:#3b4e46;'>" + faceData.paragraph2 + "</p>";
            }
            spHtml += "</div>";
            spHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            spHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return spHtml;
          }

          // 8. Quote Highlight
          if (faceData.template === "quote-highlight") {
            var qHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            qHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || "MEDITATIONS") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            qHtml += "<div class='quote-highlight-container'>";
            qHtml += "<div class='quote-symbol-icon'>" + getIconSVG("sparkle") + "</div>";
            qHtml += "<blockquote class='quote-highlight-text'>“" + (faceData.quoteText || "Simplicity is the ultimate sophistication.") + "”</blockquote>";
            if (faceData.quoteAuthor) {
              qHtml += "<div style='font-size:calc(12px*var(--page-scale));font-weight:800;letter-spacing:1px;color:var(--accent-green);text-transform:uppercase;'>" + faceData.quoteAuthor + "</div>";
            }
            if (faceData.quoteRole) {
              qHtml += "<div style='font-size:calc(10px*var(--page-scale));color:#6b8277;margin-top:2px;'>" + faceData.quoteRole + "</div>";
            }
            qHtml += "</div>";
            qHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            qHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return qHtml;
          }

          // 9. Key Points Grid
          if (faceData.template === "key-points-grid") {
            var gridCardsHtml = "";
            (faceData.gridCards || []).forEach(function (card) {
              gridCardsHtml += "<div class='bento-grid-card'>";
              gridCardsHtml += "<div><div class='bento-card-tag'>" + card.tag + "</div><div class='bento-card-title'>" + card.title + "</div><div class='bento-card-desc'>" + card.description + "</div></div>";
              if (card.highlight) {
                gridCardsHtml += "<div class='bento-card-metric'>" + card.highlight + "</div>";
              }
              gridCardsHtml += "</div>";
            });

            var kpHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            kpHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            kpHtml += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(6px*var(--page-scale));'>";
            if (faceData.title) {
              kpHtml += "<h2 class='page-hero-title' style='margin-bottom:2px;'>" + faceData.title + "</h2>";
            }
            if (faceData.subtitle) {
              kpHtml += "<p style='font-size:calc(11.5px*var(--page-scale));color:#566861;margin-bottom:calc(6px*var(--page-scale));'>" + faceData.subtitle + "</p>";
            }
            kpHtml += "<div class='bento-grid-container'>" + gridCardsHtml + "</div>";
            kpHtml += "</div>";
            kpHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            kpHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return kpHtml;
          }

          // 10. Author Bio / Author Profile
          if (faceData.template === "author-bio" || faceData.template === "author-profile") {
            var bioHtml = "<div class='leaf-face " + sideClass + "'><div class='page-content-wrapper'>";
            bioHtml += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || "ABOUT THE AUTHOR") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            bioHtml += "<div class='author-bio-container'>";
            if (faceData.authorAvatarUrl) {
              bioHtml += "<img class='author-avatar-img' src='" + faceData.authorAvatarUrl + "' alt='Author' />";
            } else {
              bioHtml += "<div class='author-avatar-img' style='display:flex;align-items:center;justify-content:center;background:rgba(125,125,125,0.1);font-weight:bold;font-size:24px;color:var(--accent-green);'>" + (faceData.authorName || "A")[0] + "</div>";
            }
            bioHtml += "<div class='author-name-title'>" + (faceData.authorName || bookProject.author) + "</div>";
            bioHtml += "<p class='author-bio-text'>" + (faceData.authorBio || "Author & designer committed to crafting immersive virtual reading experiences.") + "</p>";
            if (faceData.authorSocials) {
              bioHtml += "<div style='font-size:calc(10px*var(--page-scale));font-family:monospace;color:#6d847a;'>" + faceData.authorSocials + "</div>";
            }
            bioHtml += "</div>";
            bioHtml += "<div class='page-footer-tag'><span>" + (bookProject.author || "Lumina Press") + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";
            bioHtml += "</div><div class='leaf-lighting-overlay'></div></div>";
            return bioHtml;
          }

          // 11. Feature List & Standard Fallback Content Pages
          var html = "<div class='leaf-face " + sideClass + "'>";
          html += "<div class='page-content-wrapper'>";

          // Header
          html += "<div class='page-header-tag' style='display:flex;justify-content:space-between;border-bottom:1px solid #edf2ef;padding-bottom:calc(6px*var(--page-scale));font-size:calc(9px*var(--page-scale));font-weight:700;letter-spacing:1.5px;color:var(--accent-green);text-transform:uppercase;'><span>" + (faceData.headerTag || bookProject.title) + "</span><span>Page " + (pageIndex !== undefined ? pageIndex : "") + "</span></div>";

          html += "<div style='margin:auto 0;display:flex;flex-direction:column;gap:calc(8px*var(--page-scale));'>";
          if (faceData.title) {
            html += "<h2 class='page-hero-title'>" + faceData.title + "</h2>";
          }
          if (faceData.subtitle) {
            html += "<p style='font-size:calc(12px*var(--page-scale));color:#566861;margin-bottom:calc(8px*var(--page-scale));'>" + faceData.subtitle + "</p>";
          }

          // Feature list / Bullets / Paragraphs
          if (faceData.bulletItems && faceData.bulletItems.length > 0) {
            html += "<div class='feature-list'>";
            faceData.bulletItems.forEach(function (feat) {
              html += "<div class='feature-item'>";
              html +=
                "<div class='feature-icon-box'>" +
                getIconSVG("check") +
                "</div>";
              html +=
                "<div class='feature-text'><strong>" +
                feat.title +
                "</strong> " +
                feat.description +
                "</div>";
              html += "</div>";
            });
            html += "</div>";
          } else if (faceData.paragraph1 || faceData.paragraph2) {
            html += "<div style='margin:auto 0;font-size:calc(12.5px*var(--page-scale));line-height:1.55;color:#3b4e46;'>";
            if (faceData.paragraph1) html += "<p style='margin-bottom:8px;'>" + faceData.paragraph1 + "</p>";
            if (faceData.paragraph2) html += "<p>" + faceData.paragraph2 + "</p>";
            html += "</div>";
          }
          html += "</div>";

          // Footer
          html +=
            "<div class='page-footer-tag'><span>" +
            (bookProject.author || "Lumina Press") +
            "</span><span>Page " +
            (pageIndex !== undefined ? pageIndex : "") +
            "</span></div>";
          html += "</div>";
          html += "<div class='leaf-lighting-overlay'></div>";
          html += "</div>";

          return html;
        }

        // Construct 3D Corner-Curl Flipbook (StPageFlip + Mobile Portrait Bilateral Patch)
        function constructFlipbook() {
          var container = document.getElementById("book-container");
          if (!container || !window.PageFlip) return;

          if (window.__cancelMobileLastClose) {
            window.__cancelMobileLastClose();
          }
          if (window.__cleanupDesktopCover3DListeners) {
            window.__cleanupDesktopCover3DListeners();
          }

          if (pageFlipInstance) {
            try {
              pageFlipInstance.destroy();
            } catch (err) {}
            pageFlipInstance = null;
          }

          var isMobile = document.body.classList.contains("is-mobile");
          var rawPages = bookProject.pages || [];
          var pages = rawPages.slice();

          if (!isMobile) {
            // Ensure total page count on desktop 2-page spread is even so the last page
            // always closes as a solo Back Cover with nothing behind it on the right side
            if (pages.length > 1 && pages.length % 2 !== 0) {
              var lastBack = pages.pop();
              pages.push({
                id: "p-inside-back-blank",
                template: "blank",
                title: "",
                subtitle: "",
                headerTag: "",
                footerNote: "",
              });
              pages.push(lastBack);
            }
          }

          totalPagesCount = pages.length;
          if (totalPagesCount === 0) return;

          if (!hasInitializedPage && initialTargetPage > 0) {
            hasInitializedPage = true;
            currentPageIndex = Math.max(0, Math.min(totalPagesCount - 1, initialTargetPage));
          } else {
            currentPageIndex = Math.max(0, Math.min(totalPagesCount - 1, currentPageIndex));
          }

          var totalW = isMobile ? currentPageW : currentPageW * 2;
          container.style.width = totalW + "px";
          container.style.height = currentPageH + "px";
          container.innerHTML =
            '<div id="stf-mount" style="width:' +
            totalW +
            "px;height:" +
            currentPageH +
            'px;position:relative;"></div>' +
            (isMobile
              ? '<div id="mobile-spine-crease" class="mobile-spine-overlay" style="position:absolute;top:0;bottom:0;left:0;width:14px;pointer-events:none;z-index:45;background:linear-gradient(to right, rgba(15,23,42,0.14) 0%, rgba(255,255,255,0.18) 38%, rgba(0,0,0,0) 100%);"></div>'
              : "");

          var mountEl = document.getElementById("stf-mount");
          var CalcCtor = null;
          var backCurl = {
            rafId: null,
            active: false,
            commitOnEnd: false,
            targetIdx: 0,
            corner: "bottom",
            prog: 0,
            calc: null,
            prevPage: null,
            currPage: null,
            tempFlap: null,
          };
          var lastClose = {
            rafId: null,
            active: false,
            isDragging: false,
            commitOnEnd: false,
            variant: "back",
            direction: "forward",
            fromIdx: 0,
            toIdx: 0,
            t: 0,
            pw: 320,
            stageEl: null,
            leafEl: null,
            frontShadeEl: null,
            backShadeEl: null,
            peekCardEl: null,
            underCardEl: null,
            underShadeEl: null,
          };

          var bookEl = document.createElement("div");
          bookEl.style.width = totalW + "px";
          bookEl.style.height = currentPageH + "px";
          bookEl.style.position = "relative";
          mountEl.appendChild(bookEl);

          var pageElements = [];
          for (var idx = 0; idx < pages.length; idx++) {
            var pageEl = document.createElement("div");
            pageEl.className = "flip-page-item";
            pageEl.dataset.density = "soft";
            pageEl.style.width = currentPageW + "px";
            pageEl.style.height = currentPageH + "px";
            pageEl.style.overflow = "hidden";

            var isLeftSpread = !isMobile && idx > 0 && idx % 2 === 1;
            var sideClass = isLeftSpread ? "face-left" : "face-front";
            pageEl.innerHTML = buildFaceHTML(pages[idx], sideClass, idx + 1);

            bookEl.appendChild(pageEl);
            pageElements.push(pageEl);
          }

          var pf = new window.PageFlip(bookEl, {
            width: currentPageW,
            height: currentPageH,
            size: "fixed",
            autoSize: false,
            minWidth: currentPageW,
            maxWidth: currentPageW,
            minHeight: currentPageH,
            maxHeight: currentPageH,
            maxShadowOpacity: 0.55,
            showCover: !isMobile,
            mobileScrollSupport: false,
            usePortrait: isMobile,
            startPage: currentPageIndex,
            drawShadow: true,
            flippingTime: 680,
            swipeDistance: 20,
            clickEventForward: true,
            useMouseEvents: true,
            showPageCorners: true,
            disableFlipByClick: false,
          });

          pf.loadFromHTML(pageElements);

          function warmPageImages(centerIdx) {
            var indices = {};
            indices[0] = true;
            if (pageElements.length > 0) indices[pageElements.length - 1] = true;
            for (var wi = Math.max(0, centerIdx - 2); wi <= Math.min(pageElements.length - 1, centerIdx + 5); wi++) {
              indices[wi] = true;
            }
            for (var key in indices) {
              var pEl = pageElements[Number(key)];
              if (!pEl) continue;
              var imgs = pEl.querySelectorAll("img");
              for (var ii = 0; ii < imgs.length; ii++) {
                var im = imgs[ii];
                im.loading = "eager";
                im.decoding = "async";
                if (!im.complete && typeof im.decode === "function") {
                  try { im.decode()["catch"](function () {}); } catch (e) {}
                }
              }
            }
          }
          warmPageImages(currentPageIndex);

          // Mount center spine shadow inside .stf__block at z-index 4 (above resting pages 0-3, below turning leaf 5+)
          if (!isMobile && mountEl) {
            var stfBlockEl = mountEl.querySelector(".stf__block");
            if (stfBlockEl && !stfBlockEl.querySelector(".book-spine-shadow")) {
              var spineShadowEl = document.createElement("div");
              spineShadowEl.className = "book-spine-shadow";
              spineShadowEl.id = "book-spine-shadow";
              stfBlockEl.appendChild(spineShadowEl);
            }
          }

          // Apply Soft Clip-Path Fix & Mobile Portrait Native Reverse-Next Curl Patch
          var render = pf.getRender();
          var pageCollection = pf.getPageCollection();
          var fc = pf.getFlipController();
          var ui = pf.getUI();

          if (isMobile && render && pageCollection && fc && pageCollection.getPageCount() >= 2) {
            try {
              pageCollection.show(0);
              fc.start({ x: currentPageW - 10, y: currentPageH - 2 });
              CalcCtor = fc.calc && fc.calc.constructor ? fc.calc.constructor : null;
              fc.reset();
              render.setBottomPage(null);
              render.setFlippingPage(null);
              render.clearShadow();
              pageCollection.show(currentPageIndex);
              if (render.drawFrame) render.drawFrame();
            } catch (e) {}
          }

          function stopBackCurlCleanup(restoreIdx) {
            if (backCurl.rafId !== null) {
              cancelAnimationFrame(backCurl.rafId);
              backCurl.rafId = null;
            }
            if (container) {
              container.classList.remove("is-flipping-active");
            }
            if (backCurl.active && render && fc) {
              render.setBottomPage(null);
              render.setFlippingPage(null);
              render.clearShadow();
              fc.reset();
              fc.setState("read");
              if (typeof restoreIdx === "number") {
                try {
                  pf.turnToPage(restoreIdx);
                } catch (e) {}
                if (render.drawFrame) render.drawFrame();
              }
            }
            backCurl.active = false;
            backCurl.commitOnEnd = false;
            backCurl.calc = null;
            backCurl.prevPage = null;
            backCurl.currPage = null;
            backCurl.tempFlap = null;
          }

          function finishActiveBackCurlIfCommit() {
            if (!backCurl.active) return;
            var shouldCommit = backCurl.commitOnEnd;
            var targetIdx = backCurl.targetIdx;
            stopBackCurlCleanup(shouldCommit ? targetIdx : currentPageIndex);
            if (shouldCommit) {
              currentPageIndex = targetIdx;
              updateNavButtons();
              updateBookCoverPosition();
            }
          }

          function startBackCurl(targetIdx, corner, isDrag) {
            if (!render || !pageCollection || !fc || !CalcCtor) return false;
            finishActiveBackCurlIfCommit();
            var cur = currentPageIndex;
            if (targetIdx < 0 || cur <= 0 || targetIdx >= cur) return false;

            if (fc.getCalculation && fc.getCalculation()) {
              if (render.finishAnimation) render.finishAnimation();
              if (fc.reset) fc.reset();
            }
            stopBackCurlCleanup();

            var b = render.getRect();
            var pw = b.pageWidth;
            var ph = b.height;
            var prevPage = pageCollection.getPage(targetIdx);
            var currPage = pageCollection.getPage(cur);
            if (!prevPage || !currPage) return false;

            var tempFlap = prevPage.newTemporaryCopy();
            var flapEl = tempFlap && tempFlap.getElement ? tempFlap.getElement() : null;
            if (flapEl) {
              if (flapEl !== prevPage.getElement() && flapEl !== currPage.getElement() && !flapEl.__curlStripped) {
                var flapFaces = flapEl.querySelectorAll(".leaf-face");
                if (flapFaces.length > 0) {
                  for (var fi = 0; fi < flapFaces.length; fi++) flapFaces[fi].innerHTML = "";
                } else {
                  flapEl.innerHTML = "";
                }
                flapEl.__curlStripped = true;
              }
              flapEl.classList.add("portrait-curl-back", "curl-dir-next");
              flapEl.classList.remove("curl-dir-prev");
            }

            var calc = new CalcCtor(0, corner || "bottom", String(pw), String(ph));
            backCurl.active = true;
            backCurl.targetIdx = targetIdx;
            backCurl.corner = corner || "bottom";
            backCurl.prog = 0;
            backCurl.calc = calc;
            backCurl.prevPage = prevPage;
            backCurl.currPage = currPage;
            backCurl.tempFlap = tempFlap;

            fc.calc = calc;
            render.setDirection(0);
            render.setRightPage(prevPage);
            render.setBottomPage(currPage);
            render.setFlippingPage(tempFlap);
            if (container) container.classList.add("is-flipping-active");
            fc.setState(isDrag ? "user_fold" : "flipping");
            return true;
          }

          function applyBackCurlFrame(rawProg) {
            if (!backCurl.active || !backCurl.calc || !render) return;
            var prog = Math.max(0, Math.min(1, rawProg));
            backCurl.prog = prog;

            var b = render.getRect();
            var pw = b.pageWidth;
            var ph = b.height;
            var liftDepth = Math.max(24, ph * 0.12);
            var cornerY = backCurl.corner === "top" ? liftDepth : ph - liftDepth;
            var edgeY = backCurl.corner === "top" ? 2 : ph - 2;

            var pt;
            if (prog <= 0.84) {
              var u = prog / 0.84;
              pt = {
                x: -pw + 14 + (pw - liftDepth - (-pw + 14)) * u,
                y: edgeY + (cornerY - edgeY) * u,
              };
            } else {
              var u2 = (prog - 0.84) / 0.16;
              pt = {
                x: pw - liftDepth + (pw - 2 - (pw - liftDepth)) * u2,
                y: cornerY + (edgeY - cornerY) * u2,
              };
            }

            if (backCurl.calc.calc(pt)) {
              var flipProg = backCurl.calc.getFlippingProgress();
              backCurl.currPage.setArea(backCurl.calc.getBottomClipArea());
              backCurl.currPage.setPosition(backCurl.calc.getBottomPagePosition());
              backCurl.currPage.setAngle(0);
              backCurl.currPage.setHardAngle(0);
              backCurl.tempFlap.setArea(backCurl.calc.getFlippingClipArea());
              backCurl.tempFlap.setPosition(backCurl.calc.getActiveCorner());
              backCurl.tempFlap.setAngle(backCurl.calc.getAngle());
              render.setPageRect(backCurl.calc.getRect());
              render.setBottomPage(backCurl.currPage);
              render.setFlippingPage(backCurl.tempFlap);
              render.setShadowData(
                backCurl.calc.getShadowStartPoint(),
                backCurl.calc.getShadowAngle(),
                flipProg,
                backCurl.calc.getDirection()
              );
              if (render.drawFrame) render.drawFrame();
            }
          }

          function animateBackCurl(fromProg, toProg, commitOnEnd) {
            if (backCurl.rafId !== null) {
              cancelAnimationFrame(backCurl.rafId);
              backCurl.rafId = null;
            }
            backCurl.commitOnEnd = !!commitOnEnd;
            if (commitOnEnd && fc && fc.setState) {
              fc.setState("flipping");
            }
            var targetIdx = backCurl.targetIdx;
            var startIdx = currentPageIndex;
            var duration = Math.max(220, Math.round(680 * Math.abs(toProg - fromProg)));
            var startTime = performance.now();
            var prevProg = fromProg;
            var prevFrameMs = startTime;

            function step(now) {
              var t = Math.min(1, (now - startTime) / duration);
              var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.2) / 2;
              var prog = fromProg + (toProg - fromProg) * eased;
              var dtSec = Math.max(0.008, (now - prevFrameMs) / 1000);
              var vel = Math.abs(prog - prevProg) / dtSec;
              prevProg = prog;
              prevFrameMs = now;
              if (activeCurl) {
                updateCurlSound(prog, vel, "backward");
              }
              applyBackCurlFrame(prog);

              if (t < 1) {
                backCurl.rafId = requestAnimationFrame(step);
              } else {
                backCurl.rafId = null;
                stopCurlSound(!!commitOnEnd);
                var finalIdx = commitOnEnd ? targetIdx : startIdx;
                stopBackCurlCleanup(finalIdx);
                if (commitOnEnd) {
                  currentPageIndex = targetIdx;
                  warmPageImages(targetIdx);
                  updateNavButtons();
                  updateBookCoverPosition();
                }
              }
            }

            applyBackCurlFrame(fromProg);
            backCurl.rafId = requestAnimationFrame(step);
          }

          function cleanupLastClose(restorePageIdx, notifySelect) {
            if (lastClose.rafId !== null) {
              cancelAnimationFrame(lastClose.rafId);
              lastClose.rafId = null;
            }
            var stageToRemove = lastClose.stageEl;

            // Paint the destination page FIRST before removing the 3D overlay so mobile never blinks!
            if (lastClose.active) {
              var idx = typeof restorePageIdx === "number" ? restorePageIdx : currentPageIndex;
              if (render && fc) {
                render.setRightPage(null);
                render.setBottomPage(null);
                render.setFlippingPage(null);
                render.clearShadow();
                fc.reset();
                fc.setState("read");
              }
              try {
                pf.turnToPage(idx);
              } catch (err) {}
              var restoredEl = pageElements[idx];
              if (restoredEl) {
                restoredEl.classList.remove("portrait-curl-back", "curl-dir-next", "curl-dir-prev");
                restoredEl.style.clipPath = "";
                restoredEl.style.webkitClipPath = "";
                restoredEl.style.opacity = "";
              }
              if (render && render.drawFrame) render.drawFrame();
              if (notifySelect && idx !== currentPageIndex) {
                currentPageIndex = idx;
                warmPageImages(idx);
                updateNavButtons();
                updateBookCoverPosition();
              }
            }

            if (mountEl) {
              mountEl.style.visibility = "";
            }
            if (container) {
              container.classList.remove("is-last-closing", "is-flipping-active");
            }
            if (stageToRemove && stageToRemove.parentElement) {
              if (typeof requestAnimationFrame === "function") {
                requestAnimationFrame(function () {
                  requestAnimationFrame(function () {
                    if (stageToRemove.parentElement) {
                      stageToRemove.parentElement.removeChild(stageToRemove);
                    }
                  });
                });
              } else {
                stageToRemove.parentElement.removeChild(stageToRemove);
              }
            }
            lastClose.active = false;
            lastClose.isDragging = false;
            lastClose.commitOnEnd = false;
            lastClose.variant = "back";
            lastClose.t = 0;
            lastClose.stageEl = null;
            lastClose.leafEl = null;
            lastClose.frontShadeEl = null;
            lastClose.backShadeEl = null;
            lastClose.peekCardEl = null;
            lastClose.underCardEl = null;
            lastClose.underShadeEl = null;
          }

          function buildBack3DFace(idx, className, spineClass) {
            var face = document.createElement("div");
            face.className = className;
            var clone = pageElements[idx].cloneNode(true);
            clone.classList.remove("portrait-curl-back", "curl-dir-next", "curl-dir-prev");
            clone.style.cssText =
              "display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;";
            var cImgs = clone.querySelectorAll("img");
            for (var ci = 0; ci < cImgs.length; ci++) {
              cImgs[ci].decoding = "sync";
              cImgs[ci].loading = "eager";
            }
            if (clone.querySelector(".is-cover") || clone.classList.contains("is-cover")) {
              face.classList.add("is-cover-face");
            }
            face.appendChild(clone);
            var spine = document.createElement("div");
            spine.className = spineClass;
            face.appendChild(spine);
            var shade = document.createElement("div");
            shade.className =
              spineClass === "mobile-back3d-peek-shade"
                ? "mobile-back3d-peek-shade"
                : "mobile-back3d-shade";
            face.appendChild(shade);
            return { face: face, shade: shade };
          }

          function buildFront3DInsideFace(coverIdx) {
            var face = document.createElement("div");
            face.className = "mobile-back3d-face mobile-back3d-face-back is-cover-face";
            var inside = document.createElement("div");
            inside.className = "mobile-front3d-inside";
            var srcEl = pageElements[coverIdx];
            var coverSurface = srcEl ? srcEl.querySelector(".is-cover") : null;
            if (coverSurface) {
              var cs = window.getComputedStyle(coverSurface);
              if (coverSurface.style.background) {
                inside.style.background = coverSurface.style.background;
              } else if (cs && cs.backgroundImage && cs.backgroundImage !== "none") {
                inside.style.backgroundColor = cs.backgroundColor;
                inside.style.backgroundImage = cs.backgroundImage;
              } else if (coverSurface.style.backgroundColor) {
                inside.style.backgroundColor = coverSurface.style.backgroundColor;
              } else if (cs && cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)") {
                inside.style.backgroundColor = cs.backgroundColor;
              }
              if (coverSurface.style.border) {
                inside.style.border = coverSurface.style.border;
              } else if (cs && cs.borderWidth && cs.borderWidth !== "0px") {
                inside.style.border = cs.borderWidth + " " + cs.borderStyle + " " + cs.borderColor;
              }
              if (coverSurface.style.borderRadius) {
                inside.style.borderRadius = coverSurface.style.borderRadius;
              }
            }
            face.appendChild(inside);
            var spine = document.createElement("div");
            spine.className = "mobile-back3d-spine-right";
            face.appendChild(spine);
            var shade = document.createElement("div");
            shade.className = "mobile-back3d-shade";
            face.appendChild(shade);
            return { face: face, shade: shade };
          }

          function buildFront3DUnderPage(pageIdx) {
            var face = document.createElement("div");
            face.className = "mobile-front3d-under";
            var clone = pageElements[pageIdx].cloneNode(true);
            clone.classList.remove("portrait-curl-back", "curl-dir-next", "curl-dir-prev");
            clone.style.cssText =
              "display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;";
            var uImgs = clone.querySelectorAll("img");
            for (var ui = 0; ui < uImgs.length; ui++) {
              uImgs[ui].decoding = "sync";
              uImgs[ui].loading = "eager";
            }
            if (clone.querySelector(".is-cover") || clone.classList.contains("is-cover")) {
              face.classList.add("is-cover-face");
            }
            face.appendChild(clone);
            var spine = document.createElement("div");
            spine.className = "mobile-back3d-spine-left";
            face.appendChild(spine);
            var shade = document.createElement("div");
            shade.className = "mobile-front3d-under-shade";
            face.appendChild(shade);
            return { face: face, shade: shade };
          }

          function applyBack3DFrame(rawT) {
            if (!lastClose.active || !lastClose.leafEl) return;
            var t = Math.max(0, Math.min(1, rawT));
            lastClose.t = t;

            var angle = -180 * t;
            var mid = Math.sin(t * Math.PI);
            var tz = -mid * lastClose.pw * 0.26;

            if (lastClose.variant === "front") {
              var spineTx = 50 * mid;
              // Never lower opacity below 1 on a preserve-3d element (CSS spec forces flat projection & causes mobile blink!)
              lastClose.leafEl.style.transform =
                "translate3d(" +
                spineTx.toFixed(2) +
                "%, 0, " +
                tz.toFixed(1) +
                "px) rotateY(" +
                angle.toFixed(2) +
                "deg)";
              lastClose.leafEl.style.opacity = "1";

              if (lastClose.frontShadeEl) {
                lastClose.frontShadeEl.style.opacity = (t <= 0.5 ? 0.24 * mid : 0).toFixed(3);
              }
              if (lastClose.backShadeEl) {
                lastClose.backShadeEl.style.opacity = (t >= 0.5 ? 0.2 * mid : 0).toFixed(3);
              }
              if (lastClose.underCardEl) {
                lastClose.underCardEl.style.transform =
                  "translate3d(" +
                  spineTx.toFixed(2) +
                  "%, 0, " +
                  (tz - 8 * mid).toFixed(1) +
                  "px)";
              }
              if (lastClose.underShadeEl) {
                var underShadow = Math.min(0.45, 0.38 * Math.min(1, t / 0.08) * (1 - t) * 1.4);
                lastClose.underShadeEl.style.opacity = underShadow.toFixed(3);
              }
              return;
            }

            var tx = 100 * t;
            lastClose.leafEl.style.transform =
              "translate3d(" +
              tx.toFixed(2) +
              "%, 0, " +
              tz.toFixed(1) +
              "px) rotateY(" +
              angle.toFixed(2) +
              "deg)";
            lastClose.leafEl.style.opacity = "1";

            if (lastClose.frontShadeEl) {
              lastClose.frontShadeEl.style.opacity = (t <= 0.5 ? 0.24 * mid : 0).toFixed(3);
            }
            if (lastClose.backShadeEl) {
              lastClose.backShadeEl.style.opacity = (t >= 0.5 ? 0.22 * mid : 0).toFixed(3);
            }

            if (lastClose.peekCardEl) {
              var peekTx = tx - 100;
              var fadeIn = Math.min(1, t / 0.06);
              var fadeOut = t <= 0.68 ? 1 : Math.max(0, 1 - (t - 0.68) / 0.14);
              var op = fadeIn * fadeOut;
              lastClose.peekCardEl.style.transform =
                "translate3d(" + peekTx.toFixed(2) + "%, 0, " + (tz - 8).toFixed(1) + "px)";
              lastClose.peekCardEl.style.opacity = op.toFixed(3);
              lastClose.peekCardEl.style.visibility = op > 0.01 ? "visible" : "hidden";
            }
          }

          function startBack3DStage(fromIdx, toIdx, direction, isDrag) {
            if (!isMobile || pageElements.length < 2) return false;
            if (!pageElements[fromIdx] || !pageElements[toIdx] || !container) return false;

            if (lastClose.active) {
              cleanupLastClose(currentPageIndex, false);
            }
            finishActiveBackCurlIfCommit();
            if (fc && fc.getCalculation && fc.getCalculation()) {
              if (render && render.finishAnimation) render.finishAnimation();
              if (fc.reset) fc.reset();
            }

            var isFrontVariant =
              pageElements.length >= 3 &&
              Math.min(fromIdx, toIdx) === 0 &&
              Math.max(fromIdx, toIdx) === 1;

            var pw = (render && render.getRect && render.getRect().pageWidth) || currentPageW;
            var stageEl = document.createElement("div");
            stageEl.className = "mobile-back3d-stage";
            stageEl.style.perspective = Math.round(pw * 3.4) + "px";

            var peekCardEl = null;
            var underCardEl = null;
            var underShadeEl = null;
            var frontBuilt = null;
            var backBuilt = null;

            var leafEl = document.createElement("div");
            leafEl.className = "mobile-back3d-leaf";

            if (isFrontVariant) {
              var underBuilt = buildFront3DUnderPage(1);
              underCardEl = underBuilt.face;
              underShadeEl = underBuilt.shade;
              stageEl.appendChild(underCardEl);

              frontBuilt = buildBack3DFace(
                0,
                "mobile-back3d-face mobile-back3d-face-front",
                "mobile-back3d-spine-left"
              );
              backBuilt = buildFront3DInsideFace(0);
            } else {
              var frontIdx = direction === "forward" ? fromIdx : toIdx;
              var backIdx = direction === "forward" ? toIdx : fromIdx;
              var peekIdx = Math.min(fromIdx, toIdx) - 1;

              if (peekIdx >= 0 && pageElements[peekIdx]) {
                var peekBuilt = buildBack3DFace(
                  peekIdx,
                  "mobile-back3d-peek",
                  "mobile-back3d-peek-shade"
                );
                peekCardEl = peekBuilt.face;
                peekCardEl.style.visibility = "hidden";
                stageEl.appendChild(peekCardEl);
              }

              frontBuilt = buildBack3DFace(
                frontIdx,
                "mobile-back3d-face mobile-back3d-face-front",
                "mobile-back3d-spine-left"
              );
              backBuilt = buildBack3DFace(
                backIdx,
                "mobile-back3d-face mobile-back3d-face-back",
                "mobile-back3d-spine-right"
              );
            }

            leafEl.appendChild(frontBuilt.face);
            leafEl.appendChild(backBuilt.face);
            stageEl.appendChild(leafEl);

            container.classList.add("is-last-closing", "is-flipping-active");
            container.appendChild(stageEl);

            lastClose.active = true;
            lastClose.isDragging = !!isDrag;
            lastClose.commitOnEnd = false;
            lastClose.variant = isFrontVariant ? "front" : "back";
            lastClose.direction = direction;
            lastClose.fromIdx = fromIdx;
            lastClose.toIdx = toIdx;
            lastClose.pw = pw;
            lastClose.stageEl = stageEl;
            lastClose.leafEl = leafEl;
            lastClose.frontShadeEl = frontBuilt.shade;
            lastClose.backShadeEl = backBuilt.shade;
            lastClose.peekCardEl = peekCardEl;
            lastClose.underCardEl = underCardEl;
            lastClose.underShadeEl = underShadeEl;

            applyBack3DFrame(direction === "forward" ? 0 : 1);
            // Hide mountEl only AFTER stageEl has painted its first frame so mobile never flashes blank!
            if (mountEl) {
              if (typeof requestAnimationFrame === "function") {
                requestAnimationFrame(function () {
                  if (lastClose.active && lastClose.stageEl === stageEl) {
                    mountEl.style.visibility = "hidden";
                  }
                });
              } else {
                mountEl.style.visibility = "hidden";
              }
            }
            return true;
          }

          function animateBack3D(fromT, toT, commitOnEnd) {
            if (!lastClose.active) return;
            if (lastClose.rafId !== null) {
              cancelAnimationFrame(lastClose.rafId);
              lastClose.rafId = null;
            }
            lastClose.isDragging = false;
            lastClose.commitOnEnd = !!commitOnEnd;
            var destIdx = commitOnEnd ? lastClose.toIdx : lastClose.fromIdx;
            var duration = Math.max(240, Math.round(780 * Math.abs(toT - fromT)));
            var startTime = performance.now();

            function step(now) {
              if (!lastClose.active) return;
              var u = Math.min(1, (now - startTime) / duration);
              var eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
              var t = fromT + (toT - fromT) * eased;
              var dtSec = Math.max(0.008, (now - prevFrameMs) / 1000);
              var vel = Math.abs(t - prevT) / dtSec;
              prevT = t;
              prevFrameMs = now;
              if (activeCurl) {
                updateCurlSound(lastClose.direction === "forward" ? t : 1 - t, vel, lastClose.direction);
              }
              applyBack3DFrame(t);
              if (u < 1) {
                lastClose.rafId = requestAnimationFrame(step);
              } else {
                lastClose.rafId = null;
                stopCurlSound(!!commitOnEnd);
                cleanupLastClose(destIdx, !!commitOnEnd);
              }
            }

            var prevT = fromT;
            var prevFrameMs = startTime;
            applyBack3DFrame(fromT);
            lastClose.rafId = requestAnimationFrame(step);
          }

          function finishActiveBack3DIfCommit() {
            if (!lastClose.active) return;
            var commit = lastClose.commitOnEnd;
            var destIdx = commit ? lastClose.toIdx : lastClose.fromIdx;
            cleanupLastClose(destIdx, commit);
          }

          function triggerBack3DFlip(fromIdx, toIdx, direction) {
            if (!isMobile || pageElements.length < 2) return false;
            if (lastClose.active) return true;
            var now = Date.now();
            var dt = now - lastFlipTime;
            if (dt < 75) return true;
            if (!startBack3DStage(fromIdx, toIdx, direction, false)) return false;
            lastFlipTime = now;
            var rawCoverPages = bookProject.pages || [];
            var lastRawCover = rawCoverPages[rawCoverPages.length - 1];
            var isCoverFlip3D =
              (pageElements.length >= 3 && Math.min(fromIdx, toIdx) === 0) ||
              (Math.max(fromIdx, toIdx) >= pageElements.length - 1 &&
                lastRawCover && lastRawCover.template === "cover-back");
            if (isCoverFlip3D) {
              playCoverFlipSound(direction);
            } else {
              playPageTurnSound(dt < 220 ? 1.25 : 1, direction);
            }
            animateBack3D(direction === "forward" ? 0 : 1, direction === "forward" ? 1 : 0, true);
            return true;
          }

          function triggerLastPageClose() {
            if (!isMobile || pageElements.length === 0) return false;
            var lastIdx = pageElements.length - 1;
            if (currentPageIndex !== lastIdx) return false;
            var lastPageData = pages[lastIdx];
            if (lastPageData && lastPageData.template === "cover-back") {
              return false;
            }
            return triggerBack3DFlip(lastIdx, lastIdx, "forward");
          }

          window.__cancelMobileLastClose = function () {
            cleanupLastClose(currentPageIndex, false);
          };

          window.__triggerMobileLastClose = triggerLastPageClose;
          window.__triggerMobileBack3DFlip = triggerBack3DFlip;

          window.__cancelMobileBackCurl = function () {
            stopBackCurlCleanup(currentPageIndex);
            cleanupLastClose(currentPageIndex, false);
          };

          window.__finishMobileBackCurlIfActive = function () {
            finishActiveBackCurlIfCommit();
            finishActiveBack3DIfCommit();
          };

          window.__triggerMobileSpinePrev = function (corner) {
            if (!corner) corner = "bottom";
            var now = Date.now();
            if (now - lastFlipTime < 75) return;
            if (lastClose.active) {
              finishActiveBack3DIfCommit();
            }
            finishActiveBackCurlIfCommit();
            if (currentPageIndex <= 0) return;

            var lastIdx = pageElements.length - 1;
            if (lastIdx >= 1 && currentPageIndex === lastIdx) {
              if (triggerBack3DFlip(lastIdx, lastIdx - 1, "backward")) {
                return;
              }
            }
            if (pageElements.length >= 3 && currentPageIndex === 1) {
              if (triggerBack3DFlip(1, 0, "backward")) {
                return;
              }
            }

            var isRapid = now - lastFlipTime < 220;
            lastFlipTime = now;
            if (startBackCurl(currentPageIndex - 1, corner, false)) {
              playPageTurnSound(isRapid ? 1.25 : 1);
              animateBackCurl(0.02, 1, true);
            } else {
              playPageTurnSound(isRapid ? 1.25 : 1);
              pf.flipPrev(corner);
            }
          };

          // Unified Portrait Gesture Router (Left = Locked Spine + Native Reverse-Next Curl, Right = Open/Curl)
          if (
            ui &&
            ui.distElement &&
            ui.onMouseDown &&
            ui.onMouseMove &&
            ui.onMouseUp &&
            ui.onTouchStart &&
            ui.onTouchMove &&
            ui.onTouchEnd
          ) {
            var origMouseDown = ui.onMouseDown;
            var origMouseMove = ui.onMouseMove;
            var origMouseUp = ui.onMouseUp;

            ui.distElement.removeEventListener("mousedown", origMouseDown);
            window.removeEventListener("mousemove", origMouseMove);
            window.removeEventListener("mouseup", origMouseUp);
            ui.distElement.removeEventListener("touchstart", ui.onTouchStart);
            window.removeEventListener("touchmove", ui.onTouchMove);
            window.removeEventListener("touchend", ui.onTouchEnd);

            var pGesture = {
              active: false,
              isTouch: false,
              startPt: { x: 0, y: 0 },
              startTime: 0,
              forwardShiftX: 0,
              mode: "pending",
              lastProg: 0,
              lastMoveMs: 0,
            };

            function startPortraitPress(pt, isTouch) {
              warmUpAudio();
              if (backCurl.rafId !== null || lastClose.active) return;
              pGesture.active = true;
              pGesture.isTouch = isTouch;
              pGesture.startPt = pt;
              pGesture.startTime = Date.now();
              pGesture.forwardShiftX = 0;
              pGesture.mode = "pending";
              pGesture.lastProg = 0;
              pGesture.lastMoveMs = typeof performance !== "undefined" ? performance.now() : Date.now();
            }

            function emitGestureCurlAudio(prog, dir) {
              var nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
              var dtSec = Math.max(0.008, (nowMs - pGesture.lastMoveMs) / 1000);
              var vel = Math.abs(prog - pGesture.lastProg) / dtSec;
              pGesture.lastProg = prog;
              pGesture.lastMoveMs = nowMs;
              updateCurlSound(prog, vel, dir);
            }

            function movePortraitPress(pt, isTouch) {
              if (!pGesture.active) {
                var suppressFrontHover = pages.length >= 3 && currentPageIndex === 0;
                if (
                  !isTouch &&
                  !backCurl.active &&
                  !lastClose.active &&
                  !suppressFrontHover &&
                  currentPageIndex < pages.length - 2
                ) {
                  ui.app.userMove(pt, false);
                }
                return;
              }
              var pw = (render && render.getRect && render.getRect().pageWidth) || currentPageW;
              var ph = (render && render.getRect && render.getRect().height) || currentPageH;
              var dx = pt.x - pGesture.startPt.x;
              var dy = pt.y - pGesture.startPt.y;

              if (pGesture.mode === "pending") {
                if (Math.hypot(dx, dy) > 6) {
                  if (fc && fc.getCalculation && fc.getCalculation()) {
                    if (render && render.finishAnimation) render.finishAnimation();
                    if (fc.reset) fc.reset();
                  }
                  var lastIdx = pages.length - 1;
                  if (dx > 0) {
                    if (currentPageIndex > 0) {
                      ui.app.isUserTouch = false;
                      ui.app.isUserMove = false;
                      if (lastIdx >= 1 && currentPageIndex === lastIdx) {
                        if (startBack3DStage(lastIdx, lastIdx - 1, "backward", true)) {
                          pGesture.mode = "back3d-drag";
                          var bInit3d = Math.max(0.01, Math.min(0.99, dx / (pw * 0.85)));
                          startCurlSound("backward");
                          emitGestureCurlAudio(bInit3d, "backward");
                          applyBack3DFrame(1 - bInit3d);
                          return;
                        }
                      }
                      if (lastIdx >= 2 && currentPageIndex === 1) {
                        if (startBack3DStage(1, 0, "backward", true)) {
                          pGesture.mode = "back3d-drag";
                          var fInit3d = Math.max(0.01, Math.min(0.99, dx / (pw * 0.85)));
                          startCurlSound("backward");
                          emitGestureCurlAudio(fInit3d, "backward");
                          applyBack3DFrame(1 - fInit3d);
                          return;
                        }
                      }
                      pGesture.mode = "back-drag";
                      var corner = pGesture.startPt.y < ph / 2 ? "top" : "bottom";
                      if (startBackCurl(currentPageIndex - 1, corner, true)) {
                        var initProg = Math.max(0.02, Math.min(0.99, dx / (pw * 0.72)));
                        startCurlSound("backward");
                        emitGestureCurlAudio(initProg, "backward");
                        applyBackCurlFrame(initProg);
                      }
                    } else {
                      pGesture.mode = "boundary";
                    }
                  } else {
                    if (fc && fc.getState && fc.getState() === "flipping" && fc.getCalculation && fc.getCalculation()) {
                      if (render && render.finishAnimation) render.finishAnimation();
                      if (fc.reset) fc.reset();
                    }
                    if (lastIdx >= 2 && currentPageIndex === 0) {
                      ui.app.isUserTouch = false;
                      ui.app.isUserMove = false;
                      if (startBack3DStage(0, 1, "forward", true)) {
                        pGesture.mode = "back3d-drag";
                        var oInit3d = Math.max(0.01, Math.min(0.99, -dx / (pw * 0.85)));
                        startCurlSound("forward");
                        emitGestureCurlAudio(oInit3d, "forward");
                        applyBack3DFrame(oInit3d);
                        return;
                      }
                    }
                    if (lastIdx >= 1 && currentPageIndex === lastIdx - 1) {
                      ui.app.isUserTouch = false;
                      ui.app.isUserMove = false;
                      if (startBack3DStage(lastIdx - 1, lastIdx, "forward", true)) {
                        pGesture.mode = "back3d-drag";
                        var cInit3d = Math.max(0.01, Math.min(0.99, -dx / (pw * 0.85)));
                        startCurlSound("forward");
                        emitGestureCurlAudio(cInit3d, "forward");
                        applyBack3DFrame(cInit3d);
                        return;
                      }
                    }
                    if (currentPageIndex < lastIdx) {
                      pGesture.mode = "forward";
                      var edgeOriginX = Math.max(pGesture.startPt.x, pw - 6);
                      pGesture.forwardShiftX = edgeOriginX - pGesture.startPt.x;
                      startCurlSound("forward");
                      emitGestureCurlAudio(Math.max(0.01, Math.min(0.99, -dx / Math.max(80, pw * 0.85))), "forward");
                      ui.app.startUserTouch({ x: edgeOriginX, y: pGesture.startPt.y });
                      ui.app.userMove(
                        { x: Math.max(-pw, pt.x + (pGesture.forwardShiftX || 0)), y: pt.y },
                        isTouch
                      );
                    } else {
                      pGesture.mode = "boundary";
                      triggerLastPageClose();
                    }
                  }
                }
                return;
              }

              if (pGesture.mode === "boundary") {
                return;
              }

              if (pGesture.mode === "back3d-drag" && lastClose.active) {
                var isFwdMove = lastClose.direction === "forward";
                var signedDxMove = isFwdMove ? -dx : dx;
                var dragFracMove = Math.max(0.01, Math.min(0.99, signedDxMove / (pw * 0.85)));
                emitGestureCurlAudio(dragFracMove, lastClose.direction);
                applyBack3DFrame(isFwdMove ? dragFracMove : 1 - dragFracMove);
                return;
              }

              if (pGesture.mode === "back-drag" && backCurl.active) {
                var prog = Math.max(0.02, Math.min(0.99, dx / (pw * 0.72)));
                emitGestureCurlAudio(prog, "backward");
                applyBackCurlFrame(prog);
                return;
              }

              if (pGesture.mode === "forward") {
                emitGestureCurlAudio(Math.max(0.01, Math.min(0.99, -dx / Math.max(80, pw * 0.85))), "forward");
                ui.app.userMove(
                  { x: Math.max(-pw, pt.x + (pGesture.forwardShiftX || 0)), y: pt.y },
                  isTouch
                );
              }
            }

            function endPortraitPress(pt) {
              if (!pGesture.active) return;
              var mode = pGesture.mode;
              var startPt = pGesture.startPt;
              var startTime = pGesture.startTime;
              pGesture.active = false;
              pGesture.mode = "pending";

              if (mode === "boundary") {
                stopCurlSound(false);
                return;
              }

              var pw = (render && render.getRect && render.getRect().pageWidth) || currentPageW;
              var ph = (render && render.getRect && render.getRect().height) || currentPageH;
              var dx = pt.x - startPt.x;
              var dt = Date.now() - startTime;
              var swipeSpeed = Math.min(1.4, Math.max(0.72, Math.abs(dx) / Math.max(120, dt * 0.75)));

              if (mode === "back3d-drag" && lastClose.active) {
                var isFwdEnd = lastClose.direction === "forward";
                var signedDx = isFwdEnd ? -dx : dx;
                var dragFrac3d = Math.max(0, Math.min(1, signedDx / (pw * 0.85)));
                var shouldCommit3d = dragFrac3d >= 0.25 || (signedDx > 22 && dt < 340);
                if (shouldCommit3d) {
                  lastFlipTime = Date.now();
                  var rawDragPages = bookProject.pages || [];
                  var lastDragPage = rawDragPages[rawDragPages.length - 1];
                  var isCoverDrag3d =
                    lastClose.variant === "front" ||
                    (lastDragPage && lastDragPage.template === "cover-back");
                  if (isCoverDrag3d) {
                    stopCurlSound(true);
                    playCoverFlipSound(lastClose.direction, swipeSpeed);
                  } else if (!activeCurl) {
                    playPageTurnSound(swipeSpeed, lastClose.direction);
                  }
                } else {
                  stopCurlSound(false);
                }
                var targetT3d = isFwdEnd ? (shouldCommit3d ? 1 : 0) : shouldCommit3d ? 0 : 1;
                animateBack3D(lastClose.t, targetT3d, shouldCommit3d);
                return;
              }

              if (mode === "back-drag" && backCurl.active) {
                var dragFrac = Math.max(0, Math.min(1, dx / (pw * 0.72)));
                var shouldCommit = dragFrac >= 0.32 || (dx > 22 && dt < 340);
                if (shouldCommit) {
                  lastFlipTime = Date.now();
                  if (!activeCurl) playPageTurnSound(swipeSpeed, "backward");
                } else {
                  stopCurlSound(false);
                }
                animateBackCurl(backCurl.prog, shouldCommit ? 1 : 0, shouldCommit);
                return;
              }

              if (mode === "forward") {
                var isFastLeft = dx < -22 && dt < 340;
                if (
                  isFastLeft &&
                  fc &&
                  fc.getState &&
                  fc.getState() === "user_fold" &&
                  fc.getCalculation &&
                  fc.getCalculation()
                ) {
                  lastFlipTime = Date.now();
                  stopCurlSound(true);
                  playPageTurnSound(swipeSpeed, "forward");
                  var pos = fc.getCalculation().getPosition();
                  var bounds = fc.getBoundsRect();
                  var targetY = fc.getCalculation().getCorner() === "bottom" ? bounds.height : 0;
                  fc.animateFlippingTo(pos, { x: -bounds.pageWidth, y: targetY }, true);
                  ui.app.isUserTouch = false;
                  ui.app.isUserMove = false;
                  return;
                }
                ui.app.userStop(pt, false);
                return;
              }

              var corner = startPt.y < ph / 2 ? "top" : "bottom";
              if (startPt.x <= pw * 0.45) {
                window.__triggerMobileSpinePrev(corner);
              } else {
                finishActiveBackCurlIfCommit();
                var lastIdxTap = pages.length - 1;
                if (currentPageIndex >= lastIdxTap) {
                  triggerLastPageClose();
                  return;
                }
                if (lastIdxTap >= 2 && currentPageIndex === 0) {
                  if (triggerBack3DFlip(0, 1, "forward")) {
                    return;
                  }
                }
                if (lastIdxTap >= 1 && currentPageIndex === lastIdxTap - 1) {
                  if (triggerBack3DFlip(lastIdxTap - 1, lastIdxTap, "forward")) {
                    return;
                  }
                }
                if (fc && fc.getCalculation && fc.getCalculation()) {
                  if (render && render.finishAnimation) render.finishAnimation();
                  if (fc.reset) fc.reset();
                }
                var tNow = Date.now();
                if (tNow - lastFlipTime < 75) return;
                var tRapid = tNow - lastFlipTime < 220;
                lastFlipTime = tNow;
                playPageTurnSound(tRapid ? 1.25 : 1);
                ui.app.isUserTouch = false;
                ui.app.isUserMove = false;
                ui.app.flipNext(corner);
              }
            }

            var origCheckTargetEx = ui.checkTarget ? ui.checkTarget.bind(ui) : null;
            function isInteractiveBookControlEx(target) {
              if (!target || !target.closest) return false;
              return !!target.closest("[data-book-link], [data-book-download], [data-book-cart], [data-book-page], [data-pdf-link], a[href]");
            }
            ui.checkTarget = function (target) {
              if (isInteractiveBookControlEx(target)) return false;
              return origCheckTargetEx ? origCheckTargetEx(target) : true;
            };
            var exCartCount = 0;
            var exToastTimer = null;
            function showExToast(msg) {
              var existing = document.getElementById("book-action-toast");
              if (!existing) {
                existing = document.createElement("div");
                existing.id = "book-action-toast";
                existing.style.cssText = "position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:9999;padding:8px 16px;font-size:12px;font-weight:500;letter-spacing:0.03em;background:rgba(14,17,16,0.95);color:#f3efe6;border:1px solid rgba(201,168,78,0.4);border-radius:2px;box-shadow:0 12px 28px rgba(0,0,0,0.3);pointer-events:none;white-space:nowrap;";
                document.body.appendChild(existing);
              }
              existing.textContent = msg;
              existing.style.display = "block";
              if (exToastTimer) clearTimeout(exToastTimer);
              exToastTimer = setTimeout(function () {
                if (existing) existing.style.display = "none";
              }, 2600);
            }
            if (!mountEl.__bookActionsBound) {
              mountEl.__bookActionsBound = true;
              mountEl.addEventListener("click", function (e) {
                var el = e.target;
                if (!el || !el.closest) return;
                var dlBtn = el.closest("[data-book-download]");
                if (dlBtn) {
                  e.preventDefault();
                  e.stopPropagation();
                  var fName = dlBtn.getAttribute("data-download-name") || "edition-guide.txt";
                  var fContent = dlBtn.getAttribute("data-download-content") || "";
                  try {
                    var blob = new Blob([fContent], { type: "text/plain;charset=utf-8" });
                    var url = URL.createObjectURL(blob);
                    var a = document.createElement("a");
                    a.href = url;
                    a.download = fName;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
                  } catch (err) {}
                  showExToast("Downloaded · " + fName);
                  return;
                }
                var cBtn = el.closest("[data-book-cart]");
                if (cBtn) {
                  e.preventDefault();
                  e.stopPropagation();
                  exCartCount += 1;
                  var cTitle = cBtn.getAttribute("data-cart-title") || bookProject.title;
                  var cPrice = cBtn.getAttribute("data-cart-price") || "";
                  var cSpan = cBtn.querySelector("span");
                  if (cSpan) {
                    cSpan.textContent = "Added to Cart";
                    setTimeout(function () {
                      cSpan.textContent = cBtn.getAttribute("data-original-label") || "Add to Cart";
                    }, 1800);
                  }
                  showExToast("Added to cart · " + cTitle + (cPrice ? " (" + cPrice + ")" : "") + " · " + exCartCount + " item" + (exCartCount > 1 ? "s" : ""));
                  return;
                }
                var pBtn = el.closest("[data-book-page]");
                if (pBtn) {
                  e.preventDefault();
                  e.stopPropagation();
                  var tPage = parseInt(pBtn.getAttribute("data-book-page") || "1", 10);
                  if (!isNaN(tPage) && pageFlipInstance) {
                    pageFlipInstance.flip(Math.max(0, tPage - 1));
                  }
                  return;
                }
                var lEl = el.closest("a[data-book-link], a[href]");
                if (lEl) {
                  e.stopPropagation();
                }
              }, true);
            }

            ui.onMouseDown = function (e) {
              if (isInteractiveBookControlEx(e.target)) return;
              if (!render || render.getOrientation() !== "portrait") {
                origMouseDown(e);
                return;
              }
              if (ui.checkTarget(e.target)) {
                startPortraitPress(ui.getMousePos(e.clientX, e.clientY), false);
                e.preventDefault();
              }
            };

            ui.onMouseMove = function (e) {
              if (!render || render.getOrientation() !== "portrait") {
                origMouseMove(e);
                return;
              }
              movePortraitPress(ui.getMousePos(e.clientX, e.clientY), false);
            };

            ui.onMouseUp = function (e) {
              if (!render || render.getOrientation() !== "portrait") {
                origMouseUp(e);
                return;
              }
              endPortraitPress(ui.getMousePos(e.clientX, e.clientY));
            };

            ui.onTouchStart = function (t) {
              if (isInteractiveBookControlEx(t.target)) return;
              if (ui.checkTarget(t.target) && t.changedTouches.length > 0) {
                var touch = t.changedTouches[0];
                var pt = ui.getMousePos(touch.clientX, touch.clientY);
                if (render && render.getOrientation() === "portrait") {
                  startPortraitPress(pt, true);
                  if (!ui.app.getSettings().mobileScrollSupport && t.cancelable) t.preventDefault();
                } else {
                  ui.touchPoint = { point: pt, time: Date.now() };
                  if (!ui.app.getSettings().mobileScrollSupport && t.cancelable) t.preventDefault();
                }
              }
            };

            ui.onTouchMove = function (t) {
              if (t.changedTouches.length > 0) {
                var touch = t.changedTouches[0];
                var pt = ui.getMousePos(touch.clientX, touch.clientY);
                if (render && render.getOrientation() === "portrait") {
                  movePortraitPress(pt, true);
                  if (t.cancelable) t.preventDefault();
                } else {
                  if (ui.touchPoint && !ui.app.isUserTouch) {
                    var dx = pt.x - ui.touchPoint.point.x;
                    var dy = pt.y - ui.touchPoint.point.y;
                    if (Math.hypot(dx, dy) > 5) ui.app.startUserTouch(ui.touchPoint.point);
                  }
                  if (ui.app.isUserTouch) ui.app.userMove(pt, true);
                  if (t.cancelable) t.preventDefault();
                }
              }
            };

            ui.onTouchEnd = function (t) {
              if (t.changedTouches.length > 0) {
                var touch = t.changedTouches[0];
                var pt = ui.getMousePos(touch.clientX, touch.clientY);
                if (render && render.getOrientation() === "portrait") {
                  endPortraitPress(pt);
                } else {
                  var handledAsSwipe = false;
                  if (ui.touchPoint !== null) {
                    var dx = pt.x - ui.touchPoint.point.x;
                    var dy = Math.abs(pt.y - ui.touchPoint.point.y);
                    var dt = Date.now() - ui.touchPoint.time;
                    var isFastSwipe = Math.abs(dx) > 22 && dy < Math.max(48, Math.abs(dx) * 1.4) && dt < 320;
                    if (isFastSwipe) {
                      if (ui.app.isUserTouch && fc) {
                        if (render && render.finishAnimation) render.finishAnimation();
                        if (fc.reset) fc.reset();
                        ui.app.isUserTouch = false;
                        ui.app.isUserMove = false;
                      }
                      var corner =
                        ui.touchPoint.point.y < ui.app.getRender().getRect().height / 2
                          ? "top"
                          : "bottom";
                      if (dx > 0) ui.app.flipPrev(corner);
                      else ui.app.flipNext(corner);
                      handledAsSwipe = true;
                    } else if (!ui.app.isUserTouch) {
                      ui.app.startUserTouch(ui.touchPoint.point);
                    }
                    ui.touchPoint = null;
                  }
                  ui.app.userStop(pt, handledAsSwipe);
                }
              }
            };

            ui.distElement.addEventListener("mousedown", ui.onMouseDown);
            window.addEventListener("mousemove", ui.onMouseMove);
            window.addEventListener("mouseup", ui.onMouseUp);
            ui.distElement.addEventListener("touchstart", ui.onTouchStart, { passive: false });
            window.addEventListener("touchmove", ui.onTouchMove, { passive: false });
            window.addEventListener("touchend", ui.onTouchEnd);
          }

          if (render && pageCollection && fc) {
            function patchPageGutterClip(pageObj) {
              if (!pageObj || pageObj.__gutterPatched) return;
              pageObj.__gutterPatched = true;
              pageObj.setDensity("soft");
              pageObj.setDrawingDensity("soft");
            }

            var allPages = pageCollection.getPages();
            for (var pIdx = 0; pIdx < allPages.length; pIdx++) {
              patchPageGutterClip(allPages[pIdx]);
            }

            function stripPortraitCurlClone(el, sourcePage) {
              if (!el || el.__curlStripped) return;
              if (sourcePage && el === sourcePage.getElement()) return;
              var allLive = pageCollection.getPages();
              for (var li = 0; li < allLive.length; li++) {
                if (allLive[li] && allLive[li].getElement() === el) return;
              }
              var faces = el.querySelectorAll(".leaf-face");
              if (faces.length > 0) {
                for (var fi = 0; fi < faces.length; fi++) faces[fi].innerHTML = "";
              } else {
                el.innerHTML = "";
              }
              el.__curlStripped = true;
            }

            function placeFlatPortraitPage(pageObj, zIdx, clipPoly) {
              if (!pageObj) return;
              var el = pageObj.getElement();
              if (!el) return;
              var r = render.getRect();
              var pwStr = r.pageWidth + "px";
              var phStr = r.height + "px";
              var topStr = r.top + "px";
              var zStr = String(zIdx);
              if (el.classList && !el.classList.contains("--simple")) el.classList.add("--simple");
              if (el.style.position !== "absolute") el.style.position = "absolute";
              if (el.style.display !== "block") el.style.display = "block";
              if (el.style.left !== "0px") el.style.left = "0px";
              if (el.style.top !== topStr) el.style.top = topStr;
              if (el.style.width !== pwStr) el.style.width = pwStr;
              if (el.style.height !== phStr) el.style.height = phStr;
              if (el.style.zIndex !== zStr) el.style.zIndex = zStr;
              if (el.style.transform !== "") el.style.transform = "";
              if (el.style.transformOrigin !== "") el.style.transformOrigin = "";
              var wantClip = clipPoly || "none";
              if (el.style.clipPath !== wantClip) el.style.clipPath = wantClip;
              if (el.style.webkitClipPath !== wantClip) el.style.webkitClipPath = wantClip;
            }

            if (render.drawOuterShadow) {
              var origDrawOuterShadow = render.drawOuterShadow.bind(render);
              render.drawOuterShadow = function () {
                origDrawOuterShadow();
                if (this.outerShadow) {
                  // In portrait dir 0, bottomPage is flat underneath (+1), outerShadow sits on top of it (+2), below rightPage (+3)
                  var zOff = this.orientation === "portrait" && this.direction === 0 ? 2 : 4;
                  this.outerShadow.style.zIndex = String(this.getSettings().startZIndex + zOff);
                }
              };
            }

            if (render.drawInnerShadow) {
              var origDrawInnerShadow = render.drawInnerShadow.bind(render);
              render.drawInnerShadow = function () {
                origDrawInnerShadow();
                if (this.innerShadow && this.orientation === "portrait") {
                  // Keep innerShadow above rightPage (+3) and below flippingPage (+5)
                  this.innerShadow.style.zIndex = String(this.getSettings().startZIndex + 4);
                }
              };
            }

            // Avoid rewriting cssText="display: none" on all 40+ hidden pages every animation frame
            if (render.clear) {
              var origClear = render.clear.bind(render);
              render.clear = function () {
                if (this.orientation !== "portrait") {
                  origClear();
                  return;
                }
                var pagesArr = this.app.getPageCollection().getPages();
                for (var ci = 0; ci < pagesArr.length; ci++) {
                  var pg = pagesArr[ci];
                  if (pg !== this.leftPage && pg !== this.rightPage && pg !== this.flippingPage && pg !== this.bottomPage) {
                    var pgEl = pg.getElement();
                    if (pgEl && pgEl.style.display !== "none") {
                      pgEl.style.display = "none";
                      pgEl.style.clipPath = "none";
                      pgEl.style.webkitClipPath = "none";
                    }
                  }
                  if (pg.getTemporaryCopy() !== this.flippingPage) {
                    pg.hideTemporaryCopy();
                  }
                }
              };
            }

            // Skip redundant idle drawFrame() DOM mutations at 60fps in portrait mode
            if (render.drawFrame) {
              var origDrawFrame = render.drawFrame.bind(render);
              var lastPortraitIdleKey = "";
              render.drawFrame = function () {
                if (this.orientation === "portrait") {
                  var isIdle = !this.flippingPage && !this.bottomPage && !this.shadow;
                  if (isIdle && this.rightPage) {
                    var rr = this.getRect();
                    var rpIdx = this.app.getPageCollection().getCurrentSpreadIndex();
                    var rpEl = this.rightPage.getElement();
                    var key = rpIdx + ":" + rr.pageWidth + "x" + rr.height + ":" + rr.top;
                    if (
                      key === lastPortraitIdleKey &&
                      rpEl &&
                      rpEl.style.display === "block" &&
                      (!rpEl.style.clipPath || rpEl.style.clipPath === "none")
                    ) {
                      return;
                    }
                    lastPortraitIdleKey = key;
                    this.clear();
                    placeFlatPortraitPage(this.rightPage, this.getSettings().startZIndex + 1, "none");
                    return;
                  }
                  lastPortraitIdleKey = "";
                }
                origDrawFrame();
              };
            }

            // Helper: Compute unpeeled polygon clip-path for the stationary page being lifted
            // so the peeled area behind First Cover (Page 2) and Last Cover is 100% clipped away
            function getUnpeeledClipPolygon(calc, direction) {
              if (!calc) return null;
              var pw = calc.pageWidth;
              var ph = calc.pageHeight;
              var topPt = calc.topIntersectPoint;
              var sidePt = calc.sideIntersectPoint;
              var botPt = calc.bottomIntersectPoint;

              var validCount = (topPt ? 1 : 0) + (sidePt ? 1 : 0) + (botPt ? 1 : 0);
              if (validCount < 2) {
                if (calc.position && calc.position.x < pw * 0.92) {
                  return "polygon(0px 0px, 0px 0px, 0px 0px)";
                }
                return null;
              }

              var pts = [{ x: 0, y: 0 }];
              if (topPt) {
                pts.push(topPt);
              } else {
                pts.push({ x: pw, y: 0 });
              }
              if (sidePt) {
                pts.push(sidePt);
              }
              if (botPt) {
                pts.push(botPt);
              } else {
                pts.push({ x: pw, y: ph });
              }
              pts.push({ x: 0, y: ph });

              var poly = [];
              for (var k = 0; k < pts.length; k++) {
                var p = pts[k];
                var clampedX = Math.max(0, Math.min(pw, p.x));
                var clampedY = Math.max(0, Math.min(ph, p.y));
                var cx = direction === 1 ? pw - clampedX : clampedX;
                var cy = clampedY;
                poly.push(cx.toFixed(1) + "px " + cy.toFixed(1) + "px");
              }
              return "polygon(" + poly.join(", ") + ")";
            }

            // 1. Keep boundsRect.left = 0 when flipping backward in portrait mode
            var origGetRect = render.getRect.bind(render);
            render.getRect = function () {
              if (this.boundsRect === null) this.calculateBoundsRect();
              if (this.orientation === "portrait" && this.direction === 1) {
                return Object.assign({}, this.boundsRect, { left: 0 });
              }
              return origGetRect();
            };

            // 2a. Clip leftPage to the unpeeled polygon during backward flip (direction === 1)
            //     so Page 2 (leftPage) never shows behind the closing Front Cover!
            var origDrawLeftPage = render.drawLeftPage.bind(render);
            render.drawLeftPage = function () {
              if (this.orientation === "portrait") return;
              if (this.leftPage === null) return;
              origDrawLeftPage();
              if (this.direction === 1 && this.flippingPage !== null && fc.getCalculation() !== null) {
                var clipPoly = getUnpeeledClipPolygon(fc.getCalculation(), 1);
                var el = this.leftPage.getElement();
                if (clipPoly && el) {
                  el.style.clipPath = clipPoly;
                  el.style.webkitClipPath = clipPoly;
                }
              }
            };

            // 2b. Clip rightPage to the unpeeled polygon during forward flip (direction === 0)
            //     and portrait backward flip. In portrait dir 0, rightPage sits at zIndex+3 above the
            //     flat unclipped bottomPage (+1) so the incoming page never swaps GPU layers at flip end!
            var origDrawRightPage = render.drawRightPage.bind(render);
            render.drawRightPage = function () {
              if (this.rightPage === null) return;
              if (this.orientation === "portrait") {
                var isFlipActive = this.flippingPage !== null && fc.getCalculation() !== null;
                if (this.direction === 1) {
                  var clipPolyPortrait = isFlipActive ? getUnpeeledClipPolygon(fc.getCalculation(), 1) : "none";
                  placeFlatPortraitPage(
                    this.rightPage,
                    this.getSettings().startZIndex + (isFlipActive ? 3 : 1),
                    clipPolyPortrait || "none"
                  );
                } else {
                  var clipPolyP0 = isFlipActive ? getUnpeeledClipPolygon(fc.getCalculation(), 0) : "none";
                  placeFlatPortraitPage(
                    this.rightPage,
                    this.getSettings().startZIndex + (isFlipActive ? 3 : 1),
                    clipPolyP0 || "none"
                  );
                }
                return;
              }
              origDrawRightPage();
              if (this.direction === 0 && this.flippingPage !== null && fc.getCalculation() !== null) {
                var clipPolyRight = getUnpeeledClipPolygon(fc.getCalculation(), 0);
                var elRight = this.rightPage.getElement();
                if (clipPolyRight && elRight) {
                  elRight.style.clipPath = clipPolyRight;
                  elRight.style.webkitClipPath = clipPolyRight;
                }
              }
            };

            // 3. In portrait dir 0, keep the incoming bottomPage FLAT and UNCLIPPED at zIndex+1
            //    underneath the clipped outgoing rightPage (+3) — eliminates both GPU layer explosion
            //    and the 1-frame white blank when onAnimateEnd transitions bottomPage -> rightPage!
            render.drawBottomPage = function () {
              if (this.bottomPage === null) return;
              if (this.bottomPage === this.flippingPage) return;
              var startZIndex = this.getSettings().startZIndex;
              if (this.orientation === "portrait" && this.direction === 0) {
                placeFlatPortraitPage(this.bottomPage, startZIndex + 1, "none");
                return;
              }
              var el = this.bottomPage.getElement();
              el.style.zIndex = String(startZIndex + 3);
              this.bottomPage.draw("soft");
            };

            // 4. Portrait single-page curl: clean zero-image paper-back sheet for BOTH Forward & Back
            var origGetFlippingPage = pageCollection.getFlippingPage.bind(pageCollection);
            pageCollection.getFlippingPage = function (direction) {
              if (this.render.getOrientation() === "portrait") {
                var srcPage = this.pages[this.currentSpreadIndex];
                var flipping =
                  direction === 1
                    ? srcPage.newTemporaryCopy()
                    : origGetFlippingPage(direction);
                var el = flipping && flipping.getElement ? flipping.getElement() : null;
                if (el) {
                  stripPortraitCurlClone(el, srcPage);
                  el.classList.add("portrait-curl-back");
                  el.classList.toggle("curl-dir-prev", direction === 1);
                  el.classList.toggle("curl-dir-next", direction === 0);
                }
                return flipping;
              }
              return origGetFlippingPage(direction);
            };

            // 5. Reset direction to 0 after flip finishes in portrait mode
            var origReset = fc.reset.bind(fc);
            fc.reset = function () {
              origReset();
              if (this.render.getOrientation() === "portrait") {
                this.render.setDirection(0);
              }
            };

            // 6. Accurate spread-based direction bounds check for both odd and even page counts
            fc.checkDirection = function (direction) {
              var spreads = pageCollection.getSpread();
              var cur = pageCollection.getCurrentSpreadIndex();
              return direction === 0 ? cur < spreads.length - 1 : cur > 0;
            };

            // 7. Portrait mode opens strictly from Right edge (direction 0); Left edge stays locked spine
            var origGetDirectionByPoint = fc.getDirectionByPoint.bind(fc);
            fc.getDirectionByPoint = function (touchPos) {
              if (this.render.getOrientation() === "portrait") {
                return 0;
              }
              return origGetDirectionByPoint(touchPos);
            };

            // 8. Portrait corner peel ONLY on Right corners; Left spine stays locked
            var origIsPointOnCorners = fc.isPointOnCorners.bind(fc);
            fc.isPointOnCorners = function (globalPos) {
              if (this.render.getOrientation() === "portrait") {
                var spreadsC = pageCollection.getSpread();
                var curC = pageCollection.getCurrentSpreadIndex();
                if (curC >= spreadsC.length - 2 || (spreadsC.length >= 3 && curC === 0)) return false;
                var b = this.render.boundsRect || this.getBoundsRect();
                var pw = b.pageWidth;
                var ph = b.height;
                var cornerArea = Math.min(pw, ph) * 0.22;
                var gx = globalPos.x;
                var gy = globalPos.y;
                if (gx < 0 || gx > pw || gy < 0 || gy > ph) return false;
                var nearRight = gx >= pw - cornerArea;
                var nearTop = gy <= cornerArea;
                var nearBottom = gy >= ph - cornerArea;
                return nearRight && (nearTop || nearBottom);
              }
              return origIsPointOnCorners(globalPos);
            };

            // 9. Clean up any active corner-hover peel before starting a drag fold or click flip
            var origFold = fc.fold.bind(fc);
            fc.fold = function (globalPos) {
              if (this.state !== "user_fold" && this.calc !== null) {
                this.render.finishAnimation();
                this.reset();
              }
              if (this.calc === null) {
                var bookPos = this.render.convertToBook(globalPos);
                var dir = this.getDirectionByPoint(bookPos);
                if (!this.checkDirection(dir)) {
                  this.setState("read");
                  return;
                }
              }
              origFold(globalPos);
            };

            var origFlip = fc.flip.bind(fc);
            fc.flip = function (globalPos) {
              if (this.state !== "user_fold" && this.calc !== null) {
                this.render.finishAnimation();
                this.reset();
              }
              origFlip(globalPos);
            };

            // 10. Smooth threshold completion on touch/mouse release for both Next (dir 0) & Prev (dir 1)
            //     Note: In PageFlipCalculator, pos.x is already in local mirrored coordinates
            //     (+pageWidth = unflipped start edge, -pageWidth = flipped target edge) for BOTH directions!
            var origStopMove = fc.stopMove.bind(fc);
            fc.stopMove = function () {
              if (this.calc === null) return;
              if (this.state === "user_fold") {
                var pos = this.calc.getPosition();
                var bounds = this.getBoundsRect();
                var targetY = this.calc.getCorner() === "bottom" ? bounds.height : 0;
                if (pos.x <= bounds.pageWidth * 0.55) {
                  this.animateFlippingTo(pos, { x: -bounds.pageWidth, y: targetY }, true);
                } else {
                  this.animateFlippingTo(pos, { x: bounds.pageWidth, y: targetY }, false);
                }
                return;
              }
              origStopMove();
            };

            // Single source of truth for StPageFlip audio: velocity-aware release/commit
            var origAnimateFlippingTo = fc.animateFlippingTo.bind(fc);
            fc.animateFlippingTo = function (startPt, targetPt, isTurned, sFlag) {
              var hadCurl = !!activeCurl;
              if (isTurned) {
                var aNow = Date.now();
                var aDt = aNow - lastFlipTime;
                if (aDt > 160 && !hadCurl) {
                  lastFlipTime = aNow;
                  playPageTurnSound(aDt < 260 ? 1.15 : 1, dragDir);
                }
                stopCurlSound(true);
                dragDir = "neutral";
              } else {
                stopCurlSound(false);
              }
              return origAnimateFlippingTo(startPt, targetPt, isTurned, sFlag);
            };

            // 11. Portrait Back uses Native StPageFlip Reverse-Next Curl
            var origFlipPrev = fc.flipPrev.bind(fc);
            fc.flipPrev = function (corner) {
              if (!corner) corner = "bottom";
              if (this.render.getOrientation() === "portrait") {
                if (window.__triggerMobileSpinePrev) window.__triggerMobileSpinePrev(corner);
                return;
              }
              origFlipPrev(corner);
            };

            var origFlipNext = fc.flipNext.bind(fc);
            fc.flipNext = function (corner) {
              if (!corner) corner = "bottom";
              if (this.render.getOrientation() === "portrait") {
                var spreads = pageCollection.getSpread();
                var curN = pageCollection.getCurrentSpreadIndex();
                if (curN >= spreads.length - 1) return;
                if (spreads.length >= 3 && curN === 0) {
                  if (triggerBack3DFlip(0, 1, "forward")) return;
                }
                if (spreads.length >= 2 && curN === spreads.length - 2) {
                  if (triggerBack3DFlip(curN, curN + 1, "forward")) return;
                }
                var b = this.render.boundsRect || this.getBoundsRect();
                this.flip({
                  x: b.pageWidth - 16,
                  y: corner === "top" ? 16 : b.height - 16,
                });
                return;
              }
              origFlipNext(corner);
            };
          }

          pf.on("flip", function (e) {
            currentPageIndex = typeof e.data === "number" ? e.data : 0;
            warmPageImages(currentPageIndex);
            updateNavButtons();
            updateBookCoverPosition();
          });

          var lastFoldX = null;
          var lastFoldMs = 0;
          var foldOriginX = null;
          var dragDir = "neutral";

          var trackFoldDir = function (ev) {
            var pt = (ev.touches && ev.touches.length > 0) ? ev.touches[0] : ev;
            var nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (foldOriginX === null) foldOriginX = pt.clientX;
            if (lastFoldX !== null) {
              var dxMove = pt.clientX - lastFoldX;
              if (Math.abs(dxMove) > 2) {
                dragDir = dxMove < 0 ? "forward" : "backward";
              }
              var dtSec = Math.max(0.008, (nowMs - lastFoldMs) / 1000);
              var spanPx = Math.max(100, currentPageW * 0.9);
              var prog = Math.max(0, Math.min(1, Math.abs(pt.clientX - foldOriginX) / spanPx));
              var vel = Math.abs(dxMove) / spanPx / dtSec;
              updateCurlSound(prog, vel, dragDir);
            }
            lastFoldX = pt.clientX;
            lastFoldMs = nowMs;
          };

          if (window.__onDragMoveAudio) {
            window.removeEventListener("mousemove", window.__onDragMoveAudio);
            window.removeEventListener("touchmove", window.__onDragMoveAudio);
          }
          window.__onDragMoveAudio = trackFoldDir;

          pf.on("changeState", function (e) {
            var state = e.data;
            if (state === "user_fold") {
              isAnimating = true;
              lastFoldX = null;
              foldOriginX = null;
              lastFoldMs = typeof performance !== "undefined" ? performance.now() : Date.now();
              dragDir = "neutral";
              warmUpAudio();
              if (!activeCurl) startCurlSound("neutral");
              window.addEventListener("mousemove", trackFoldDir, { passive: true });
              window.addEventListener("touchmove", trackFoldDir, { passive: true });
              updateBookCoverPosition();
            } else if (state === "flipping") {
              isAnimating = true;
              window.removeEventListener("mousemove", trackFoldDir);
              window.removeEventListener("touchmove", trackFoldDir);
              updateBookCoverPosition();
              lastFoldX = null;
              foldOriginX = null;
            } else if (state === "read") {
              isAnimating = false;
              stopCurlSound(false);
              window.removeEventListener("mousemove", trackFoldDir);
              window.removeEventListener("touchmove", trackFoldDir);
              lastFoldX = null;
              foldOriginX = null;
              updateBookCoverPosition();
            }
          });

          pageFlipInstance = pf;
          updateNavButtons();
          // Desktop Spread 3D Rigid Hardcover Flip Controller (Front & Back Covers)
          var deskCover = {
            rafId: null,
            active: false,
            isDragging: false,
            variant: "front",
            direction: "forward",
            fromIdx: 0,
            toIdx: 0,
            t: 0,
            pw: currentPageW,
            stageEl: null,
            leafEl: null,
            frontShadeEl: null,
            backShadeEl: null,
            underShadeEl: null,
          };

          function cleanupDesktopCover3D(restoreIdx, notify) {
            if (deskCover.rafId !== null) {
              cancelAnimationFrame(deskCover.rafId);
              deskCover.rafId = null;
            }
            var cont = document.getElementById("book-container");
            var idx = typeof restoreIdx === "number" ? restoreIdx : currentPageIndex;
            if (deskCover.active) {
              try { pf.turnToPage(idx); } catch (e) {}
              if (render && render.drawFrame) render.drawFrame();
              if (notify) {
                currentPageIndex = idx;
              }
              if (cont) {
                var lastIdx = pageElements.length - 1;
                if (idx === 0) {
                  cont.classList.add("is-cover-closed");
                  cont.classList.remove("is-back-closed");
                } else if (lastIdx > 0 && idx >= lastIdx) {
                  cont.classList.add("is-back-closed");
                  cont.classList.remove("is-cover-closed");
                } else {
                  cont.classList.remove("is-cover-closed", "is-back-closed");
                }
              }
            }
            mountEl.style.visibility = "";
            if (cont) {
              cont.style.transform = "";
              cont.classList.remove("is-desktop-cover3d");
            }
            if (deskCover.stageEl && deskCover.stageEl.parentElement) {
              deskCover.stageEl.parentElement.removeChild(deskCover.stageEl);
            }
            isAnimating = false;
            deskCover.active = false;
            deskCover.isDragging = false;
            deskCover.stageEl = null;
            deskCover.leafEl = null;
            deskCover.frontShadeEl = null;
            deskCover.backShadeEl = null;
            deskCover.underShadeEl = null;
            updateNavButtons();
            updateBookCoverPosition();
          }

          function buildDesktopFace(idx, cls) {
            var face = document.createElement("div");
            face.className = cls;
            var src = pageElements[idx];
            if (src) {
              var clone = src.cloneNode(true);
              clone.style.cssText =
                "display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;";
              clone.querySelectorAll("img").forEach(function (im) {
                im.decoding = "sync";
                im.loading = "eager";
              });
              if (clone.querySelector(".is-cover") || clone.classList.contains("is-cover")) {
                face.classList.add("is-cover-face");
              }
              face.appendChild(clone);
            }
            var shade = document.createElement("div");
            shade.className = "desktop-cover3d-shade";
            face.appendChild(shade);
            return { face: face, shade: shade };
          }

          function applyDesktopFrame(rawT) {
            if (!deskCover.active || !deskCover.leafEl) return;
            var t = Math.max(0, Math.min(1, rawT));
            deskCover.t = t;
            var cont = document.getElementById("book-container");
            var angle = -180 * t;
            var mid = Math.sin(t * Math.PI);
            var liftZ = mid * 14;
            if (cont) {
              var txPct = deskCover.variant === "front" ? -25 + 25 * t : 25 * t;
              cont.style.transform = "translate3d(" + txPct.toFixed(2) + "%,0,0)";
            }
            deskCover.leafEl.style.transform =
              "translate3d(0,0," + liftZ.toFixed(1) + "px) rotateY(" + angle.toFixed(2) + "deg)";
            if (deskCover.frontShadeEl) {
              deskCover.frontShadeEl.style.opacity = (t <= 0.5 ? 0.28 * mid : 0).toFixed(3);
            }
            if (deskCover.backShadeEl) {
              deskCover.backShadeEl.style.opacity = (t >= 0.5 ? 0.28 * mid : 0).toFixed(3);
            }
            if (deskCover.underShadeEl) {
              var sh = deskCover.variant === "front"
                ? Math.min(0.42, 0.36 * Math.sin(Math.min(1, t * 1.15) * Math.PI))
                : Math.min(0.42, 0.36 * mid);
              deskCover.underShadeEl.style.opacity = sh.toFixed(3);
            }
          }

          function startDesktopCoverStage(variant, direction, isDrag) {
            if (document.body.classList.contains("is-mobile")) return false;
            var lastIdx = pageElements.length - 1;
            if (variant === "front" && pageElements.length < 3) return false;
            if (variant === "back" && pageElements.length < 4) return false;
            var cont = document.getElementById("book-container");
            if (!cont) return false;
            if (deskCover.active) cleanupDesktopCover3D(currentPageIndex, false);

            var stageEl = document.createElement("div");
            stageEl.className = "desktop-cover3d-stage";
            stageEl.style.perspective = Math.round(currentPageW * 3.8) + "px";

            var frontIdx, backIdx, underIdx, underSide, fromIdx, toIdx;
            if (variant === "front") {
              frontIdx = 0; backIdx = 1; underIdx = 2; underSide = "right";
              fromIdx = direction === "forward" ? 0 : 1;
              toIdx = direction === "forward" ? 1 : 0;
            } else {
              frontIdx = lastIdx - 1; backIdx = lastIdx; underIdx = lastIdx - 2; underSide = "left";
              fromIdx = direction === "forward" ? lastIdx - 2 : lastIdx;
              toIdx = direction === "forward" ? lastIdx : lastIdx - 2;
            }

            var underEl = document.createElement("div");
            underEl.className = underSide === "right" ? "desktop-cover3d-under-right" : "desktop-cover3d-under-left";
            if (pageElements[underIdx]) {
              var uClone = pageElements[underIdx].cloneNode(true);
              uClone.style.cssText =
                "display:block;position:relative;width:100%;height:100%;left:0;top:0;margin:0;clip-path:none;-webkit-clip-path:none;transform:none;opacity:1;visibility:visible;";
              uClone.querySelectorAll("img").forEach(function (im) {
                im.decoding = "sync";
                im.loading = "eager";
              });
              underEl.appendChild(uClone);
            }
            var underShade = document.createElement("div");
            underShade.className = "desktop-cover3d-under-shade";
            underEl.appendChild(underShade);
            stageEl.appendChild(underEl);

            var leafEl = document.createElement("div");
            leafEl.className = "desktop-cover3d-leaf";
            var frontBuilt = buildDesktopFace(frontIdx, "desktop-cover3d-face desktop-cover3d-face-front");
            var backBuilt = buildDesktopFace(backIdx, "desktop-cover3d-face desktop-cover3d-face-back");
            var edgeEl = document.createElement("div");
            edgeEl.className = "desktop-cover3d-edge";
            leafEl.appendChild(frontBuilt.face);
            leafEl.appendChild(backBuilt.face);
            leafEl.appendChild(edgeEl);
            stageEl.appendChild(leafEl);

            cont.classList.add("is-desktop-cover3d");
            mountEl.style.visibility = "hidden";
            cont.appendChild(stageEl);
            isAnimating = true;

            deskCover.active = true;
            deskCover.isDragging = !!isDrag;
            deskCover.variant = variant;
            deskCover.direction = direction;
            deskCover.fromIdx = fromIdx;
            deskCover.toIdx = toIdx;
            deskCover.pw = currentPageW;
            deskCover.stageEl = stageEl;
            deskCover.leafEl = leafEl;
            deskCover.frontShadeEl = frontBuilt.shade;
            deskCover.backShadeEl = backBuilt.shade;
            deskCover.underShadeEl = underShade;

            applyDesktopFrame(direction === "forward" ? 0 : 1);
            return true;
          }

          function animateDesktopCover3D(fromT, toT, commitOnEnd) {
            if (!deskCover.active) return;
            if (deskCover.rafId !== null) {
              cancelAnimationFrame(deskCover.rafId);
              deskCover.rafId = null;
            }
            deskCover.isDragging = false;
            var destIdx = commitOnEnd ? deskCover.toIdx : deskCover.fromIdx;
            var duration = Math.max(240, Math.round(740 * Math.abs(toT - fromT)));
            var startTime = performance.now();
            function step(now) {
              if (!deskCover.active) return;
              var u = Math.min(1, (now - startTime) / duration);
              var eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
              applyDesktopFrame(fromT + (toT - fromT) * eased);
              if (u < 1) {
                deskCover.rafId = requestAnimationFrame(step);
              } else {
                deskCover.rafId = null;
                cleanupDesktopCover3D(destIdx, commitOnEnd);
              }
            }
            applyDesktopFrame(fromT);
            deskCover.rafId = requestAnimationFrame(step);
          }

          function triggerDesktopCover3D(variant, direction) {
            if (document.body.classList.contains("is-mobile")) return false;
            if (deskCover.active) return true;
            var now = Date.now();
            var dt = now - lastFlipTime;
            if (dt < 75) return true;
            if (!startDesktopCoverStage(variant, direction, false)) return false;
            lastFlipTime = now;
            playCoverFlipSound(direction);
            animateDesktopCover3D(direction === "forward" ? 0 : 1, direction === "forward" ? 1 : 0, true);
            return true;
          }

          window.__triggerDesktopCover3D = triggerDesktopCover3D;
          window.__cancelDesktopCover3D = function () {
            cleanupDesktopCover3D(currentPageIndex, false);
          };

          var deskDrag = null;
          function getDeskClientX(ev) {
            if (ev.touches && ev.touches.length > 0) return ev.touches[0].clientX;
            if (ev.changedTouches && ev.changedTouches.length > 0) return ev.changedTouches[0].clientX;
            return ev.clientX;
          }
          function onDeskMove(ev) {
            if (!deskDrag || !deskCover.active || !deskCover.isDragging) return;
            var dx = getDeskClientX(ev) - deskDrag.startX;
            if (Math.abs(dx) > 6) {
              if (!deskDrag.moved) {
                deskDrag.moved = true;
                startCurlSound(deskDrag.direction);
              }
            }
            var span = Math.max(120, deskCover.pw * 0.95);
            var rawT = deskDrag.direction === "forward"
              ? Math.max(0, Math.min(1, -dx / span))
              : Math.max(0, Math.min(1, 1 - dx / span));
            if (deskDrag.moved) {
              var nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
              var dtSec = Math.max(0.008, (nowMs - deskDrag.lastMs) / 1000);
              var vel = Math.abs(rawT - deskDrag.lastT) / dtSec;
              deskDrag.lastT = rawT;
              deskDrag.lastMs = nowMs;
              updateCurlSound(deskDrag.direction === "forward" ? rawT : 1 - rawT, vel, deskDrag.direction);
            }
            applyDesktopFrame(rawT);
          }
          function onDeskEnd() {
            window.removeEventListener("mousemove", onDeskMove);
            window.removeEventListener("mouseup", onDeskEnd);
            window.removeEventListener("touchmove", onDeskMove);
            window.removeEventListener("touchend", onDeskEnd);
            if (!deskDrag || !deskCover.active) { deskDrag = null; stopCurlSound(false); return; }
            var moved = deskDrag.moved;
            var dir = deskDrag.direction;
            deskDrag = null;
            var t = deskCover.t;
            if (!moved) {
              stopCurlSound(false);
              playCoverFlipSound(dir);
              animateDesktopCover3D(t, dir === "forward" ? 1 : 0, true);
            } else if (dir === "forward") {
              var commitF = t >= 0.16;
              stopCurlSound(commitF);
              if (commitF) playCoverFlipSound("forward");
              animateDesktopCover3D(t, commitF ? 1 : 0, commitF);
            } else {
              var commitB = t <= 0.84;
              stopCurlSound(commitB);
              if (commitB) playCoverFlipSound("backward");
              animateDesktopCover3D(t, commitB ? 0 : 1, commitB);
            }
          }
          function onDeskDown(ev) {
            if (document.body.classList.contains("is-mobile") || deskCover.active) return;
            if (typeof ev.button === "number" && ev.button !== 0) return;
            var tgt = ev.target;
            if (tgt && tgt.closest && tgt.closest("a, button, input, select, textarea, [data-goto-page], [data-pdf-link], .interactive-link")) return;
            var lastIdx = pageElements.length - 1;
            if (lastIdx < 2) return;
            var rect = mountEl.getBoundingClientRect();
            if (rect.width <= 0) return;
            var cx = getDeskClientX(ev);
            var isRightHalf = cx >= rect.left + rect.width / 2;
            var variant = null;
            var dir = "forward";
            if (currentPageIndex === 0 && pageElements.length >= 3) {
              variant = "front"; dir = "forward";
            } else if ((currentPageIndex === 1 || currentPageIndex === 2) && !isRightHalf && pageElements.length >= 3) {
              variant = "front"; dir = "backward";
            } else if (currentPageIndex >= lastIdx - 2 && currentPageIndex < lastIdx && isRightHalf && pageElements.length >= 4) {
              variant = "back"; dir = "forward";
            } else if (currentPageIndex >= lastIdx && pageElements.length >= 4) {
              variant = "back"; dir = "backward";
            }
            if (!variant) return;
            ev.preventDefault();
            ev.stopPropagation();
            warmUpAudio();
            if (!startDesktopCoverStage(variant, dir, true)) return;
            deskDrag = {
              startX: cx,
              moved: false,
              variant: variant,
              direction: dir,
              lastT: dir === "forward" ? 0 : 1,
              lastMs: typeof performance !== "undefined" ? performance.now() : Date.now(),
            };
            window.addEventListener("mousemove", onDeskMove, { passive: true });
            window.addEventListener("mouseup", onDeskEnd);
            window.addEventListener("touchmove", onDeskMove, { passive: true });
            window.addEventListener("touchend", onDeskEnd);
          }
          if (!isMobile) {
            mountEl.addEventListener("mousedown", onDeskDown, true);
            mountEl.addEventListener("touchstart", onDeskDown, { capture: true, passive: false });
            window.__cleanupDesktopCover3DListeners = function () {
              mountEl.removeEventListener("mousedown", onDeskDown, true);
              mountEl.removeEventListener("touchstart", onDeskDown, true);
              window.removeEventListener("mousemove", onDeskMove);
              window.removeEventListener("mouseup", onDeskEnd);
              window.removeEventListener("touchmove", onDeskMove);
              window.removeEventListener("touchend", onDeskEnd);
              cleanupDesktopCover3D(currentPageIndex, false);
            };
          } else {
            window.__cleanupDesktopCover3DListeners = null;
          }

          // Suppress soft paper corner-curl hover preview on rigid Front & Back hardcovers
          if (fc && typeof fc.showCorner === "function") {
            var origShowCorner = fc.showCorner.bind(fc);
            fc.showCorner = function (globalPos) {
              var lastIdx = pageElements.length - 1;
              var cur = currentPageIndex;
              var isPortrait = this.render && this.render.getOrientation && this.render.getOrientation() === "portrait";
              var r = this.render && this.render.getRect ? this.render.getRect() : null;
              var midX = (r && r.left ? r.left : 0) + (r && r.pageWidth ? r.pageWidth : currentPageW);

              var suppress =
                deskCover.active ||
                (isPortrait
                  ? cur === 0 || (lastIdx >= 1 && cur >= lastIdx)
                  : (cur === 0 && pageElements.length >= 3) ||
                    (cur >= lastIdx && pageElements.length >= 4) ||
                    ((cur === 1 || cur === 2) && pageElements.length >= 3 && globalPos.x < midX) ||
                    (cur >= lastIdx - 2 && cur < lastIdx && pageElements.length >= 4 && globalPos.x >= midX));

              if (suppress) {
                if (this.calc) {
                  if (this.reset) this.reset();
                  if (this.render && this.render.setFlippingPage) this.render.setFlippingPage(null);
                  if (this.render && this.render.setBottomPage) this.render.setBottomPage(null);
                  if (this.render && this.render.clearShadow) this.render.clearShadow();
                  if (this.render && this.render.drawFrame) this.render.drawFrame();
                }
                return;
              }
              origShowCorner(globalPos);
            };
          }

          updateBookCoverPosition();
        }

        function isAtLastSpread() {
          if (!pageFlipInstance) return currentPageIndex >= totalPagesCount - 1;
          var pc = pageFlipInstance.getPageCollection();
          if (!pc) return currentPageIndex >= totalPagesCount - 1;
          return pc.getCurrentSpreadIndex() >= pc.getSpread().length - 1;
        }

        function updateBookCoverPosition() {
          var container = document.getElementById("book-container");
          if (!container) return;
          var isMobile = document.body.classList.contains("is-mobile");

          if (isAnimating) {
            container.classList.add("is-flipping-active");
          } else {
            container.classList.remove("is-flipping-active");
          }

          if (!isMobile && currentPageIndex === 0 && !isAnimating) {
            container.classList.add("is-cover-closed");
            container.classList.remove("is-back-closed");
          } else if (
            !isMobile &&
            totalPagesCount > 1 &&
            currentPageIndex >= totalPagesCount - 1 &&
            !isAnimating
          ) {
            container.classList.add("is-back-closed");
            container.classList.remove("is-cover-closed");
          } else {
            container.classList.remove("is-cover-closed", "is-back-closed");
          }

          var spineCrease = document.getElementById("mobile-spine-crease");
          if (spineCrease && isMobile) {
            var rawForSpine = bookProject.pages || [];
            var lastRawForSpine = rawForSpine[rawForSpine.length - 1];
            var onMobBackCover =
              totalPagesCount > 1 &&
              currentPageIndex >= totalPagesCount - 1 &&
              lastRawForSpine &&
              lastRawForSpine.template === "cover-back";
            if (onMobBackCover) {
              spineCrease.style.left = "auto";
              spineCrease.style.right = "0";
              spineCrease.style.background =
                "linear-gradient(to left, rgba(15,23,42,0.2) 0%, rgba(255,255,255,0.14) 38%, rgba(0,0,0,0) 100%)";
            } else {
              spineCrease.style.left = "0";
              spineCrease.style.right = "auto";
              spineCrease.style.background =
                "linear-gradient(to right, rgba(15,23,42,0.14) 0%, rgba(255,255,255,0.18) 38%, rgba(0,0,0,0) 100%)";
            }
          }
        }

        function updateNavButtons() {
          var prevBtn = document.getElementById("btn-prev-corner");
          var nextBtn = document.getElementById("btn-next-corner");
          if (prevBtn) prevBtn.disabled = currentPageIndex <= 0;
          if (nextBtn) {
            var rawForBtn = bookProject.pages || [];
            var lastRawForBtn = rawForBtn[rawForBtn.length - 1];
            var isBackCoverEnd = !!(lastRawForBtn && lastRawForBtn.template === "cover-back");
            nextBtn.disabled =
              isAtLastSpread() &&
              (!document.body.classList.contains("is-mobile") || isBackCoverEnd);
          }
          var jumpInput = document.getElementById("page-jump-input");
          var jumpTotal = document.getElementById("page-jump-total");
          if (jumpInput) {
            jumpInput.max = String(totalPagesCount);
            if (document.activeElement !== jumpInput) {
              jumpInput.value = String(currentPageIndex + 1);
            }
          }
          if (jumpTotal) {
            jumpTotal.textContent = "/ " + totalPagesCount;
          }
        }

        window.handlePageJumpKey = function (e) {
          e.stopPropagation();
          if (e.key === "Enter") {
            var inputEl = e.target;
            var parsed = parseInt(inputEl.value, 10);
            if (!isNaN(parsed)) {
              var targetIdx = Math.max(0, Math.min(totalPagesCount - 1, parsed - 1));
              inputEl.value = String(targetIdx + 1);
              window.goToLeaf(targetIdx);
            } else {
              inputEl.value = String(currentPageIndex + 1);
            }
            inputEl.blur();
          }
        };

        window.handlePageJumpBlur = function (inputEl) {
          var parsed = parseInt(inputEl.value, 10);
          if (!isNaN(parsed)) {
            var targetIdx = Math.max(0, Math.min(totalPagesCount - 1, parsed - 1));
            inputEl.value = String(targetIdx + 1);
            window.goToLeaf(targetIdx);
          } else {
            inputEl.value = String(currentPageIndex + 1);
          }
        };

        // Standard ISO 216 A4 Aspect Ratio
        var A4_RATIO = Math.SQRT2;

        function updateBookDimensions() {
          var wrapper = document.getElementById("flipbook-wrapper");
          if (!wrapper) return;

          var isFull = !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement ||
            wrapper.classList.contains("is-pseudo-fullscreen")
          );

          var vw = isFull
            ? window.innerWidth || wrapper.clientWidth || 800
            : wrapper.clientWidth || window.innerWidth || 800;
          var vh = isFull
            ? window.innerHeight || wrapper.clientHeight || 600
            : wrapper.clientHeight || window.innerHeight || 600;

          var isMobile = vw < 768 || (vw < 900 && vh > vw);

          if (isMobile) {
            document.body.classList.add("is-mobile");
          } else {
            document.body.classList.remove("is-mobile");
          }

          var pageW, pageH;
          if (isMobile) {
            var mobWPad = isFull ? 12 : 28;
            var mobHPad = isFull ? 48 : 96;
            var maxAvailW = Math.min(vw - mobWPad, isFull ? 960 : 520);
            var maxAvailH = vh - mobHPad;

            if (maxAvailW * A4_RATIO <= maxAvailH) {
              pageW = Math.max(240, maxAvailW);
              pageH = Math.round(pageW * A4_RATIO);
            } else {
              pageH = Math.max(340, maxAvailH);
              pageW = Math.round(pageH / A4_RATIO);
            }
          } else {
            var deskWPad = isFull ? 28 : 120;
            var deskHPad = isFull ? 32 : 90;
            var maxBookTotalW = Math.min(vw - deskWPad, isFull ? 2400 : 1560);
            var maxAvailHDesktop = vh - deskHPad;

            if ((maxBookTotalW / 2) * A4_RATIO <= maxAvailHDesktop) {
              pageW = Math.max(260, Math.floor(maxBookTotalW / 2));
              pageH = Math.round(pageW * A4_RATIO);
            } else {
              pageH = Math.max(360, Math.floor(maxAvailHDesktop));
              pageW = Math.round(pageH / A4_RATIO);
            }
          }

          pageW = Math.round(pageW);
          pageH = Math.round(pageH);
          currentPageW = pageW;
          currentPageH = pageH;

          var BASE_PAGE_W = 480;
          var scale = pageW / BASE_PAGE_W;

          document.documentElement.style.setProperty("--page-w", pageW + "px");
          document.documentElement.style.setProperty("--page-h", pageH + "px");
          document.documentElement.style.setProperty("--page-scale", scale.toFixed(4));
          document.documentElement.style.setProperty("--a4-scale", scale.toFixed(4));

          // Ignore minor mobile vertical viewport jitter (URL bar collapse/expand during touch)
          // so the flipbook never tears down and blinks mid-reading.
          if (
            pageFlipInstance &&
            isMobile &&
            isMobile === lastBuiltMobile &&
            isFull === lastIsFull &&
            Math.abs(vw - lastViewportW) < 4 &&
            Math.abs(vh - lastViewportH) < 120
          ) {
            return;
          }

          if (
            isMobile !== lastBuiltMobile ||
            isFull !== lastIsFull ||
            Math.abs(pageW - lastBuiltPageW) >= 2 ||
            Math.abs(pageH - lastBuiltPageH) >= 2 ||
            !pageFlipInstance
          ) {
            lastBuiltMobile = isMobile;
            lastBuiltPageW = pageW;
            lastBuiltPageH = pageH;
            lastViewportW = vw;
            lastViewportH = vh;
            lastIsFull = isFull;
            constructFlipbook();
          }
        }

        // Public Navigation Functions
        window.flipNext = function () {
          if (!pageFlipInstance) return;
          if (document.body.classList.contains("is-mobile")) {
            if (isAtLastSpread() && window.__triggerMobileLastClose) {
              window.__triggerMobileLastClose("bottom");
              return;
            }
            if (
              totalPagesCount >= 3 &&
              currentPageIndex === 0 &&
              window.__triggerMobileBack3DFlip
            ) {
              if (window.__triggerMobileBack3DFlip(0, 1, "forward")) {
                return;
              }
            }
            if (
              totalPagesCount >= 2 &&
              currentPageIndex === totalPagesCount - 2 &&
              window.__triggerMobileBack3DFlip
            ) {
              if (window.__triggerMobileBack3DFlip(totalPagesCount - 2, totalPagesCount - 1, "forward")) {
                return;
              }
            }
          } else if (window.__triggerDesktopCover3D) {
            if (totalPagesCount >= 3 && currentPageIndex === 0) {
              if (window.__triggerDesktopCover3D("front", "forward")) return;
            }
            if (totalPagesCount >= 4 && currentPageIndex >= totalPagesCount - 3 && currentPageIndex < totalPagesCount - 1) {
              if (window.__triggerDesktopCover3D("back", "forward")) return;
            }
          }
          var now = Date.now();
          if (now - lastFlipTime < 75) return;
          if (window.__finishMobileBackCurlIfActive) window.__finishMobileBackCurlIfActive();
          if (isAtLastSpread()) return;
          var isRapid = now - lastFlipTime < 220;
          lastFlipTime = now;
          playPageTurnSound(isRapid ? 1.25 : 1, "forward");
          pageFlipInstance.flipNext("bottom");
        };

        window.flipPrev = function () {
          if (!pageFlipInstance) return;
          if (document.body.classList.contains("is-mobile") && window.__triggerMobileSpinePrev) {
            window.__triggerMobileSpinePrev("bottom");
            return;
          }
          if (!document.body.classList.contains("is-mobile") && window.__triggerDesktopCover3D) {
            if (totalPagesCount >= 3 && (currentPageIndex === 1 || currentPageIndex === 2)) {
              if (window.__triggerDesktopCover3D("front", "backward")) return;
            }
            if (totalPagesCount >= 4 && currentPageIndex >= totalPagesCount - 1) {
              if (window.__triggerDesktopCover3D("back", "backward")) return;
            }
          }
          var now = Date.now();
          if (now - lastFlipTime < 75 || currentPageIndex <= 0) return;
          var isRapid = now - lastFlipTime < 220;
          lastFlipTime = now;
          playPageTurnSound(isRapid ? 1.25 : 1, "backward");
          pageFlipInstance.flipPrev("bottom");
        };

        window.goToLeaf = function (targetIdx) {
          if (!pageFlipInstance) return;
          var clamped = Math.max(0, Math.min(totalPagesCount - 1, targetIdx));
          if (clamped === currentPageIndex) return;
          if (window.__cancelMobileBackCurl) window.__cancelMobileBackCurl();
          if (window.__cancelDesktopCover3D) window.__cancelDesktopCover3D();
          lastFlipTime = Date.now();
          playPageTurnSound(1, clamped > currentPageIndex ? "forward" : "backward");
          pageFlipInstance.turnToPage(clamped);
          currentPageIndex = clamped;
          updateNavButtons();
          updateBookCoverPosition();
        };

        window.goToChapter = function (deskIdx, mobIdx) {
          var pageTarget = mobIdx !== undefined ? mobIdx : deskIdx;
          window.goToLeaf(pageTarget);
        };

        // Sound Toggle
        window.toggleSound = function () {
          soundEnabled = !soundEnabled;
          if (!soundEnabled) {
            stopCurlSound(false);
          }
          var btn = document.getElementById("btn-sound");
          var icon = document.getElementById("icon-sound");
          if (btn) {
            btn.style.opacity = soundEnabled ? "1" : "0.4";
            btn.title = soundEnabled ? "Mute Sound" : "Enable Sound";
          }
          if (icon) {
            if (soundEnabled) {
              icon.innerHTML =
                '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>';
            } else {
              icon.innerHTML =
                '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';
            }
          }
        };

        // Fullscreen Toggle
        window.toggleFullscreen = function () {
          var wrapper = document.getElementById("flipbook-wrapper");
          if (!wrapper) return;
          var isNativeFull = !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
          );
          var isPseudoFull = wrapper.classList.contains("is-pseudo-fullscreen");

          if (isNativeFull || isPseudoFull) {
            wrapper.classList.remove("is-pseudo-fullscreen");
            updateFullscreenIcon(false);
            if (isNativeFull) {
              var exit =
                document.exitFullscreen ||
                document.webkitExitFullscreen ||
                document.mozCancelFullScreen ||
                document.msExitFullscreen;
              if (exit) {
                try {
                  var exitRes = exit.call(document);
                  if (exitRes && typeof exitRes.catch === "function") {
                    exitRes.catch(function () {});
                  }
                } catch (err) {}
              }
            }
            setTimeout(updateBookDimensions, 60);
            setTimeout(updateBookDimensions, 240);
          } else {
            var activatePseudo = function () {
              wrapper.classList.add("is-pseudo-fullscreen");
              updateFullscreenIcon(true);
              setTimeout(updateBookDimensions, 60);
            };

            var req =
              wrapper.requestFullscreen ||
              wrapper.webkitRequestFullscreen ||
              wrapper.mozRequestFullScreen ||
              wrapper.msRequestFullscreen;
            if (req) {
              try {
                var reqRes = req.call(wrapper);
                if (reqRes && typeof reqRes.then === "function") {
                  reqRes
                    .then(function () {
                      wrapper.classList.remove("is-pseudo-fullscreen");
                      updateFullscreenIcon(true);
                      setTimeout(updateBookDimensions, 80);
                      setTimeout(updateBookDimensions, 240);
                    })
                    .catch(function () {
                      activatePseudo();
                    });
                } else {
                  updateFullscreenIcon(true);
                  setTimeout(updateBookDimensions, 80);
                }
              } catch (err) {
                activatePseudo();
              }
            } else {
              activatePseudo();
            }
          }
        };

        function updateFullscreenIcon(isFull) {
          var wrapper = document.getElementById("flipbook-wrapper");
          if (typeof isFull === "undefined") {
            isFull = !!(
              document.fullscreenElement ||
              document.webkitFullscreenElement ||
              document.mozFullScreenElement ||
              document.msFullscreenElement ||
              (wrapper && wrapper.classList.contains("is-pseudo-fullscreen"))
            );
          }
          var btn = document.getElementById("btn-fullscreen");
          if (btn) {
            btn.title = isFull ? "Minimize (Exit Fullscreen)" : "Maximize (Fullscreen)";
          }
          var icon = document.getElementById("icon-fullscreen");
          if (icon) {
            if (isFull) {
              icon.innerHTML =
                '<path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path>';
            } else {
              icon.innerHTML =
                '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>';
            }
          }
        }

        var fullscreenEvents = [
          "fullscreenchange",
          "webkitfullscreenchange",
          "mozfullscreenchange",
          "MSFullscreenChange",
        ];
        fullscreenEvents.forEach(function (evt) {
          document.addEventListener(evt, function () {
            var isNative = !!(
              document.fullscreenElement ||
              document.webkitFullscreenElement ||
              document.mozFullScreenElement ||
              document.msFullscreenElement
            );
            var wrapper = document.getElementById("flipbook-wrapper");
            if (!isNative && wrapper) {
              wrapper.classList.remove("is-pseudo-fullscreen");
            }
            updateFullscreenIcon(isNative);
            setTimeout(updateBookDimensions, 100);
          });
        });

        // ============================================================
        // Flutter-Style Offline Download Manager (Image / ZIP / PDF)
        // ============================================================
        var DL_GOOGLE_FONTS_URL =
          "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;800;900&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap";
        var dlState = {
          overlay: null,
          card: null,
          sessionId: 0,
          abortCtrl: null,
          modalOpen: false,
          locked: false,
          historyPushed: false,
          closingFromPop: false,
          skipFonts: false,
          fontsInlinedCss: null,
          toastTimer: null,
        };

        function dlSafeFileBase() {
          var raw = (bookProject && bookProject.title ? String(bookProject.title) : "flipbook")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
          return raw || "flipbook";
        }

        function dlIsPureImagePage(p) {
          if (!p || !p.imageUrl) return false;
          return !!(p.isPdfPage || p.template === "pdf-page" || p.template === "image-full-bleed");
        }

        function dlBookHasHtmlPages() {
          var list = (bookProject && bookProject.pages) || [];
          for (var i = 0; i < list.length; i++) {
            if (!dlIsPureImagePage(list[i])) return true;
          }
          return false;
        }

        function dlEnsureDom() {
          if (dlState.overlay) return;
          var ov = document.createElement("div");
          ov.id = "dl-modal-backdrop";
          ov.className = "dl-backdrop";
          ov.addEventListener("click", function (ev) {
            if (ev.target === ov && !dlState.locked) {
              dlCloseModal(true);
            }
          });
          var card = document.createElement("div");
          card.className = "dl-card";
          card.addEventListener("click", function (ev) { ev.stopPropagation(); });
          ov.appendChild(card);
          document.body.appendChild(ov);
          dlState.overlay = ov;
          dlState.card = card;

          window.addEventListener("popstate", function () {
            if (dlState.modalOpen) {
              dlState.closingFromPop = true;
              dlState.historyPushed = false;
              dlCancelActiveJob();
              dlHideOverlay();
              dlState.closingFromPop = false;
            }
          });
        }

        function dlShowToast(msg) {
          var t = document.getElementById("dl-toast");
          if (!t) {
            t = document.createElement("div");
            t.id = "dl-toast";
            t.className = "dl-toast";
            document.body.appendChild(t);
          }
          t.textContent = msg;
          t.classList.add("is-open");
          if (dlState.toastTimer) clearTimeout(dlState.toastTimer);
          dlState.toastTimer = setTimeout(function () {
            t.classList.remove("is-open");
          }, 2400);
        }

        function dlPushHistoryIfNeeded() {
          if (!dlState.historyPushed) {
            try {
              window.history.pushState({ dlPopup: true }, "");
              dlState.historyPushed = true;
            } catch (e) {}
          }
        }

        function dlHideOverlay() {
          if (dlState.overlay) dlState.overlay.classList.remove("is-open");
          dlState.modalOpen = false;
          dlState.locked = false;
        }

        function dlCancelActiveJob() {
          dlState.sessionId++;
          if (dlState.abortCtrl) {
            try { dlState.abortCtrl.abort(); } catch (e) {}
            dlState.abortCtrl = null;
          }
        }

        function dlCloseModal(popBack) {
          dlCancelActiveJob();
          dlHideOverlay();
          if (popBack && dlState.historyPushed && !dlState.closingFromPop) {
            dlState.historyPushed = false;
            try { window.history.back(); } catch (e) {}
          }
        }

        function dlCloseIconSvg() {
          return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        }

        function dlOpenOverlay(html, locked) {
          dlEnsureDom();
          dlState.card.innerHTML = html;
          dlState.locked = !!locked;
          dlState.modalOpen = true;
          dlState.overlay.classList.add("is-open");
          dlPushHistoryIfNeeded();
        }

        function dlUpdateProgress(pct, label, sub) {
          var p = Math.max(0, Math.min(100, Math.round(pct)));
          var fill = document.getElementById("dl-prog-fill");
          var pctEl = document.getElementById("dl-prog-pct");
          var lblEl = document.getElementById("dl-prog-label");
          var titleEl = document.getElementById("dl-prog-title");
          if (fill) fill.style.width = p + "%";
          if (pctEl) pctEl.textContent = p + "%";
          if (lblEl && typeof sub === "string") lblEl.textContent = sub;
          if (titleEl && typeof label === "string") titleEl.textContent = label;
        }

        function dlShowProgressModal(title, initialLabel) {
          var html =
            '<div class="dl-header">' +
              '<span class="dl-title" id="dl-prog-title">' + title + '</span>' +
              '<button type="button" class="dl-close-btn" id="dl-btn-cancel" aria-label="Close">' + dlCloseIconSvg() + '</button>' +
            '</div>' +
            '<div class="dl-progress-track"><div class="dl-progress-fill" id="dl-prog-fill"></div></div>' +
            '<div class="dl-progress-row">' +
              '<span id="dl-prog-label">' + (initialLabel || "") + '</span>' +
              '<span class="dl-progress-pct" id="dl-prog-pct">0%</span>' +
            '</div>';
          dlOpenOverlay(html, true);
          var cancelBtn = document.getElementById("dl-btn-cancel");
          if (cancelBtn) {
            cancelBtn.addEventListener("click", function () {
              dlCloseModal(true);
              dlShowToast("Cancelled");
            });
          }
        }

        function dlShowOfflinePrompt() {
          var html =
            '<div class="dl-header">' +
              '<span class="dl-title">Internet Off</span>' +
              '<button type="button" class="dl-close-btn" id="dl-off-x" aria-label="Close">' + dlCloseIconSvg() + '</button>' +
            '</div>' +
            '<div class="dl-center-icon">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
                '<line x1="1" y1="1" x2="23" y2="23"/>' +
                '<path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/>' +
                '<path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/>' +
                '<path d="M10.71 5.05A16 16 0 0 1 22.58 9"/>' +
                '<path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/>' +
                '<path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>' +
                '<line x1="12" y1="20" x2="12.01" y2="20"/>' +
              '</svg>' +
            '</div>' +
            '<div class="dl-sub">Exact fonts aur CSS ke liye internet on karein.</div>' +
            '<div class="dl-btn-row">' +
              '<button type="button" class="dl-btn dl-btn-secondary" id="dl-off-skip">No, Download</button>' +
              '<button type="button" class="dl-btn dl-btn-primary" id="dl-off-ok">OK</button>' +
            '</div>';
          dlOpenOverlay(html, false);
          var xBtn = document.getElementById("dl-off-x");
          var okBtn = document.getElementById("dl-off-ok");
          var skipBtn = document.getElementById("dl-off-skip");
          if (xBtn) xBtn.addEventListener("click", function () { dlCloseModal(true); });
          if (okBtn) okBtn.addEventListener("click", function () { dlCloseModal(true); });
          if (skipBtn) skipBtn.addEventListener("click", function () {
            dlState.skipFonts = true;
            dlShowOptionsModal();
          });
        }

        function dlGetVisiblePages() {
          var isMob = document.body.classList.contains("is-mobile");
          var safeCur = Math.max(0, Math.min(totalPagesCount - 1, currentPageIndex));
          if (isMob || !pageFlipInstance) return [safeCur];
          try {
            var pc = pageFlipInstance.getPageCollection();
            if (pc && pc.getSpread && pc.getCurrentSpreadIndex) {
              var spreads = pc.getSpread();
              var pair = spreads[pc.getCurrentSpreadIndex()];
              if (pair && pair.length === 2) {
                var a = Math.max(0, Math.min(totalPagesCount - 1, pair[0]));
                var b = Math.max(0, Math.min(totalPagesCount - 1, pair[1]));
                if (a !== b) return [a, b];
              }
            }
          } catch (e) {}
          return [safeCur];
        }

        function dlShowOptionsModal() {
          var visible = dlGetVisiblePages();
          var curNum = Math.max(1, Math.min(totalPagesCount, visible[0] + 1));
          var pageChoicesHtml = "";
          if (visible.length === 2) {
            var lNum = visible[0] + 1;
            var rNum = visible[1] + 1;
            pageChoicesHtml =
              '<div class="dl-spread-row">' +
                '<button type="button" class="dl-spread-btn" id="dl-opt-left">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="3" x2="12" y2="21"/></svg>' +
                  '<span class="dl-sb-title">Left Page</span>' +
                  '<span class="dl-sb-sub">Page ' + lNum + '</span>' +
                '</button>' +
                '<button type="button" class="dl-spread-btn" id="dl-opt-right">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="12" y1="3" x2="12" y2="21"/></svg>' +
                  '<span class="dl-sb-title">Right Page</span>' +
                  '<span class="dl-sb-sub">Page ' + rNum + '</span>' +
                '</button>' +
              '</div>' +
              '<button type="button" class="dl-option" id="dl-opt-both">' +
                '<span class="dl-opt-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><line x1="12" y1="4" x2="12" y2="20"/></svg></span>' +
                '<span class="dl-opt-label">Both Pages</span>' +
                '<span class="dl-opt-badge">' + lNum + '–' + rNum + '</span>' +
              '</button>';
          } else {
            pageChoicesHtml =
              '<button type="button" class="dl-option" id="dl-opt-curr">' +
                '<span class="dl-opt-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span>' +
                '<span class="dl-opt-label">Current Image</span>' +
                '<span class="dl-opt-badge">Page ' + curNum + '</span>' +
              '</button>';
          }
          var html =
            '<div class="dl-header">' +
              '<span class="dl-title">Download</span>' +
              '<button type="button" class="dl-close-btn" id="dl-opt-x" aria-label="Close">' + dlCloseIconSvg() + '</button>' +
            '</div>' +
            '<div class="dl-option-list">' +
              pageChoicesHtml +
              '<button type="button" class="dl-option" id="dl-opt-zip">' +
                '<span class="dl-opt-icon is-zip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span>' +
                '<span class="dl-opt-label">Images (ZIP)</span>' +
                '<span class="dl-opt-badge">' + totalPagesCount + '</span>' +
              '</button>' +
              '<button type="button" class="dl-option" id="dl-opt-pdf">' +
                '<span class="dl-opt-icon is-pdf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/></svg></span>' +
                '<span class="dl-opt-label">Download PDF</span>' +
                '<span class="dl-opt-badge">PDF</span>' +
              '</button>' +
            '</div>';
          dlOpenOverlay(html, false);
          document.getElementById("dl-opt-x").addEventListener("click", function () { dlCloseModal(true); });
          if (visible.length === 2) {
            document.getElementById("dl-opt-left").addEventListener("click", function () {
              dlRunCurrentImage(visible[0]);
            });
            document.getElementById("dl-opt-right").addEventListener("click", function () {
              dlRunCurrentImage(visible[1]);
            });
            document.getElementById("dl-opt-both").addEventListener("click", function () {
              dlRunSpreadImage(visible[0], visible[1]);
            });
          } else {
            document.getElementById("dl-opt-curr").addEventListener("click", function () {
              dlRunCurrentImage(visible[0]);
            });
          }
          document.getElementById("dl-opt-zip").addEventListener("click", function () {
            dlShowRangeModal("zip");
          });
          document.getElementById("dl-opt-pdf").addEventListener("click", function () {
            dlShowRangeModal("pdf");
          });
        }

        function dlShowRangeModal(kind) {
          var isPdf = kind === "pdf";
          var html =
            '<div class="dl-header">' +
              '<span class="dl-title">' + (isPdf ? "Download PDF" : "Images (ZIP)") + '</span>' +
              '<button type="button" class="dl-close-btn" id="dl-rng-x" aria-label="Close">' + dlCloseIconSvg() + '</button>' +
            '</div>' +
            '<div class="dl-range-row">' +
              '<div class="dl-range-field"><label for="dl-from-inp">From</label><input id="dl-from-inp" type="number" inputmode="numeric" min="1" max="' + totalPagesCount + '" value="1" /></div>' +
              '<span class="dl-range-dash">&ndash;</span>' +
              '<div class="dl-range-field"><label for="dl-to-inp">To</label><input id="dl-to-inp" type="number" inputmode="numeric" min="1" max="' + totalPagesCount + '" value="' + totalPagesCount + '" /></div>' +
            '</div>' +
            '<div class="dl-range-meta" id="dl-rng-meta">' + totalPagesCount + ' pages</div>' +
            '<div class="dl-btn-row">' +
              '<button type="button" class="dl-btn dl-btn-secondary" id="dl-rng-back">Back</button>' +
              '<button type="button" class="dl-btn dl-btn-primary" id="dl-rng-go">Download</button>' +
            '</div>';
          dlOpenOverlay(html, false);
          var fInp = document.getElementById("dl-from-inp");
          var tInp = document.getElementById("dl-to-inp");
          var meta = document.getElementById("dl-rng-meta");
          function readRange() {
            var a = parseInt(fInp.value, 10);
            var b = parseInt(tInp.value, 10);
            if (isNaN(a)) a = 1;
            if (isNaN(b)) b = totalPagesCount;
            a = Math.max(1, Math.min(totalPagesCount, a));
            b = Math.max(1, Math.min(totalPagesCount, b));
            if (a > b) { var tmp = a; a = b; b = tmp; }
            return { from: a, to: b };
          }
          function syncMeta() {
            var r = readRange();
            var cnt = r.to - r.from + 1;
            meta.textContent = cnt + (cnt === 1 ? " page" : " pages");
          }
          fInp.addEventListener("input", syncMeta);
          tInp.addEventListener("input", syncMeta);
          document.getElementById("dl-rng-x").addEventListener("click", function () { dlCloseModal(true); });
          document.getElementById("dl-rng-back").addEventListener("click", function () { dlShowOptionsModal(); });
          document.getElementById("dl-rng-go").addEventListener("click", function () {
            var r = readRange();
            if (isPdf) dlRunPdfExport(r.from - 1, r.to - 1);
            else dlRunZipExport(r.from - 1, r.to - 1);
          });
        }

        function dlTick() {
          return new Promise(function (resolve) { setTimeout(resolve, 16); });
        }

        function dlDataUrlToBytes(dataUrl) {
          var comma = dataUrl.indexOf(",");
          var meta = comma >= 0 ? dataUrl.slice(0, comma) : "";
          var b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
          var mimeM = meta.match(/data:([^;]+)/i);
          var mime = mimeM ? mimeM[1].toLowerCase() : "image/jpeg";
          var bin = atob(b64);
          var bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return { bytes: bytes, mime: mime };
        }

        function dlArrayBufToBase64(buf) {
          var bytes = new Uint8Array(buf);
          var out = "";
          var chunk = 0x8000;
          for (var i = 0; i < bytes.length; i += chunk) {
            out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
          }
          return btoa(out);
        }

        function dlMimeToExt(mime) {
          if (mime.indexOf("png") !== -1) return "png";
          if (mime.indexOf("webp") !== -1) return "webp";
          return "jpg";
        }

        function dlTriggerBlobSave(blob, filename) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = filename;
          a.rel = "noopener";
          document.body.appendChild(a);
          a.click();
          setTimeout(function () {
            if (a.parentNode) a.parentNode.removeChild(a);
            URL.revokeObjectURL(url);
          }, 4000);
        }

        function dlGetJpegSize(bytes) {
          var i = 2;
          while (i < bytes.length - 8) {
            if (bytes[i] !== 0xff) { i++; continue; }
            var marker = bytes[i + 1];
            if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
              var h = (bytes[i + 5] << 8) | bytes[i + 6];
              var w = (bytes[i + 7] << 8) | bytes[i + 8];
              return { w: w, h: h };
            }
            var len = (bytes[i + 2] << 8) | bytes[i + 3];
            if (len < 2) break;
            i += 2 + len;
          }
          return null;
        }

        function dlFetchWithTimeout(url, ms, parentCtrl) {
          return new Promise(function (resolve, reject) {
            var done = false;
            var timer = setTimeout(function () {
              if (!done) { done = true; reject(new Error("timeout")); }
            }, ms);
            var opts = { mode: "cors", cache: "force-cache" };
            if (parentCtrl && parentCtrl.signal) opts.signal = parentCtrl.signal;
            fetch(url, opts).then(function (res) {
              clearTimeout(timer);
              if (!done) {
                done = true;
                if (!res.ok) reject(new Error("http"));
                else resolve(res);
              }
            })["catch"](function (err) {
              clearTimeout(timer);
              if (!done) { done = true; reject(err); }
            });
          });
        }

        function dlLoadOnlineFonts(sid) {
          var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          dlState.abortCtrl = ctrl;
          return dlFetchWithTimeout(DL_GOOGLE_FONTS_URL, 5500, ctrl)
            .then(function (res) { return res.text(); })
            .then(function (cssText) {
              if (sid !== dlState.sessionId) return null;
              var urls = [];
              var seen = {};
              var re = /url\\((https:[^)]+)\\)/g;
              var m;
              while ((m = re.exec(cssText)) !== null) {
                var u = m[1].replace(/['"]/g, "");
                if (!seen[u] && u.indexOf("woff2") !== -1) {
                  seen[u] = true;
                  urls.push(u);
                }
              }
              if (urls.length === 0) {
                dlState.fontsInlinedCss = cssText;
                return cssText;
              }
              var map = {};
              var loaded = 0;
              var cap = Math.min(urls.length, 60);
              var queue = urls.slice(0, cap);
              var batchSize = 6;
              var chain = Promise.resolve();
              for (var b = 0; b < queue.length; b += batchSize) {
                (function (batch) {
                  chain = chain.then(function () {
                    if (sid !== dlState.sessionId) return;
                    return Promise.all(batch.map(function (fontUrl) {
                      return dlFetchWithTimeout(fontUrl, 5000, ctrl)
                        .then(function (r) { return r.arrayBuffer(); })
                        .then(function (ab) {
                          map[fontUrl] = "data:font/woff2;base64," + dlArrayBufToBase64(ab);
                        })["catch"](function () {})
                        .then(function () {
                          loaded++;
                          if (sid === dlState.sessionId) {
                            var pct = 15 + Math.round((loaded / cap) * 80);
                            dlUpdateProgress(pct, "Applying Fonts & CSS", loaded + " / " + cap);
                          }
                        });
                    }));
                  });
                })(queue.slice(b, b + batchSize));
              }
              return chain.then(function () {
                if (sid !== dlState.sessionId) return null;
                var inlined = cssText.replace(/@font-face\\s*\\{[^}]*\\}/g, function (block) {
                  var replaced = block.replace(/url\\((https:[^)]+)\\)/g, function (full, uRaw) {
                    var key = uRaw.replace(/['"]/g, "");
                    return map[key] ? "url(" + map[key] + ")" : "LOCAL_MISS";
                  });
                  return replaced.indexOf("LOCAL_MISS") !== -1 ? "" : replaced;
                });
                dlState.fontsInlinedCss = inlined;
                if (!document.getElementById("dl-inlined-fonts")) {
                  var st = document.createElement("style");
                  st.id = "dl-inlined-fonts";
                  st.textContent = inlined;
                  document.head.appendChild(st);
                }
                dlUpdateProgress(100, "Applying Fonts & CSS", "Ready");
                return inlined;
              });
            });
        }

        function dlExpandInset(cssStr) {
          return String(cssStr || "").replace(/\\binset\\s*:\\s*0(?:px)?\\s*(;|$|'|")/gi, "top:0;right:0;bottom:0;left:0$1");
        }

        function dlCollectBookCss() {
          var styles = document.querySelectorAll("style");
          var out = "";
          for (var i = 0; i < styles.length; i++) {
            var s = styles[i];
            if (s.id === "dl-inlined-fonts") continue;
            out += s.textContent + "\\n";
          }
          if (dlState.fontsInlinedCss) {
            out = dlState.fontsInlinedCss + "\\n" + out;
          }
          out = dlExpandInset(out);
          out +=
            ":root{--page-w:480px;--page-h:679px;--page-scale:1;--a4-scale:1;}" +
            "html,body{margin:0;padding:0;width:480px;height:679px;overflow:hidden;background:#ffffff;}" +
            ".dl-cap-root,.dl-cap-root *{box-sizing:border-box;}" +
            ".dl-cap-root{position:relative;width:480px;height:679px;overflow:hidden;margin:0;padding:0;background:var(--page-bg,#ffffff);}" +
            ".dl-cap-root .leaf-face{display:flex!important;opacity:1!important;visibility:visible!important;position:relative!important;top:0!important;left:0!important;width:480px!important;height:679px!important;transform:none!important;backface-visibility:visible!important;border-radius:0!important;box-shadow:none!important;}" +
            ".dl-cap-root img{visibility:visible!important;opacity:1;}";
          return out;
        }

        function dlCanvasToJpegBytes(canvas, quality) {
          return new Promise(function (resolve, reject) {
            if (canvas.toBlob) {
              canvas.toBlob(function (blob) {
                if (!blob) { reject(new Error("blob")); return; }
                blob.arrayBuffer().then(function (ab) {
                  resolve({ bytes: new Uint8Array(ab), mime: "image/jpeg", blob: blob });
                }, reject);
              }, "image/jpeg", quality);
            } else {
              var du = canvas.toDataURL("image/jpeg", quality);
              var parsed = dlDataUrlToBytes(du);
              resolve({ bytes: parsed.bytes, mime: parsed.mime, blob: new Blob([parsed.bytes], { type: parsed.mime }) });
            }
          });
        }

        function dlEnsureJpegForPdf(bytes, mime) {
          if (mime === "image/jpeg" || mime === "image/jpg") {
            var sz = dlGetJpegSize(bytes);
            if (sz && sz.w > 0 && sz.h > 0) {
              return Promise.resolve({ bytes: bytes, w: sz.w, h: sz.h });
            }
          }
          return new Promise(function (resolve, reject) {
            var blob = new Blob([bytes], { type: mime });
            var url = URL.createObjectURL(blob);
            var img = new Image();
            img.onload = function () {
              var maxDim = 2200;
              var w = img.naturalWidth || 1200;
              var h = img.naturalHeight || 1697;
              if (w > maxDim || h > maxDim) {
                var sc = maxDim / Math.max(w, h);
                w = Math.round(w * sc);
                h = Math.round(h * sc);
              }
              var cv = document.createElement("canvas");
              cv.width = w;
              cv.height = h;
              var ctx = cv.getContext("2d");
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(0, 0, w, h);
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(img, 0, 0, w, h);
              URL.revokeObjectURL(url);
              dlCanvasToJpegBytes(cv, 0.94).then(function (out) {
                resolve({ bytes: out.bytes, w: w, h: h });
              }, reject);
            };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("img")); };
            img.src = url;
          });
        }

        function dlRasterDataUrlToSafeImg(srcUrl) {
          return new Promise(function (resolve) {
            if (!srcUrl) { resolve(""); return; }
            var tryLive = function () {
              var liveImgs = document.querySelectorAll("img");
              for (var k = 0; k < liveImgs.length; k++) {
                var li = liveImgs[k];
                if (li.getAttribute("src") === srcUrl && li.complete && li.naturalWidth > 0) {
                  try {
                    var c = document.createElement("canvas");
                    c.width = li.naturalWidth;
                    c.height = li.naturalHeight;
                    var cx = c.getContext("2d");
                    cx.drawImage(li, 0, 0);
                    resolve(c.toDataURL("image/png"));
                    return true;
                  } catch (e) {}
                }
              }
              return false;
            };
            var loadAndNormalize = function (url) {
              var im = new Image();
              im.onload = function () {
                try {
                  if (url.indexOf("data:image/png") === 0 || url.indexOf("data:image/jpeg") === 0 || url.indexOf("data:image/jpg") === 0) {
                    resolve(url);
                    return;
                  }
                  var cv = document.createElement("canvas");
                  cv.width = im.naturalWidth || 800;
                  cv.height = im.naturalHeight || 800;
                  var ctx = cv.getContext("2d");
                  ctx.drawImage(im, 0, 0);
                  resolve(cv.toDataURL("image/png"));
                } catch (e) {
                  resolve(url);
                }
              };
              im.onerror = function () {
                if (!tryLive()) resolve(url.indexOf("data:") === 0 ? url : "");
              };
              im.src = url;
            };
            if (srcUrl.indexOf("data:") === 0) {
              loadAndNormalize(srcUrl);
              return;
            }
            dlFetchWithTimeout(srcUrl, 4500, dlState.abortCtrl)
              .then(function (r) { return r.blob(); })
              .then(function (blob) {
                var fr = new FileReader();
                fr.onloadend = function () {
                  if (typeof fr.result === "string" && fr.result.indexOf("data:") === 0) {
                    loadAndNormalize(fr.result);
                  } else if (!tryLive()) {
                    resolve("");
                  }
                };
                fr.onerror = function () { if (!tryLive()) resolve(""); };
                fr.readAsDataURL(blob);
              })["catch"](function () {
                if (!tryLive()) resolve("");
              });
          });
        }

        function dlPrepareNodeImages(root) {
          var styled = root.querySelectorAll("[style]");
          for (var s = 0; s < styled.length; s++) {
            var st = styled[s].getAttribute("style") || "";
            if (st.toLowerCase().indexOf("inset") !== -1) {
              styled[s].setAttribute("style", dlExpandInset(st));
            }
          }
          var imgs = root.querySelectorAll("img");
          var tasks = [];
          for (var i = 0; i < imgs.length; i++) {
            (function (im) {
              var rawSrc = im.getAttribute("src") || "";
              if (!rawSrc) return;
              im.removeAttribute("loading");
              im.removeAttribute("decoding");
              tasks.push(
                dlRasterDataUrlToSafeImg(rawSrc).then(function (safeUrl) {
                  if (safeUrl) {
                    im.setAttribute("src", safeUrl);
                  } else {
                    im.style.display = "none";
                  }
                })
              );
            })(imgs[i]);
          }
          return Promise.all(tasks).then(function () { return imgs.length; });
        }

        function dlCaptureHtmlPage(pageIdx, wantPng) {
          var pages = (bookProject && bookProject.pages) || [];
          var faceData = pages[pageIdx];
          if (!faceData) return Promise.reject(new Error("missing"));
          var BASE_W = 480;
          var BASE_H = 679;
          var SCALE = 3; // 1440 x 2037 crystal-clear HD output
          var sideClass = pageIdx > 0 && pageIdx % 2 === 1 ? "face-left" : "face-front";
          var holder = document.createElement("div");
          holder.className = "dl-cap-root";
          holder.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
          holder.innerHTML = buildFaceHTML(faceData, sideClass, pageIdx + 1);
          return dlPrepareNodeImages(holder).then(function (imgCount) {
            var serializer = new XMLSerializer();
            var xhtml = serializer.serializeToString(holder);
            var css = dlCollectBookCss().replace(/]]>/g, "]]]]><![CDATA[>");
            var svg =
              '<svg xmlns="http://www.w3.org/2000/svg" width="' + BASE_W + '" height="' + BASE_H + '" viewBox="0 0 ' + BASE_W + ' ' + BASE_H + '">' +
                '<defs><style type="text/css"><![CDATA[' + css + ']]></style></defs>' +
                '<foreignObject x="0" y="0" width="' + BASE_W + '" height="' + BASE_H + '">' + xhtml + '</foreignObject>' +
              '</svg>';
            // data: URI reliably renders nested data: images inside SVG foreignObject on Chromium & Android WebView
            var svgUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
            return new Promise(function (resolve, reject) {
              var img = new Image();
              img.onload = function () {
                var paintCanvas = function () {
                  try {
                    var cv = document.createElement("canvas");
                    cv.width = BASE_W * SCALE;
                    cv.height = BASE_H * SCALE;
                    var ctx = cv.getContext("2d");
                    ctx.fillStyle = "#ffffff";
                    ctx.fillRect(0, 0, cv.width, cv.height);
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = "high";
                    ctx.drawImage(img, 0, 0, cv.width, cv.height);
                    if (wantPng && cv.toBlob) {
                      cv.toBlob(function (b) {
                        if (!b) { reject(new Error("png")); return; }
                        b.arrayBuffer().then(function (ab) {
                          resolve({ bytes: new Uint8Array(ab), mime: "image/png", w: cv.width, h: cv.height });
                        }, reject);
                      }, "image/png");
                    } else {
                      dlCanvasToJpegBytes(cv, 0.96).then(function (out) {
                        resolve({ bytes: out.bytes, mime: out.mime, w: cv.width, h: cv.height });
                      }, reject);
                    }
                  } catch (err) {
                    reject(err);
                  }
                };
                if (imgCount > 0) {
                  requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                      setTimeout(paintCanvas, 65);
                    });
                  });
                } else {
                  requestAnimationFrame(paintCanvas);
                }
              };
              img.onerror = function () {
                reject(new Error("svg_render"));
              };
              img.src = svgUrl;
            });
          });
        }

        function dlGetPageBytes(pageIdx, preferPngForHtml) {
          var pages = (bookProject && bookProject.pages) || [];
          var faceData = pages[pageIdx];
          if (dlIsPureImagePage(faceData)) {
            var url = String(faceData.imageUrl || "");
            if (url.indexOf("data:") === 0) {
              var parsed = dlDataUrlToBytes(url);
              return Promise.resolve({ bytes: parsed.bytes, mime: parsed.mime, w: 0, h: 0 });
            }
            return fetch(url).then(function (r) {
              var mime = r.headers.get("content-type") || "image/jpeg";
              return r.arrayBuffer().then(function (ab) {
                return { bytes: new Uint8Array(ab), mime: mime, w: 0, h: 0 };
              });
            });
          }
          return dlCaptureHtmlPage(pageIdx, preferPngForHtml);
        }

        // Pure-JS CRC32 + Store ZIP Builder (0 KB external library)
        var dlCrcTable = null;
        function dlCrc32(bytes) {
          if (!dlCrcTable) {
            dlCrcTable = new Uint32Array(256);
            for (var n = 0; n < 256; n++) {
              var c = n;
              for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
              dlCrcTable[n] = c >>> 0;
            }
          }
          var crc = 0xffffffff;
          for (var i = 0; i < bytes.length; i++) {
            crc = dlCrcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
          }
          return (crc ^ 0xffffffff) >>> 0;
        }

        function dlStrBytes(s) {
          if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s);
          var arr = [];
          for (var i = 0; i < s.length; i++) arr.push(s.charCodeAt(i) & 0xff);
          return new Uint8Array(arr);
        }

        function dlBuildZipBlob(entries) {
          var parts = [];
          var central = [];
          var offset = 0;
          for (var i = 0; i < entries.length; i++) {
            var nameB = dlStrBytes(entries[i].name);
            var dataB = entries[i].bytes;
            var crc = dlCrc32(dataB);
            var lfh = new Uint8Array(30 + nameB.length);
            var dv = new DataView(lfh.buffer);
            dv.setUint32(0, 0x04034b50, true);
            dv.setUint16(4, 20, true);
            dv.setUint16(6, 0x0800, true);
            dv.setUint16(8, 0, true);
            dv.setUint32(14, crc, true);
            dv.setUint32(18, dataB.length, true);
            dv.setUint32(22, dataB.length, true);
            dv.setUint16(26, nameB.length, true);
            lfh.set(nameB, 30);
            parts.push(lfh, dataB);

            var cdh = new Uint8Array(46 + nameB.length);
            var cv = new DataView(cdh.buffer);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true);
            cv.setUint16(10, 0, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, dataB.length, true);
            cv.setUint32(24, dataB.length, true);
            cv.setUint16(28, nameB.length, true);
            cv.setUint32(42, offset, true);
            cdh.set(nameB, 46);
            central.push(cdh);
            offset += lfh.length + dataB.length;
          }
          var cdSize = 0;
          for (var j = 0; j < central.length; j++) {
            parts.push(central[j]);
            cdSize += central[j].length;
          }
          var eocd = new Uint8Array(22);
          var ev = new DataView(eocd.buffer);
          ev.setUint32(0, 0x06054b50, true);
          ev.setUint16(8, entries.length, true);
          ev.setUint16(10, entries.length, true);
          ev.setUint32(12, cdSize, true);
          ev.setUint32(16, offset, true);
          parts.push(eocd);
          return new Blob(parts, { type: "application/zip" });
        }

        // Pure-JS Multi-Page JPEG-to-PDF Builder (0 KB external library)
        function dlBuildPdfBlob(imgPages) {
          var chunks = [];
          var offsets = [0];
          var pos = 0;
          function pushStr(s) {
            var b = dlStrBytes(s);
            chunks.push(b);
            pos += b.length;
          }
          function pushBin(b) {
            chunks.push(b);
            pos += b.length;
          }
          function startObj(id) {
            offsets[id] = pos;
            pushStr(id + " 0 obj\\n");
          }
          pushStr("%PDF-1.4\\n");
          pushBin(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
          var count = imgPages.length;
          var kids = [];
          for (var p = 0; p < count; p++) kids.push((3 + p * 3) + " 0 R");
          startObj(1);
          pushStr("<< /Type /Catalog /Pages 2 0 R >>\\nendobj\\n");
          startObj(2);
          pushStr("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + count + " >>\\nendobj\\n");

          var pageW = 595.28;
          var pageH = 841.89;
          for (var i = 0; i < count; i++) {
            var pg = imgPages[i];
            var pId = 3 + i * 3;
            var imgId = pId + 1;
            var cId = pId + 2;
            var aspect = pg.w / Math.max(1, pg.h);
            var drawW = pageW;
            var drawH = drawW / aspect;
            if (drawH > pageH) {
              drawH = pageH;
              drawW = drawH * aspect;
            }
            var dx = ((pageW - drawW) / 2).toFixed(2);
            var dy = ((pageH - drawH) / 2).toFixed(2);
            var stream = "q " + drawW.toFixed(2) + " 0 0 " + drawH.toFixed(2) + " " + dx + " " + dy + " cm /Im0 Do Q";

            startObj(pId);
            pushStr("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH + "] /Resources << /XObject << /Im0 " + imgId + " 0 R >> >> /Contents " + cId + " 0 R >>\\nendobj\\n");
            startObj(imgId);
            pushStr("<< /Type /XObject /Subtype /Image /Width " + pg.w + " /Height " + pg.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + pg.bytes.length + " >>\\nstream\\n");
            pushBin(pg.bytes);
            pushStr("\\nendstream\\nendobj\\n");
            startObj(cId);
            pushStr("<< /Length " + stream.length + " >>\\nstream\\n" + stream + "\\nendstream\\nendobj\\n");
          }
          var xrefPos = pos;
          var totalObjs = 3 + count * 3;
          pushStr("xref\\n0 " + totalObjs + "\\n0000000000 65535 f \\n");
          for (var oid = 1; oid < totalObjs; oid++) {
            var sOff = String(offsets[oid]);
            while (sOff.length < 10) sOff = "0" + sOff;
            pushStr(sOff + " 00000 n \\n");
          }
          pushStr("trailer\\n<< /Size " + totalObjs + " /Root 1 0 R >>\\nstartxref\\n" + xrefPos + "\\n%%EOF");
          return new Blob(chunks, { type: "application/pdf" });
        }

        function dlBytesToImage(bytes, mime) {
          return new Promise(function (resolve, reject) {
            var url = URL.createObjectURL(new Blob([bytes], { type: mime }));
            var img = new Image();
            img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("img_decode")); };
            img.src = url;
          });
        }

        function dlRunSpreadImage(leftIdx, rightIdx) {
          var sid = ++dlState.sessionId;
          var label = "Pages " + (leftIdx + 1) + "–" + (rightIdx + 1);
          dlShowProgressModal("Saving Both Pages", label);
          dlUpdateProgress(12, "Saving Both Pages", "Page " + (leftIdx + 1));
          var leftImg = null;
          dlTick().then(function () {
            if (sid !== dlState.sessionId) return null;
            return dlGetPageBytes(leftIdx, true);
          }).then(function (resL) {
            if (!resL || sid !== dlState.sessionId) return null;
            dlUpdateProgress(45, "Saving Both Pages", "Page " + (rightIdx + 1));
            return dlBytesToImage(resL.bytes, resL.mime).then(function (im) {
              leftImg = im;
              return dlGetPageBytes(rightIdx, true);
            });
          }).then(function (resR) {
            if (!resR || !leftImg || sid !== dlState.sessionId) return null;
            dlUpdateProgress(78, "Saving Both Pages", "Merging HD...");
            return dlBytesToImage(resR.bytes, resR.mime);
          }).then(function (rightImg) {
            if (!rightImg || !leftImg || sid !== dlState.sessionId) return;
            var pW = Math.max(leftImg.naturalWidth || 1440, rightImg.naturalWidth || 1440);
            var pH = Math.max(leftImg.naturalHeight || 2037, rightImg.naturalHeight || 2037);
            var cv = document.createElement("canvas");
            cv.width = pW * 2;
            cv.height = pH;
            var ctx = cv.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(leftImg, 0, 0, pW, pH);
            ctx.drawImage(rightImg, pW, 0, pW, pH);
            var fname = dlSafeFileBase() + "-spread-" + (leftIdx + 1) + "-" + (rightIdx + 1) + ".png";
            if (cv.toBlob) {
              cv.toBlob(function (blob) {
                if (!blob || sid !== dlState.sessionId) return;
                dlTriggerBlobSave(blob, fname);
                dlUpdateProgress(100, "Saved", fname);
                setTimeout(function () {
                  if (sid === dlState.sessionId) dlCloseModal(true);
                }, 420);
              }, "image/png");
            } else {
              var parsed = dlDataUrlToBytes(cv.toDataURL("image/png"));
              dlTriggerBlobSave(new Blob([parsed.bytes], { type: "image/png" }), fname);
              dlUpdateProgress(100, "Saved", fname);
              setTimeout(function () {
                if (sid === dlState.sessionId) dlCloseModal(true);
              }, 420);
            }
          })["catch"](function () {
            if (sid !== dlState.sessionId) return;
            dlCloseModal(true);
            dlShowToast("Export failed");
          });
        }

        function dlRunCurrentImage(pageIdx) {
          var sid = ++dlState.sessionId;
          dlShowProgressModal("Saving Image", "Page " + (pageIdx + 1));
          dlUpdateProgress(18, "Saving Image", "Page " + (pageIdx + 1));
          dlTick().then(function () {
            if (sid !== dlState.sessionId) return null;
            dlUpdateProgress(48, "Saving Image", "Rendering HD...");
            return dlGetPageBytes(pageIdx, true);
          }).then(function (res) {
            if (!res || sid !== dlState.sessionId) return;
            dlUpdateProgress(92, "Saving Image", "Finalizing...");
            var ext = dlMimeToExt(res.mime);
            var fname = dlSafeFileBase() + "-page-" + (pageIdx + 1) + "." + ext;
            dlTriggerBlobSave(new Blob([res.bytes], { type: res.mime }), fname);
            dlUpdateProgress(100, "Saved", fname);
            setTimeout(function () {
              if (sid === dlState.sessionId) dlCloseModal(true);
            }, 420);
          })["catch"](function () {
            if (sid !== dlState.sessionId) return;
            dlCloseModal(true);
            dlShowToast("Export failed");
          });
        }

        function dlRunZipExport(fromIdx, toIdx) {
          var sid = ++dlState.sessionId;
          var total = toIdx - fromIdx + 1;
          dlShowProgressModal("Creating ZIP", "0 / " + total);
          var entries = [];
          var chain = Promise.resolve();
          for (var idx = fromIdx; idx <= toIdx; idx++) {
            (function (pIdx, stepNum) {
              chain = chain.then(function () {
                if (sid !== dlState.sessionId) return;
                return dlTick().then(function () {
                  if (sid !== dlState.sessionId) return;
                  return dlGetPageBytes(pIdx, false);
                }).then(function (res) {
                  if (!res || sid !== dlState.sessionId) return;
                  var ext = dlMimeToExt(res.mime);
                  var numStr = String(pIdx + 1);
                  while (numStr.length < 3) numStr = "0" + numStr;
                  entries.push({ name: dlSafeFileBase() + "-page-" + numStr + "." + ext, bytes: res.bytes });
                  var pct = Math.round((stepNum / total) * 88);
                  dlUpdateProgress(pct, "Creating ZIP", stepNum + " / " + total);
                });
              });
            })(idx, idx - fromIdx + 1);
          }
          chain.then(function () {
            if (sid !== dlState.sessionId || entries.length === 0) return;
            dlUpdateProgress(94, "Packing ZIP", entries.length + " files");
            return dlTick().then(function () {
              if (sid !== dlState.sessionId) return;
              var zipBlob = dlBuildZipBlob(entries);
              var fname = dlSafeFileBase() + "-pages-" + (fromIdx + 1) + "-" + (toIdx + 1) + ".zip";
              dlTriggerBlobSave(zipBlob, fname);
              dlUpdateProgress(100, "Saved", entries.length + " images");
              setTimeout(function () {
                if (sid === dlState.sessionId) dlCloseModal(true);
              }, 450);
            });
          })["catch"](function () {
            if (sid !== dlState.sessionId) return;
            dlCloseModal(true);
            dlShowToast("ZIP failed");
          });
        }

        function dlRunPdfExport(fromIdx, toIdx) {
          var sid = ++dlState.sessionId;
          var total = toIdx - fromIdx + 1;
          dlShowProgressModal("Creating PDF", "0 / " + total);
          var imgPages = [];
          var chain = Promise.resolve();
          for (var idx = fromIdx; idx <= toIdx; idx++) {
            (function (pIdx, stepNum) {
              chain = chain.then(function () {
                if (sid !== dlState.sessionId) return;
                return dlTick().then(function () {
                  if (sid !== dlState.sessionId) return;
                  return dlGetPageBytes(pIdx, false);
                }).then(function (res) {
                  if (!res || sid !== dlState.sessionId) return;
                  return dlEnsureJpegForPdf(res.bytes, res.mime);
                }).then(function (jpg) {
                  if (!jpg || sid !== dlState.sessionId) return;
                  imgPages.push(jpg);
                  var pct = Math.round((stepNum / total) * 88);
                  dlUpdateProgress(pct, "Creating PDF", stepNum + " / " + total);
                });
              });
            })(idx, idx - fromIdx + 1);
          }
          chain.then(function () {
            if (sid !== dlState.sessionId || imgPages.length === 0) return;
            dlUpdateProgress(94, "Building PDF", imgPages.length + " pages");
            return dlTick().then(function () {
              if (sid !== dlState.sessionId) return;
              var pdfBlob = dlBuildPdfBlob(imgPages);
              var fname = dlSafeFileBase() + "-pages-" + (fromIdx + 1) + "-" + (toIdx + 1) + ".pdf";
              dlTriggerBlobSave(pdfBlob, fname);
              dlUpdateProgress(100, "Saved", imgPages.length + " pages");
              setTimeout(function () {
                if (sid === dlState.sessionId) dlCloseModal(true);
              }, 450);
            });
          })["catch"](function () {
            if (sid !== dlState.sessionId) return;
            dlCloseModal(true);
            dlShowToast("PDF failed");
          });
        }

        window.triggerDownload = function () {
          dlCancelActiveJob();
          dlState.skipFonts = false;
          if (!dlBookHasHtmlPages()) {
            dlShowOptionsModal();
            return;
          }
          if (dlState.fontsInlinedCss) {
            dlShowOptionsModal();
            return;
          }
          if (typeof navigator !== "undefined" && navigator.onLine === false) {
            dlShowOfflinePrompt();
            return;
          }
          var sid = ++dlState.sessionId;
          dlShowProgressModal("Applying Fonts & CSS", "Connecting...");
          dlUpdateProgress(10, "Applying Fonts & CSS", "Loading...");
          dlLoadOnlineFonts(sid).then(function (css) {
            if (sid !== dlState.sessionId) return;
            if (css) {
              setTimeout(function () {
                if (sid === dlState.sessionId) dlShowOptionsModal();
              }, 220);
            } else {
              dlShowOfflinePrompt();
            }
          })["catch"](function () {
            if (sid !== dlState.sessionId) return;
            dlShowOfflinePrompt();
          });
        };

        // Keyboard Arrow Navigation & Escape Fullscreen Exit
        window.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            var wrapper = document.getElementById("flipbook-wrapper");
            if (wrapper && wrapper.classList.contains("is-pseudo-fullscreen")) {
              wrapper.classList.remove("is-pseudo-fullscreen");
              updateFullscreenIcon(false);
              setTimeout(updateBookDimensions, 60);
            }
          }
          var target = e.target || document.activeElement;
          if (
            target &&
            (target.tagName === "INPUT" ||
              target.tagName === "TEXTAREA" ||
              target.tagName === "SELECT" ||
              target.isContentEditable)
          ) {
            return;
          }
          if (e.key === "ArrowRight" || e.key === "PageDown") {
            window.flipNext();
          } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
            window.flipPrev();
          }
        });

        // Mouse Wheel & Trackpad Page Turning
        var lastWheelTime = 0;
        window.addEventListener(
          "wheel",
          function (e) {
            e.preventDefault();
            var now = Date.now();
            if (now - lastWheelTime < 160) return;

            var delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
            if (Math.abs(delta) > 18) {
              lastWheelTime = now;
              if (delta > 0) {
                window.flipNext();
              } else {
                window.flipPrev();
              }
            }
          },
          { passive: false }
        );

        // Resize & Orientation Listeners
        var resizeTimer;
        window.addEventListener("resize", function () {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(updateBookDimensions, 120);
        });

        window.addEventListener("orientationchange", function () {
          setTimeout(updateBookDimensions, 200);
        });

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", function () {
            updateBookDimensions();
          });
        } else {
          updateBookDimensions();
        }
      })();
    </script>
  </body>
</html>`;
}

function escapeHtml(str: string = ''): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
