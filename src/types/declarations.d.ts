/// <reference types="vite/client" />

declare module 'page-flip' {
  export class PageFlip {
    constructor(htmlElement: HTMLElement, setting?: Record<string, unknown>);
    loadFromHTML(items: NodeListOf<Element> | HTMLElement[]): void;
    update(): void;
    destroy(): void;
    getCurrentPageIndex(): number;
    turnToPage(pageNum: number): void;
    flip(pageNum: number, corner?: 'top' | 'bottom'): void;
    flipPrev(corner?: 'top' | 'bottom'): void;
    flipNext(corner?: 'top' | 'bottom'): void;
    on(eventName: string, callback: (e: { data?: number | string }) => void): void;
    getRender(): any;
    getPageCollection(): any;
    getFlipController(): any;
    getUI(): any;
  }
}
