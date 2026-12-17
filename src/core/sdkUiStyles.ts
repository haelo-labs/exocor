import geistUrl from '../assets/Geist-Variable.woff2?url';

// Register once in the document so shadow trees can resolve the face in every
// browser. A private family keeps the host's own Geist versions independent.
export const SDK_FONT_STYLES = `
  @font-face {
    font-family: 'Exocor Geist';
    font-style: normal;
    font-weight: 100 900;
    font-display: swap;
    src: url("${geistUrl}") format('woff2');
  }
`;

export const SDK_LIGHT_DOM_STYLES = `
  [data-exocor-ui='true'],
  [data-exocor-ui='true'] * {
    box-sizing: border-box;
  }

  [data-exocor-ui='true'],
  [data-exocor-ui='true'] :is(button, input, textarea, select) {
    font-family: 'Exocor Geist', sans-serif;
    font-style: normal;
    font-synthesis: none;
    font-optical-sizing: none;
    font-variation-settings: normal;
    font-feature-settings: normal;
    font-variant: normal;
    font-stretch: normal;
    font-kerning: normal;
    text-rendering: geometricPrecision;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-transform: none;
    text-shadow: none;
    -webkit-text-stroke-width: 0;
    word-spacing: normal;
    text-size-adjust: none;
    -webkit-text-size-adjust: none;
  }

  [data-exocor-ui='true'] :is(button, input) {
    appearance: none;
    -webkit-appearance: none;
    border: 0;
    margin: 0;
    padding: 0;
    background: transparent;
    color: inherit;
  }

  [data-exocor-ui='true'] button:enabled {
    cursor: pointer;
  }

  [data-exocor-ui='true'] button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }

  [data-exocor-ui='true'] [data-exocor-text='body'],
  [data-exocor-ui='true'] [data-exocor-text='body-bold'] {
    font-size: 14px;
    line-height: 18px;
    letter-spacing: -0.07px;
  }

  [data-exocor-ui='true'] [data-exocor-text='body'] {
    font-weight: 400;
  }

  [data-exocor-ui='true'] [data-exocor-text='body-bold'] {
    font-weight: 500;
  }

  [data-exocor-ui='true'] [data-exocor-text='body-s-bold'] {
    font-size: 13px;
    line-height: 17px;
    font-weight: 500;
    letter-spacing: 0.065px;
  }

  [data-exocor-ui='true'] [data-exocor-text='caption-bold'] {
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    letter-spacing: 0.06px;
  }

  [data-exocor-ui='true'] [data-exocor-text='caption'] {
    font-size: 12px;
    line-height: 140%;
    font-weight: 400;
    letter-spacing: 0.06px;
  }

  [data-exocor-ui='true'] [data-exocor-text='h2'] {
    font-size: 20px;
    line-height: 140%;
    font-weight: 500;
    letter-spacing: -0.2px;
  }

  [data-exocor-ui='true'] [data-exocor-text='h1'] {
    font-size: 24px;
    line-height: 140%;
    font-weight: 500;
    letter-spacing: -0.36px;
  }

  [data-exocor-ui='true'] [data-exocor-chat-input='true']::placeholder {
    color: var(--exocor-chat-input-placeholder);
    opacity: 1;
    font: inherit;
    letter-spacing: inherit;
  }

  [data-exocor-ui='true'] ::selection {
    background: rgba(36, 161, 72, 0.18);
  }

  [data-exocor-ui='true'] [data-exocor-scrollable='true'] {
    scrollbar-width: thin;
    scrollbar-color: rgba(141, 141, 141, 0.45) transparent;
    overscroll-behavior: contain;
  }

  [data-exocor-ui='true'] [data-exocor-action] {
    background: var(--exocor-surface);
    transition: background-color 120ms ease;
  }

  [data-exocor-ui='true'] [data-exocor-action]:enabled:hover {
    background: var(--exocor-hover);
  }

  [data-exocor-ui='true'] [data-exocor-action]:enabled:active {
    background: var(--exocor-pressed, var(--exocor-hover));
  }

  [data-exocor-ui='true'] [data-exocor-action='toggle'] {
    box-shadow: inset 0 0 0 0.5px var(--exocor-stroke);
  }

  [data-exocor-ui='true'] [data-exocor-action='toggle']:hover {
    box-shadow: inset 0 0 0 0.5px var(--exocor-hover-stroke);
  }

  @keyframes exocor-status-ring-pulse {
    from { transform: translate(-50%, -50%) scale(1); opacity: 1; }
    to { transform: translate(-50%, -50%) scale(2); opacity: 0.3333; }
  }

  @keyframes exocor-gaze-dwell {
    75% { transform: translate(-50%, -50%) scale(0.96); }
  }

  @keyframes exocor-loading-pulse {
    50% { opacity: 0.45; }
  }

  @media (prefers-reduced-motion: reduce) {
    [data-exocor-ui='true'] * {
      animation: none !important;
      transition: none !important;
    }
  }
`;
