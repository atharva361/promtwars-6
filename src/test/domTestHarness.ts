import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:3000',
});

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.window = dom.window;
globalScope.document = dom.window.document;
globalScope.HTMLElement = dom.window.HTMLElement;
globalScope.HTMLInputElement = dom.window.HTMLInputElement;
globalScope.HTMLSelectElement = dom.window.HTMLSelectElement;
globalScope.Node = dom.window.Node;
globalScope.Event = dom.window.Event;
globalScope.KeyboardEvent = dom.window.KeyboardEvent;
globalScope.MouseEvent = dom.window.MouseEvent;
globalScope.localStorage = dom.window.localStorage;
globalScope.IS_REACT_ACT_ENVIRONMENT = true;

import type { ReactElement } from 'react';
import type { Root } from 'react-dom/client';

export interface MountedHarness {
  container: HTMLElement;
  document: Document;
  window: Window & typeof globalThis;
  unmount: () => Promise<void>;
}

/**
 * Mounts a React component into JSDOM with `react-dom/client` initialized after DOM globals exist.
 */
export async function mountInJsdom(element: ReactElement): Promise<MountedHarness> {
  const [{ act }, { createRoot }] = await Promise.all([
    import('react'),
    import('react-dom/client'),
  ]);

  dom.window.localStorage.clear();
  dom.window.document.body.innerHTML = '<div id="root"></div>';
  const container = dom.window.document.getElementById('root')!;
  let root: Root | null = null;

  await act(async () => {
    root = createRoot(container);
    root.render(element);
  });

  const unmount = async () => {
    await act(async () => {
      root?.unmount();
    });
    dom.window.localStorage.clear();
    dom.window.document.body.innerHTML = '<div id="root"></div>';
  };

  return {
    container,
    document: dom.window.document,
    window: dom.window as unknown as Window & typeof globalThis,
    unmount,
  };
}

export async function triggerClick(el: Element): Promise<void> {
  const { act } = await import('react');
  await act(async () => {
    el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

export async function triggerFormSubmit(form: HTMLFormElement): Promise<void> {
  const { act } = await import('react');
  await act(async () => {
    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  });
}

export async function triggerInputChange(
  input: HTMLInputElement,
  value: string
): Promise<void> {
  const { act } = await import('react');
  const nativeSetter = Object.getOwnPropertyDescriptor(
    dom.window.HTMLInputElement.prototype,
    'value'
  )?.set;
  await act(async () => {
    nativeSetter?.call(input, value);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
}

export async function triggerSelectChange(
  select: HTMLSelectElement,
  value: string
): Promise<void> {
  const { act } = await import('react');
  const nativeSetter = Object.getOwnPropertyDescriptor(
    dom.window.HTMLSelectElement.prototype,
    'value'
  )?.set;
  await act(async () => {
    nativeSetter?.call(select, value);
    select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  });
}

export async function triggerKeyDown(el: Element, key: string): Promise<void> {
  const { act } = await import('react');
  await act(async () => {
    el.dispatchEvent(
      new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    );
  });
}
