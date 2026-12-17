import { SDK_FONT_STYLES, SDK_LIGHT_DOM_STYLES } from './sdkUiStyles';

export const SDK_UI_ATTRIBUTE = 'data-exocor-ui';
export const SDK_UI_SELECTOR = `[${SDK_UI_ATTRIBUTE}="true"]`;
export const SDK_UI_MARKER = {
  [SDK_UI_ATTRIBUTE]: 'true'
} as const;

const SDK_STYLE_ELEMENT_ID = 'exocor-sdk-ui-styles';

export function isSdkUiElement(element: Element | null | undefined): boolean {
  if (!element) {
    return false;
  }

  if (element.closest(SDK_UI_SELECTOR)) {
    return true;
  }

  const root = typeof element.getRootNode === 'function' ? element.getRootNode() : null;
  if (root instanceof ShadowRoot) {
    return Boolean(root.host?.matches?.(SDK_UI_SELECTOR));
  }

  return false;
}

export function ensureSdkUiStylesInjected(target?: Document | ShadowRoot): void {
  if (typeof document === 'undefined') {
    return;
  }

  const resolvedTarget = target ?? document;
  const owner = resolvedTarget instanceof Document ? resolvedTarget : resolvedTarget.ownerDocument;
  ensureStyle(owner, 'exocor-geist-font', SDK_FONT_STYLES);
  ensureStyle(resolvedTarget, SDK_STYLE_ELEMENT_ID, SDK_LIGHT_DOM_STYLES);
}

function ensureStyle(target: Document | ShadowRoot, id: string, css: string): void {
  const parent = target instanceof Document ? target.head : target;
  let style = parent.querySelector<HTMLStyleElement>(`style#${id}`);
  if (!style) {
    style = parent.ownerDocument.createElement('style');
    style.id = id;
    parent.appendChild(style);
  }
  if (style.textContent !== css) {
    style.textContent = css;
  }
}
