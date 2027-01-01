import React, { useState } from 'react';
import {
  PageContent,
  EditorialAction,
  EditorialLinkItem,
  BulletItem,
} from '../types/flipbook';
import { ImageInputControl } from './ImageInputControl';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Link2,
  MousePointerClick,
  ListOrdered,
  Sparkles,
  ChevronDown,
} from 'lucide-react';

interface EditorialLinksActionsEditorProps {
  page: PageContent;
  allPages: PageContent[];
  onUpdatePage: (updates: Partial<PageContent>) => void;
}

const getPageOptionLabel = (p: PageContent, idx: number, total: number): string => {
  if (idx === 0) return `1 · Front Cover`;
  if (idx === total - 1 && p.template === 'cover-back') return `${idx + 1} · Back Cover`;
  const title = p.title || p.chapterNumber || p.headerTag || `Page ${idx + 1}`;
  return `${idx + 1} · ${title.slice(0, 26)}`;
};

const fieldClass =
  'w-full px-3 py-2 bg-white border border-transparent rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition-colors';

export const EditorialLinksActionsEditor: React.FC<EditorialLinksActionsEditorProps> = ({
  page,
  allPages,
  onUpdatePage,
}) => {
  const [linksOpen, setLinksOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  const isEditorial = page.template === 'editorial-minimal';
  const isToc = page.template === 'table-of-contents';

  // --- Editorial Links (Clickable Index / External Links) ---
  const links: EditorialLinkItem[] = page.editorialLinks || [];

  const updateLinks = (next: EditorialLinkItem[]) => {
    onUpdatePage({ editorialLinks: next });
  };

  const addLink = (mode: 'page' | 'url') => {
    const newItem: EditorialLinkItem =
      mode === 'url'
        ? {
            id: `lnk-${Date.now()}`,
            label: 'New Link',
            meta: 'External',
            href: 'https://example.com',
          }
        : {
            id: `lnk-${Date.now()}`,
            label: 'New Chapter',
            meta: '02',
            targetPage: Math.min(allPages.length, 2),
          };
    updateLinks([...links, newItem]);
    setLinksOpen(true);
  };

  const patchLink = (index: number, patch: Partial<EditorialLinkItem>) => {
    const next = links.map((it, i) => (i === index ? { ...it, ...patch } : it));
    updateLinks(next);
  };

  const moveLink = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    updateLinks(next);
  };

  const removeLink = (index: number) => {
    updateLinks(links.filter((_, i) => i !== index));
  };

  // --- Editorial Actions (Link, Page Jump, Download, Add to Cart) ---
  const actions: EditorialAction[] = page.editorialActions || [];

  const updateActions = (next: EditorialAction[]) => {
    onUpdatePage({ editorialActions: next });
  };

  const addAction = () => {
    const newAction: EditorialAction = {
      id: `act-${Date.now()}`,
      label: 'Open Link',
      kind: 'link',
      href: 'https://example.com',
      variant: 'secondary',
    };
    updateActions([...actions, newAction]);
    setActionsOpen(true);
  };

  const patchAction = (index: number, patch: Partial<EditorialAction>) => {
    const next = actions.map((it, i) => (i === index ? { ...it, ...patch } : it));
    updateActions(next);
  };

  const moveAction = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= actions.length) return;
    const next = [...actions];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    updateActions(next);
  };

  const removeAction = (index: number) => {
    updateActions(actions.filter((_, i) => i !== index));
  };

  // --- Table of Contents (Index) Items ---
  const tocItems: BulletItem[] = page.bulletItems || [];

  const updateTocItems = (next: BulletItem[]) => {
    onUpdatePage({ bulletItems: next });
  };

  const addTocItem = () => {
    const nextPageNum = Math.min(allPages.length, tocItems.length + 2);
    updateTocItems([
      ...tocItems,
      {
        id: `toc-${Date.now()}`,
        title: `Chapter ${tocItems.length + 1}`,
        description: `p. ${String(nextPageNum).padStart(2, '0')}`,
        targetPage: nextPageNum,
      },
    ]);
  };

  const patchTocItem = (index: number, patch: Partial<BulletItem>) => {
    const next = tocItems.map((it, i) => (i === index ? { ...it, ...patch } : it));
    updateTocItems(next);
  };

  const moveTocItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= tocItems.length) return;
    const next = [...tocItems];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    updateTocItems(next);
  };

  const removeTocItem = (index: number) => {
    updateTocItems(tocItems.filter((_, i) => i !== index));
  };

  const autoBuildToc = () => {
    const built: BulletItem[] = [];
    allPages.forEach((p, idx) => {
      if (idx === 0) return;
      if (p.template === 'cover-back' || p.template === 'table-of-contents') return;
      const title = p.title || p.chapterNumber || p.headerTag || `Page ${idx + 1}`;
      built.push({
        id: `toc-${p.id || idx}-${Date.now()}`,
        title,
        description: `p. ${String(idx + 1).padStart(2, '0')}`,
        targetPage: idx + 1,
      });
    });
    updateTocItems(built);
  };

  const autoBuildEditorialIndex = () => {
    const built: EditorialLinkItem[] = [];
    allPages.forEach((p, idx) => {
      if (idx === 0 || p.id === page.id || p.template === 'cover-back') return;
      const title = p.title || p.chapterNumber || p.headerTag || `Page ${idx + 1}`;
      built.push({
        id: `lnk-${p.id || idx}-${Date.now()}`,
        label: title,
        meta: String(idx + 1).padStart(2, '0'),
        targetPage: idx + 1,
      });
    });
    updateLinks(built);
    setLinksOpen(true);
  };

  return (
    <div className="space-y-3">
      {/* 1. Compact Page Content Card for Editorial-Minimal Pages */}
      {isEditorial && (
        <div className="p-3.5 rounded-2xl bg-slate-50/90 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Page content</span>
            {!page.fullBleedMode && (
              <button
                type="button"
                onClick={() => onUpdatePage({ editorialDark: !page.editorialDark })}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              >
                {page.editorialDark ? 'Dark surface' : 'Light surface'}
              </button>
            )}
          </div>

          <input
            type="text"
            value={page.title || ''}
            onChange={(e) => onUpdatePage({ title: e.target.value })}
            placeholder="Page title"
            className={`${fieldClass} font-semibold text-slate-900`}
          />
          <input
            type="text"
            value={page.subtitle || ''}
            onChange={(e) => onUpdatePage({ subtitle: e.target.value })}
            placeholder="Short subtitle"
            className={fieldClass}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={page.chapterNumber || ''}
              onChange={(e) => onUpdatePage({ chapterNumber: e.target.value })}
              placeholder="Section label"
              className={fieldClass}
            />
            <input
              type="text"
              value={page.priceTag || ''}
              onChange={(e) => onUpdatePage({ priceTag: e.target.value })}
              placeholder="Price (optional)"
              className={fieldClass}
            />
          </div>

          {page.fullBleedMode && (
            <ImageInputControl
              value={page.imageUrl || ''}
              onChange={(val) => onUpdatePage({ imageUrl: val })}
              label="Full-page image"
              placeholder="https://... or upload image"
            />
          )}

          {page.quoteText !== undefined && (
            <textarea
              rows={2}
              value={page.quoteText || ''}
              onChange={(e) => onUpdatePage({ quoteText: e.target.value })}
              placeholder="Quote text (optional)"
              className={`${fieldClass} italic`}
            />
          )}
        </div>
      )}

      {/* 2. Clickable Index Editor for table-of-contents pages */}
      {isToc && (
        <div className="p-3.5 rounded-2xl bg-slate-50/90 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ListOrdered className="w-4 h-4 text-slate-500" />
              <span>Clickable index</span>
            </div>
            <button
              type="button"
              onClick={autoBuildToc}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
              title="Auto-fill index from book pages"
            >
              <Sparkles className="w-3 h-3 text-emerald-600" />
              <span>Auto-fill</span>
            </button>
          </div>

          <input
            type="text"
            value={page.title || ''}
            onChange={(e) => onUpdatePage({ title: e.target.value })}
            placeholder="Index heading"
            className={`${fieldClass} font-semibold text-slate-900`}
          />

          <div className="space-y-2">
            {tocItems.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-2.5 rounded-xl bg-white space-y-1.5"
              >
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => patchTocItem(idx, { title: e.target.value })}
                    placeholder="Chapter title"
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => moveTocItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveTocItem(idx, 1)}
                    disabled={idx === tocItems.length - 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeTocItem(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-[1fr_72px] gap-1.5">
                  <select
                    value={item.targetPage || 2}
                    onChange={(e) => {
                      const pNum = parseInt(e.target.value, 10);
                      patchTocItem(idx, {
                        targetPage: pNum,
                        description: `p. ${String(pNum).padStart(2, '0')}`,
                      });
                    }}
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                  >
                    {allPages.map((p, pIdx) => (
                      <option key={p.id || pIdx} value={pIdx + 1}>
                        {getPageOptionLabel(p, pIdx, allPages.length)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={item.description || ''}
                    onChange={(e) => patchTocItem(idx, { description: e.target.value })}
                    placeholder="p. 02"
                    className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] font-mono text-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addTocItem}
            className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add index item</span>
          </button>
        </div>
      )}

      {/* 3. Collapsible Links & Index ExpansionTile */}
      {isEditorial && !page.fullBleedMode && (
        <div className="rounded-2xl bg-slate-50/90 overflow-hidden">
          <button
            type="button"
            onClick={() => setLinksOpen((prev) => !prev)}
            className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 transition-colors cursor-pointer min-h-[52px]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-600 shrink-0">
                <Link2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800">Links &amp; index</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {links.length === 0
                    ? 'None added'
                    : `${links.length} clickable ${links.length === 1 ? 'item' : 'items'}`}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                linksOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {linksOpen && (
            <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-200/60">
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={autoBuildEditorialIndex}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
                  title="Auto-build clickable index from pages"
                >
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  <span>Auto-index</span>
                </button>
              </div>

              {links.length > 0 && (
                <div className="space-y-2">
                  {links.map((lk, idx) => {
                    const isExternal = Boolean(lk.href);
                    return (
                      <div key={lk.id || idx} className="p-2.5 rounded-xl bg-white space-y-1.5">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={lk.label}
                            onChange={(e) => patchLink(idx, { label: e.target.value })}
                            placeholder="Link label"
                            className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => moveLink(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveLink(idx, 1)}
                            disabled={idx === links.length - 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeLink(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-[96px_1fr] gap-1.5">
                          <select
                            value={isExternal ? 'url' : 'page'}
                            onChange={(e) => {
                              if (e.target.value === 'url') {
                                patchLink(idx, {
                                  href: lk.href || 'https://example.com',
                                  targetPage: undefined,
                                  meta: lk.meta || 'External',
                                });
                              } else {
                                const tp = lk.targetPage || 2;
                                patchLink(idx, {
                                  href: undefined,
                                  targetPage: tp,
                                  meta: String(tp).padStart(2, '0'),
                                });
                              }
                            }}
                            className="px-2 py-1.5 bg-slate-50 rounded-lg text-[11px] font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                          >
                            <option value="page">Page jump</option>
                            <option value="url">Web link</option>
                          </select>

                          {isExternal ? (
                            <input
                              type="url"
                              value={lk.href || ''}
                              onChange={(e) => patchLink(idx, { href: e.target.value })}
                              placeholder="https://..."
                              className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            />
                          ) : (
                            <select
                              value={lk.targetPage || 2}
                              onChange={(e) => {
                                const tp = parseInt(e.target.value, 10);
                                patchLink(idx, {
                                  targetPage: tp,
                                  meta: String(tp).padStart(2, '0'),
                                });
                              }}
                              className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            >
                              {allPages.map((p, pIdx) => (
                                <option key={p.id || pIdx} value={pIdx + 1}>
                                  {getPageOptionLabel(p, pIdx, allPages.length)}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => addLink('page')}
                  className="py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Page link</span>
                </button>
                <button
                  type="button"
                  onClick={() => addLink('url')}
                  className="py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Web link</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Collapsible Action Buttons ExpansionTile */}
      {isEditorial && (
        <div className="rounded-2xl bg-slate-50/90 overflow-hidden">
          <button
            type="button"
            onClick={() => setActionsOpen((prev) => !prev)}
            className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 transition-colors cursor-pointer min-h-[52px]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-600 shrink-0">
                <MousePointerClick className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800">Action buttons</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {actions.length === 0
                    ? 'None added'
                    : `${actions.length} ${actions.length === 1 ? 'button' : 'buttons'}`}
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                actionsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {actionsOpen && (
            <div className="px-3.5 pb-3.5 pt-2.5 space-y-2.5 border-t border-slate-200/60">
              {actions.length > 0 && (
                <div className="space-y-2">
                  {actions.map((act, idx) => (
                    <div key={act.id || idx} className="p-2.5 rounded-xl bg-white space-y-1.5">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={act.label}
                          onChange={(e) => patchAction(idx, { label: e.target.value })}
                          placeholder="Button text"
                          className="flex-1 min-w-0 px-2.5 py-1.5 bg-slate-50 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => moveAction(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveAction(idx, 1)}
                          disabled={idx === actions.length - 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAction(idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={act.kind}
                          onChange={(e) => {
                            const k = e.target.value as EditorialAction['kind'];
                            patchAction(idx, {
                              kind: k,
                              href: k === 'link' ? act.href || 'https://example.com' : act.href,
                              targetPage: k === 'page' ? act.targetPage || 2 : act.targetPage,
                              downloadFileName:
                                k === 'download'
                                  ? act.downloadFileName || 'guide.txt'
                                  : act.downloadFileName,
                              price: k === 'cart' ? act.price || '$29.00' : act.price,
                              itemTitle:
                                k === 'cart'
                                  ? act.itemTitle || page.title || 'Item'
                                  : act.itemTitle,
                            });
                          }}
                          className="px-2 py-1.5 bg-slate-50 rounded-lg text-[11px] font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="link">Web link</option>
                          <option value="page">Page jump</option>
                          <option value="download">Download</option>
                          <option value="cart">Add to cart</option>
                        </select>

                        <select
                          value={act.variant || 'secondary'}
                          onChange={(e) =>
                            patchAction(idx, {
                              variant: e.target.value as EditorialAction['variant'],
                            })
                          }
                          className="px-2 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                        >
                          <option value="primary">Primary</option>
                          <option value="secondary">Secondary</option>
                          <option value="text">Text link</option>
                        </select>
                      </div>

                      {act.kind === 'link' && (
                        <input
                          type="url"
                          value={act.href || ''}
                          onChange={(e) => patchAction(idx, { href: e.target.value })}
                          placeholder="https://example.com"
                          className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      )}

                      {act.kind === 'page' && (
                        <select
                          value={act.targetPage || 2}
                          onChange={(e) =>
                            patchAction(idx, { targetPage: parseInt(e.target.value, 10) })
                          }
                          className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                        >
                          {allPages.map((p, pIdx) => (
                            <option key={p.id || pIdx} value={pIdx + 1}>
                              {getPageOptionLabel(p, pIdx, allPages.length)}
                            </option>
                          ))}
                        </select>
                      )}

                      {act.kind === 'download' && (
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={act.downloadFileName || ''}
                            onChange={(e) =>
                              patchAction(idx, { downloadFileName: e.target.value })
                            }
                            placeholder="file-name.txt"
                            className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <textarea
                            rows={2}
                            value={act.downloadContent || ''}
                            onChange={(e) =>
                              patchAction(idx, { downloadContent: e.target.value })
                            }
                            placeholder="Download file text..."
                            className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      )}

                      {act.kind === 'cart' && (
                        <div className="grid grid-cols-[1fr_80px] gap-1.5">
                          <input
                            type="text"
                            value={act.itemTitle || ''}
                            onChange={(e) => patchAction(idx, { itemTitle: e.target.value })}
                            placeholder="Product name"
                            className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <input
                            type="text"
                            value={act.price || ''}
                            onChange={(e) => patchAction(idx, { price: e.target.value })}
                            placeholder="$55.00"
                            className="w-full px-2.5 py-1.5 bg-slate-50 rounded-lg text-[11px] font-mono text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={addAction}
                className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add button</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
