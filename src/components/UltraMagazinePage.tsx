import React from 'react';
import { PageContent } from '../types/flipbook';

interface UltraMagazinePageProps {
  page: PageContent;
  pageNumber: number;
  onNavigateToPage?: (pageNum: number) => void;
}

const ULTRA_FONT = "'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif";
const DEFAULT_BLUSH = '#fbe2ec';
const DEFAULT_TEAL = '#119795';
const DEFAULT_MAGENTA = '#cf4d7d';
const DEFAULT_INK = '#1f1c1d';

const RunningHeader: React.FC<{
  left?: string;
  rightTitle?: string;
  rightSub?: string;
  color?: string;
}> = ({ left, rightTitle, rightSub, color = DEFAULT_INK }) => {
  if (!left && !rightTitle) return null;
  return (
    <div
      className="flex items-start gap-8 pb-2.5 shrink-0 select-none"
      style={{ color, fontFamily: ULTRA_FONT }}
    >
      <div className="text-[7px] font-extrabold tracking-tight leading-tight min-w-[78px]">
        {left || 'New magazine'}
      </div>
      {rightTitle && (
        <div className="leading-tight">
          <div className="text-[7px] font-extrabold tracking-tight">{rightTitle}</div>
          {rightSub && (
            <div className="text-[6.5px] font-medium opacity-75">{rightSub}</div>
          )}
        </div>
      )}
    </div>
  );
};

const Folio: React.FC<{ num?: string | number; color?: string }> = ({
  num,
  color = DEFAULT_INK,
}) => {
  if (num === undefined || num === '') return null;
  return (
    <div
      className="text-[7px] font-extrabold tabular-nums pt-1.5 shrink-0 select-none"
      style={{ color, fontFamily: ULTRA_FONT }}
    >
      {num}
    </div>
  );
};

export const UltraMagazinePage: React.FC<UltraMagazinePageProps> = ({
  page,
  pageNumber,
  onNavigateToPage,
}) => {
  const u = page.ultra;
  if (!u) return null;

  const bg = u.bgColor || DEFAULT_BLUSH;
  const ink = u.textColor || DEFAULT_INK;
  const teal = u.accentColor || DEFAULT_TEAL;
  const folio = u.folioNumber ?? String(pageNumber);

  const rootStyle: React.CSSProperties = {
    fontFamily: ULTRA_FONT,
    backgroundColor: bg,
    color: ink,
    boxSizing: 'border-box',
  };

  // 1. FRONT COVER — Exact TheUltra white-framed beach cover
  if (u.layout === 'cover-front') {
    return (
      <div
        className="w-full h-full relative overflow-hidden select-none flex flex-col"
        style={{ ...rootStyle, backgroundColor: '#b7c7cf', padding: '14px 14px 0 14px' }}
      >
        {/* Main framed photo area */}
        <div
          className="relative flex-1 w-full overflow-hidden flex flex-col"
          style={{
            borderTop: '3px solid #ffffff',
            borderLeft: '3px solid #ffffff',
            borderRight: '3px solid #ffffff',
            backgroundColor: '#cfdbe0',
          }}
        >
          {u.imageUrl && (
            <img
              src={u.imageUrl}
              alt={u.brandName || 'TheUltra Cover'}
              referrerPolicy="no-referrer"
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none"
            />
          )}

          {/* Subtle airy top veil to keep masthead razor sharp over clouds */}
          <div
            className="absolute top-0 left-0 right-0 h-[44%] pointer-events-none z-[1]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(242,247,249,0.52) 0%, rgba(242,247,249,0.18) 65%, rgba(242,247,249,0) 100%)',
            }}
          />

          {/* Top Masthead & Edition */}
          <div className="relative z-10 px-4 pt-3 text-center">
            <div
              className="font-extrabold leading-[0.86] tracking-[-0.055em]"
              style={{
                fontSize: '60px',
                color: '#171516',
              }}
            >
              {u.brandName || 'TheUltra'}
            </div>
            <div className="flex items-center justify-between px-3 mt-1.5">
              <div
                className="font-extrabold uppercase tracking-[0.06em]"
                style={{ fontSize: '7.5px', color: '#171516' }}
              >
                {u.edition || 'EDITION 001 – SUMMER ISSUE'}
              </div>
              <div
                className="w-8 h-[2px]"
                style={{ backgroundColor: teal }}
              />
            </div>
          </div>

          {/* Left Teaser List */}
          {u.teasers && u.teasers.length > 0 && (
            <div className="relative z-10 px-5 mt-5 space-y-0.5 text-left max-w-[148px]">
              {u.teasers.map((t, i) => (
                <div
                  key={i}
                  className="font-bold leading-[1.2] tracking-[-0.02em]"
                  style={{ fontSize: '14.5px', color: '#171516' }}
                >
                  {t}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Solid White Band */}
        <div
          className="relative z-10 -mx-[14px] px-7 py-4 flex flex-col items-end justify-center shrink-0"
          style={{ backgroundColor: '#ffffff', minHeight: '19%' }}
        >
          <div
            className="font-extrabold leading-none tracking-[-0.04em] text-right"
            style={{ fontSize: '33px', color: teal }}
          >
            {u.headline || 'Beach beauty'}
          </div>
          <div
            className="font-semibold leading-tight tracking-[-0.015em] text-right mt-1"
            style={{ fontSize: '15px', color: teal }}
          >
            {u.subHeadline || 'Battle for the sun/'}
          </div>
        </div>

        {/* 3D Hardcover Spine Hinge, Stitch Ridges, Sheen & Bevel */}
        <div
          className="absolute top-0 bottom-0 left-0 w-[22px] pointer-events-none z-30"
          style={{
            background:
              'linear-gradient(to right, rgba(0,0,0,0.48) 0%, rgba(255,255,255,0.22) 18%, rgba(255,255,255,0.05) 38%, rgba(0,0,0,0.42) 68%, rgba(0,0,0,0.18) 76%, rgba(255,255,255,0.18) 84%, transparent 100%)',
          }}
        />
        <div
          className="absolute top-0 bottom-0 left-0 w-[14px] pointer-events-none z-30 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0%, transparent 16%, rgba(0,0,0,0.5) 16.8%, rgba(255,255,255,0.28) 17.5%, rgba(0,0,0,0.35) 18.2%, transparent 19%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none z-30"
          style={{
            background:
              'linear-gradient(130deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 28%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.16) 100%)',
            boxShadow:
              'inset 0 1.5px 1px rgba(255,255,255,0.38), inset -1.5px 0 2px rgba(255,255,255,0.18), inset 0 -2px 3px rgba(0,0,0,0.35), inset 0 0 20px rgba(0,0,0,0.18)',
          }}
        />
      </div>
    );
  }

  // 2. BACK COVER — Full portrait with signature dark charcoal cutout plaque
  if (u.layout === 'cover-back') {
    return (
      <div
        className="w-full h-full relative overflow-hidden select-none flex flex-col justify-between"
        style={{ ...rootStyle, backgroundColor: '#232022' }}
      >
        {u.imageUrl && (
          <img
            src={u.imageUrl}
            alt="TheUltra Back Cover"
            referrerPolicy="no-referrer"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none"
          />
        )}
        <div className="relative z-10 flex-1" />
        {/* Signature Dark Charcoal Lower Plaque (keeps portrait face fully visible) */}
        <div
          className="relative z-10 mx-6 mb-5 px-6 py-6 text-center flex flex-col items-center justify-center shadow-lg"
          style={{
            backgroundColor: 'rgba(26, 24, 25, 0.92)',
            borderTop: '2px solid rgba(251, 226, 236, 0.45)',
          }}
        >
          <div
            className="font-extrabold leading-[0.9] tracking-[-0.055em]"
            style={{ fontSize: '38px', color: '#fbe2ec' }}
          >
            {u.brandName || 'TheUltra'}
          </div>
          <div
            className="mt-1.5 font-bold uppercase tracking-[0.09em]"
            style={{ fontSize: '6.8px', color: 'rgba(251, 226, 236, 0.88)' }}
          >
            {u.edition || 'EDITION 001 – SUMMER ISSUE'}
          </div>
          {u.quoteText && (
            <p
              className="mt-3 text-[8px] leading-relaxed max-w-[28ch] font-medium"
              style={{ color: 'rgba(255,255,255,0.82)' }}
            >
              {u.quoteText}
            </p>
          )}
        </div>

        {/* Bottom Barcode Strip */}
        <div
          className="relative z-10 px-6 py-3 flex items-center justify-between"
          style={{ backgroundColor: 'rgba(20, 18, 19, 0.86)' }}
        >
          <div className="text-[6.5px] uppercase tracking-[0.14em] text-white/75 font-semibold">
            {u.runningLeft || 'TheUltra Press · Issue 001'}
          </div>
          <div className="bg-white px-2 py-1 flex flex-col items-center">
            <div
              className="w-16 h-3"
              style={{
                background:
                  'repeating-linear-gradient(to right, #111 0, #111 1.5px, #fff 1.5px, #fff 3.5px, #111 3.5px, #111 5.5px, #fff 5.5px, #fff 7px)',
              }}
            />
            <span className="text-[5.5px] font-mono text-black tracking-wider mt-0.5">
              {page.isbn || '978-1-9084-0015'}
            </span>
          </div>
        </div>

        {/* 3D Hardcover Right Spine Hinge & Bevel */}
        <div
          className="absolute top-0 bottom-0 right-0 w-[24px] pointer-events-none z-30"
          style={{
            background:
              'linear-gradient(to left, rgba(0,0,0,0.68) 0%, rgba(255,255,255,0.16) 18%, rgba(255,255,255,0.03) 38%, rgba(0,0,0,0.46) 68%, rgba(0,0,0,0.22) 76%, rgba(255,255,255,0.12) 84%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none z-30"
          style={{
            background:
              'linear-gradient(230deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.01) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.24) 100%)',
            boxShadow:
              'inset 0 1px 1px rgba(255,255,255,0.2), inset 0 -2px 3px rgba(0,0,0,0.48)',
          }}
        />
      </div>
    );
  }

  // 3. CONTENTS GRID (Pages 2 & 3 — 2x2 image cards with clickable page jump)
  if (u.layout === 'contents-grid') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div>
          <RunningHeader
            left={u.runningLeft}
            rightTitle={u.runningRightTitle}
            rightSub={u.runningRightSub}
            color={ink}
          />
          {u.headline ? (
            <h2
              className="font-extrabold tracking-[-0.04em] leading-none mt-8 mb-4"
              style={{ fontSize: '36px', color: ink }}
            >
              {u.headline}
            </h2>
          ) : (
            <div className="mt-8 mb-4 h-[36px]" />
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {(u.cards || []).map((card) => (
              <div
                key={card.id}
                role={card.targetPage ? 'button' : undefined}
                tabIndex={card.targetPage ? 0 : undefined}
                data-book-page={card.targetPage}
                onClick={
                  card.targetPage && onNavigateToPage
                    ? () => onNavigateToPage(card.targetPage!)
                    : undefined
                }
                className={
                  card.targetPage
                    ? 'flex flex-col text-left cursor-pointer group pointer-events-auto'
                    : 'flex flex-col text-left'
                }
              >
                <div className="w-full aspect-[16/10] overflow-hidden bg-white/70 ring-1 ring-black/5 mb-1.5">
                  {card.imageUrl && (
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03] pointer-events-none"
                    />
                  )}
                </div>
                <div
                  className="text-[11px] font-medium leading-tight tracking-[-0.02em]"
                  style={{ color: ink }}
                >
                  <span>{card.title} </span>
                  {card.pageRef && (
                    <strong className="font-extrabold">{card.pageRef}</strong>
                  )}
                </div>
                {card.description && (
                  <p className="text-[6.5px] leading-[1.35] opacity-75 mt-1 line-clamp-2">
                    {card.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 4. TEAL STATEMENT FRAME ("ULTRA MAGAZINE MAKES YOU BETTER LOOKING")
  if (u.layout === 'teal-frame') {
    const lines = u.headlineLines || [
      'ULTRA',
      'MAGAZINE',
      'MAKES',
      'YOU',
      'BETTER',
      'LOOKING',
    ];
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader left={u.runningLeft || 'New magazine'} color={ink} />
        <div
          className="my-auto mx-2 px-5 py-7 flex flex-col items-center justify-center text-center"
          style={{ border: `4px solid ${teal}` }}
        >
          <div className="space-y-0.5">
            {lines.map((line, i) => (
              <div
                key={i}
                className="font-extrabold uppercase leading-[0.98] tracking-[-0.03em]"
                style={{ fontSize: '30px', color: teal }}
              >
                {line}
              </div>
            ))}
          </div>
          {u.leadDeck && (
            <p
              className="mt-4 text-[7.8px] font-bold leading-[1.45] max-w-[34ch]"
              style={{ color: teal }}
            >
              {u.leadDeck}
            </p>
          )}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 5. PORTRAIT INTRO ("You made it")
  if (u.layout === 'portrait-intro') {
    return (
      <div
        className="w-full h-full px-6 flex flex-col justify-between items-center text-center overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="w-[46%] h-[34%] overflow-hidden bg-white/40 shrink-0">
          {u.imageUrl && (
            <img
              src={u.imageUrl}
              alt={u.headline || 'Portrait'}
              referrerPolicy="no-referrer"
              loading="eager"
              className="w-full h-full object-cover object-top pointer-events-none"
            />
          )}
        </div>

        <div className="my-auto px-3 py-2 flex flex-col items-center space-y-2.5">
          {u.leadDeck && (
            <p className="text-[7.5px] font-extrabold leading-[1.42] max-w-[30ch]">
              {u.leadDeck}
            </p>
          )}
          {u.headline && (
            <h2
              className="font-extrabold tracking-[-0.045em] leading-[0.95]"
              style={{ fontSize: '34px', color: ink }}
            >
              {u.headline}
            </h2>
          )}
          {u.bodyCol1 && (
            <p className="text-[6.2px] leading-[1.48] opacity-85 max-w-[36ch] text-left">
              {u.bodyCol1}
            </p>
          )}
        </div>

        <div className="w-[46%] h-[19%] overflow-hidden bg-white/40 shrink-0 relative">
          {u.imageUrl2 && (
            <img
              src={u.imageUrl2}
              alt="Feature detail"
              referrerPolicy="no-referrer"
              loading="eager"
              className="w-full h-full object-cover object-center pointer-events-none"
            />
          )}
          <div className="absolute bottom-1 left-[-28px]">
            <Folio num={folio} color={ink} />
          </div>
        </div>
      </div>
    );
  }

  // 6. HEADLINE + DECK + 2-COL BODY ("What's inside the jacket Jack?")
  if (u.layout === 'headline-deck-2col') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0">
          <RunningHeader
            left={u.runningLeft}
            rightTitle={u.runningRightTitle}
            rightSub={u.runningRightSub}
            color={ink}
          />
          {u.headline && (
            <h2
              className="font-extrabold tracking-[-0.04em] leading-[0.98] mt-7 whitespace-pre-line"
              style={{ fontSize: '36px', color: ink }}
            >
              {u.headline}
            </h2>
          )}
          {u.leadDeck && (
            <p className="mt-4 text-[8.5px] font-bold leading-[1.42] pl-7 pr-1">
              {u.leadDeck}
            </p>
          )}
          {u.subHeadline && (
            <h3 className="mt-4 text-[13px] font-extrabold tracking-[-0.025em]">
              {u.subHeadline}
            </h3>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-3.5 text-[6px] leading-[1.45] opacity-85 flex-1 overflow-hidden">
            <p>{u.bodyCol1}</p>
            <p>{u.bodyCol2}</p>
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 7. FULL-BLEED PHOTO (with crisp transparent running header OR subtle kicker)
  if (u.layout === 'full-photo') {
    const hasRunning = Boolean(u.runningLeft || u.runningRightTitle);
    return (
      <div
        className="w-full h-full relative overflow-hidden select-none"
        style={rootStyle}
      >
        {u.imageUrl && (
          <img
            src={u.imageUrl}
            alt={u.kicker || u.runningRightTitle || 'Magazine plate'}
            referrerPolicy="no-referrer"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        )}
        {hasRunning ? (
          <div
            className="absolute top-0 left-0 right-0 px-6 pt-4 pb-3 pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(to bottom, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.28) 65%, rgba(255,255,255,0) 100%)',
            }}
          >
            <RunningHeader
              left={u.runningLeft}
              rightTitle={u.runningRightTitle}
              rightSub={u.runningRightSub}
              color={ink}
            />
          </div>
        ) : u.kicker ? (
          <div
            className="absolute top-0 left-0 right-0 px-6 pt-5 pb-3 pointer-events-none z-10"
            style={{
              background:
                'linear-gradient(to bottom, rgba(251,226,236,0.92) 0%, rgba(251,226,236,0) 100%)',
            }}
          >
            <div className="text-[7px] font-extrabold text-[#1f1c1d]">{u.kicker}</div>
            {u.kickerSub && (
              <div className="text-[6px] opacity-80 max-w-[36ch] leading-tight text-[#1f1c1d]">
                {u.kickerSub}
              </div>
            )}
          </div>
        ) : null}
        <div
          className="absolute bottom-3 left-6 text-[7px] font-extrabold tabular-nums z-10"
          style={{
            color: ink,
            ...(hasRunning
              ? {}
              : {
                  backgroundColor: 'rgba(251,226,236,0.72)',
                  padding: '2px 6px',
                }),
          }}
        >
          {folio}
        </div>
      </div>
    );
  }

  // 8. FULL-BLEED PHOTO TOP + GIANT HEADLINE + DECK ("Remember that last summer")
  if (u.layout === 'photo-top-headline') {
    return (
      <div
        className="w-full h-full flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0">
          <div className="px-6 pt-4 pb-2 shrink-0">
            <RunningHeader
              left={u.runningLeft}
              rightTitle={u.runningRightTitle}
              rightSub={u.runningRightSub}
              color={ink}
            />
          </div>
          <div className="w-full h-[47%] overflow-hidden bg-white/40 shrink-0">
            {u.imageUrl && (
              <img
                src={u.imageUrl}
                alt={u.headline || 'Feature'}
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover object-center pointer-events-none"
              />
            )}
          </div>
          <div className="px-6 pt-9 flex flex-col flex-1 min-h-0">
            {u.headline && (
              <h2
                className="font-extrabold tracking-[-0.045em] leading-[0.96] whitespace-pre-line"
                style={{ fontSize: '42px', color: ink }}
              >
                {u.headline}
              </h2>
            )}
            {u.leadDeck && (
              <p className="mt-6 text-[9.5px] font-bold leading-[1.42] max-w-[42ch]">
                {u.leadDeck}
              </p>
            )}
          </div>
        </div>
        <div className="px-6 pb-3.5 shrink-0">
          <Folio num={folio} color={ink} />
        </div>
      </div>
    );
  }

  // 9. DOUBLE-RULED QUOTE BAND + 2-COL BODY WITH INLINE SUBHEADS ("Memories for life / Friends forever")
  if (u.layout === 'quote-2col-subheads') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {u.quoteText && (
            <div className="shrink-0 mb-5">
              <div className="w-full h-[5px]" style={{ backgroundColor: ink }} />
              <div className="py-5 px-5 text-center">
                <p
                  className="text-[12.5px] font-extrabold italic leading-[1.3] tracking-[-0.015em]"
                  style={{ color: ink }}
                >
                  {u.quoteText}
                </p>
                {u.quoteAuthor && (
                  <div className="mt-2.5 text-[6.8px] font-bold opacity-85">
                    {u.quoteAuthor}
                  </div>
                )}
              </div>
              <div className="w-full h-[5px]" style={{ backgroundColor: ink }} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 flex-1 min-h-0 overflow-hidden text-[5.8px] leading-[1.42] text-justify opacity-90">
            <div className="flex flex-col space-y-2 overflow-hidden">
              {u.bodyCol1 && <p>{u.bodyCol1}</p>}
              {u.subhead1 && (
                <h3
                  className="text-[12.5px] font-extrabold tracking-[-0.025em] leading-tight text-left py-1.5"
                  style={{ color: ink }}
                >
                  {u.subhead1}
                </h3>
              )}
              {u.bodyCol1After && <p>{u.bodyCol1After}</p>}
            </div>
            <div className="flex flex-col space-y-2 overflow-hidden">
              {u.bodyCol2 && <p>{u.bodyCol2}</p>}
              {u.subhead2 && (
                <h3
                  className="text-[12.5px] font-extrabold tracking-[-0.025em] leading-tight text-left py-1.5"
                  style={{ color: ink }}
                >
                  {u.subhead2}
                </h3>
              )}
              {u.bodyCol2After && <p>{u.bodyCol2After}</p>}
            </div>
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 10. SPLIT TOP (Headline + Portrait) + FULL DECK ("Inside my business" / "Together forever")
  if (u.layout === 'split-top-headline') {
    const imgLeft = u.imagePosition === 'left';
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0">
          <RunningHeader
            left={u.runningLeft}
            rightTitle={u.runningRightTitle}
            rightSub={u.runningRightSub}
            color={ink}
          />
          <div
            className={`grid grid-cols-2 gap-4 mt-8 items-center ${
              imgLeft ? '' : ''
            }`}
          >
            {imgLeft && (
              <div className="w-full h-[215px] overflow-hidden bg-white/40">
                {u.imageUrl && (
                  <img
                    src={u.imageUrl}
                    alt={u.headline || 'Feature'}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    className="w-full h-full object-cover object-top pointer-events-none"
                  />
                )}
              </div>
            )}
            <div className="space-y-4">
              {u.headline && (
                <h2
                  className="font-extrabold tracking-[-0.04em] leading-[0.98] whitespace-pre-line"
                  style={{ fontSize: '30px', color: ink }}
                >
                  {u.headline}
                </h2>
              )}
              {u.subHeadline && (
                <h3
                  className="font-extrabold tracking-[-0.035em] leading-[1.02] whitespace-pre-line"
                  style={{ fontSize: '24px', color: ink }}
                >
                  {u.subHeadline}
                </h3>
              )}
            </div>
            {!imgLeft && (
              <div className="w-full h-[215px] overflow-hidden bg-white/40">
                {u.imageUrl && (
                  <img
                    src={u.imageUrl}
                    alt={u.headline || 'Feature'}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    className="w-full h-full object-cover object-top pointer-events-none"
                  />
                )}
              </div>
            )}
          </div>
          {u.leadDeck && (
            <p className="mt-9 text-[8.8px] font-bold leading-[1.48] tracking-[-0.005em]">
              {u.leadDeck}
            </p>
          )}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 11. ARTICLE + TOP-RIGHT PHOTO + PULL QUOTE
  if (u.layout === 'article-photo-quote') {
    return (
      <div
        className="w-full h-full px-6 pb-5 pt-0 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="grid grid-cols-2 gap-4 flex-1 min-h-0 overflow-hidden">
          <div className="pt-16 text-[6.1px] leading-[1.48] opacity-85 space-y-2.5 overflow-hidden">
            <p>{u.bodyCol1}</p>
            <p>{u.bodyCol2}</p>
          </div>
          <div className="flex flex-col space-y-4 overflow-hidden">
            <div className="w-full h-[46%] overflow-hidden bg-white/40 shrink-0">
              {u.imageUrl && (
                <img
                  src={u.imageUrl}
                  alt="Editorial feature"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  className="w-full h-full object-cover object-top pointer-events-none"
                />
              )}
            </div>
            {u.quoteText && (
              <div className="pt-1">
                <p className="text-[11px] font-extrabold italic leading-[1.28] tracking-[-0.02em]">
                  {u.quoteText}
                </p>
                {u.quoteAuthor && (
                  <div className="mt-1.5 text-[6.2px] font-bold opacity-75">
                    {u.quoteAuthor}
                  </div>
                )}
              </div>
            )}
            {u.leadDeck && (
              <p className="text-[6px] leading-[1.42] opacity-80">{u.leadDeck}</p>
            )}
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 12. WORLD TRAVEL (Top-right portrait + Headline + Deck + Bold Black Arrow)
  if (u.layout === 'world-travel') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        <div className="flex justify-end my-auto pt-4">
          <div className="w-[46%] h-[168px] overflow-hidden bg-white/40">
            {u.imageUrl && (
              <img
                src={u.imageUrl}
                alt={u.headline || 'Travel portrait'}
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover object-top pointer-events-none"
              />
            )}
          </div>
        </div>
        <div className="space-y-4 pb-6">
          {u.headline && (
            <h2
              className="font-extrabold tracking-[-0.04em] leading-none"
              style={{ fontSize: '36px', color: ink }}
            >
              {u.headline}
            </h2>
          )}
          {u.leadDeck && (
            <p className="text-[8.5px] font-bold leading-[1.46] max-w-[44ch]">
              {u.leadDeck}
            </p>
          )}
          {u.showArrow !== false && (
            <div className="flex items-center pt-2">
              <div className="h-[3px] flex-1" style={{ backgroundColor: ink }} />
              <div
                className="w-0 h-0 -ml-0.5"
                style={{
                  borderTop: '5px solid transparent',
                  borderBottom: '5px solid transparent',
                  borderLeft: `7px solid ${ink}`,
                }}
              />
            </div>
          )}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 13. PRODUCTS GRID ("Stuff" 2x2 white studio catalog cards)
  if (u.layout === 'products-grid') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div>
          <RunningHeader left={u.runningLeft || 'New magazine'} color={ink} />
          {u.headline ? (
            <h2
              className="font-extrabold tracking-[-0.04em] leading-none mt-2 mb-4"
              style={{ fontSize: '34px', color: ink }}
            >
              {u.headline}
            </h2>
          ) : (
            <div className="mt-2 mb-4 h-[34px]" />
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {(u.cards || []).map((item) => (
              <div key={item.id} className="flex flex-col text-left">
                <div className="w-full aspect-[4/3] bg-white p-1.5 ring-1 ring-black/5 flex items-center justify-center overflow-hidden mb-2">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  )}
                </div>
                <div className="text-[11px] font-extrabold tracking-[-0.02em] leading-tight">
                  {item.title}
                </div>
                {item.description && (
                  <p className="text-[5.8px] leading-[1.35] opacity-80 mt-1 line-clamp-3">
                    {item.description}
                  </p>
                )}
                <div className="mt-1.5 space-y-0.5 text-[6px] leading-tight">
                  {item.retailer && (
                    <div>
                      <span className="font-extrabold">Retailer:</span> {item.retailer}
                    </div>
                  )}
                  {item.webLink && (
                    <div>
                      <span className="font-extrabold">Web link:</span> {item.webLink}
                    </div>
                  )}
                  {item.price && (
                    <div>
                      <span className="font-extrabold">Price:</span>{' '}
                      <span className="tabular-nums">{item.price}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 14. STACKED PHOTOS ("The beach" visual page)
  if (u.layout === 'stacked-photos') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        <div className="flex flex-col gap-3 flex-1 min-h-0 py-1 overflow-hidden">
          <div className="flex-1 w-full overflow-hidden bg-white/40">
            {u.imageUrl && (
              <img
                src={u.imageUrl}
                alt="Editorial scene 1"
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover pointer-events-none"
              />
            )}
          </div>
          <div className="flex-1 w-full overflow-hidden bg-white/40">
            {u.imageUrl2 && (
              <img
                src={u.imageUrl2}
                alt="Editorial scene 2"
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover pointer-events-none"
              />
            )}
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 15. BAR + HEADLINE + OFFSET BODY ("The beach")
  if (u.layout === 'bar-headline-col') {
    return (
      <div
        className="w-full h-full px-6 py-6 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div>
          {u.showTopBar !== false && (
            <div className="w-full h-[4px] mb-6" style={{ backgroundColor: ink }} />
          )}
          {u.headline && (
            <h2
              className="font-extrabold tracking-[-0.045em] leading-[0.95]"
              style={{ fontSize: '42px', color: ink }}
            >
              {u.headline}
            </h2>
          )}
          {u.leadDeck && (
            <p className="mt-12 text-[9px] font-bold leading-[1.46] max-w-[44ch]">
              {u.leadDeck}
            </p>
          )}
          {u.bodyCol1 && (
            <div className="mt-8 pl-10 text-[6.2px] leading-[1.48] opacity-85 space-y-2">
              <p>{u.bodyCol1}</p>
              {u.bodyCol2 && <p>{u.bodyCol2}</p>}
            </div>
          )}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 16. MAGENTA SPLASH ("Before and after Vegas" — Deep Rose/Magenta #cf4d7d!)
  if (u.layout === 'magenta-splash') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={{
          ...rootStyle,
          backgroundColor: u.bgColor || DEFAULT_MAGENTA,
          color: '#ffffff',
        }}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color="#1f1c1d"
        />
        <div className="my-auto py-4 space-y-4">
          {u.headline && (
            <h2
              className="font-extrabold tracking-[-0.04em] leading-[0.96] whitespace-pre-line"
              style={{ fontSize: '38px', color: '#ffffff' }}
            >
              {u.headline}
            </h2>
          )}
          {u.leadDeck && (
            <p className="text-[8.6px] font-bold leading-[1.45] text-white/95 max-w-[42ch]">
              {u.leadDeck}
            </p>
          )}
        </div>
        <div className="w-[46%] h-[34%] overflow-hidden bg-white/10 shrink-0">
          {u.imageUrl && (
            <img
              src={u.imageUrl}
              alt={u.headline || 'Feature portrait'}
              referrerPolicy="no-referrer"
              loading="eager"
              className="w-full h-full object-cover object-top pointer-events-none"
            />
          )}
        </div>
        <Folio num={folio} color="#1f1c1d" />
      </div>
    );
  }

  // 17. CIRCLE FEATURE ("A night to remember and to forget")
  if (u.layout === 'circle-feature') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        <div className="relative flex-1 flex items-center justify-center my-2">
          {/* Large circular portrait */}
          <div className="w-[215px] h-[215px] rounded-full overflow-hidden bg-white/50 -translate-x-5 translate-y-4 shrink-0">
            {u.imageUrl && (
              <img
                src={u.imageUrl}
                alt={u.headline || 'Night out'}
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover object-center pointer-events-none"
              />
            )}
          </div>
          {/* Overlapping Teal Badge Circle */}
          <div
            className="absolute right-2 top-8 w-[144px] h-[144px] rounded-full flex items-center justify-center text-center px-5 shadow-xs"
            style={{ backgroundColor: teal, color: '#ffffff' }}
          >
            <span className="font-extrabold leading-[1.08] tracking-[-0.03em] text-[15px]">
              {u.headline}
            </span>
          </div>
        </div>
        {u.leadDeck && (
          <p className="text-[8.6px] font-bold leading-[1.45] pb-4">{u.leadDeck}</p>
        )}
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 18. DOTTED DIVIDER + QUOTE + CIRCLE PORTRAIT
  if (u.layout === 'dotted-quote-circle') {
    return (
      <div
        className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-1 min-h-0 gap-4 pt-3 overflow-hidden">
          <div className="flex-1 text-[6px] leading-[1.48] opacity-85 space-y-2.5 overflow-hidden">
            <p>{u.bodyCol1}</p>
            <p>{u.bodyCol2}</p>
          </div>
          <div
            className="w-[46%] pl-3.5 flex flex-col items-start justify-start space-y-4 overflow-hidden"
            style={{ borderLeft: `1.5px dotted ${ink}` }}
          >
            {u.quoteText && (
              <div>
                <p className="text-[10px] font-extrabold italic leading-[1.3] tracking-[-0.015em]">
                  {u.quoteText}
                </p>
                {u.quoteAuthor && (
                  <div className="mt-1.5 text-[6px] font-bold opacity-75">
                    {u.quoteAuthor}
                  </div>
                )}
              </div>
            )}
            <div className="w-[126px] h-[126px] rounded-full overflow-hidden bg-white/50 self-center mt-2 shrink-0">
              {u.imageUrl && (
                <img
                  src={u.imageUrl}
                  alt="Editorial circle"
                  referrerPolicy="no-referrer"
                  loading="eager"
                  className="w-full h-full object-cover object-top pointer-events-none"
                />
              )}
            </div>
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 19. 3x2 PHOTO MOSAIC ("A life saved in pictures and memories")
  if (u.layout === 'photo-mosaic') {
    return (
      <div
        className="w-full h-full px-5 py-5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        <div className="grid grid-cols-2 grid-rows-3 gap-2.5 flex-1 min-h-0 overflow-hidden">
          {(u.mosaicImages || []).slice(0, 6).map((src, idx) => (
            <div key={idx} className="w-full h-full overflow-hidden bg-white/40">
              <img
                src={src}
                alt={`Memory ${idx + 1}`}
                referrerPolicy="no-referrer"
                loading="eager"
                className="w-full h-full object-cover object-center pointer-events-none"
              />
            </div>
          ))}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 19b. FRAMED FULL PORTRAIT PHOTO (Page 28 — "Lifestyles / Stag nights in the US")
  if (u.layout === 'framed-full-photo') {
    return (
      <div
        className="w-full h-full px-5 pt-4 pb-3.5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        <div className="flex-1 w-full min-h-0 overflow-hidden bg-white/40 mt-2">
          {u.imageUrl && (
            <img
              src={u.imageUrl}
              alt={u.headline || u.runningRightTitle || 'Feature portrait'}
              referrerPolicy="no-referrer"
              loading="eager"
              className="w-full h-full object-cover object-center pointer-events-none"
            />
          )}
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 19c. TOP RULE + QUOTE/HEADLINE + RIGHT PHOTO + 2-COL BODY (Page 29 — "The honey trap starts with a holiday")
  if (u.layout === 'quote-headline-photo-2col') {
    return (
      <div
        className="w-full h-full px-5 pt-4 pb-3.5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {u.showTopBar !== false && (
            <div className="w-full h-[5px] mb-3 shrink-0" style={{ backgroundColor: ink }} />
          )}
          <div className="grid grid-cols-2 gap-3.5 items-stretch mb-4 shrink-0">
            <div className="flex flex-col justify-between py-1">
              <div>
                {u.quoteText && (
                  <p
                    className="text-[9.6px] font-extrabold italic leading-[1.3] tracking-[-0.012em]"
                    style={{ color: ink }}
                  >
                    {u.quoteText}
                  </p>
                )}
                {u.quoteAuthor && (
                  <div className="mt-2 text-[6.2px] font-bold opacity-85">
                    {u.quoteAuthor}
                  </div>
                )}
              </div>
              {u.headline && (
                <h2
                  className="font-extrabold tracking-[-0.035em] leading-[1.06] whitespace-pre-line mt-4"
                  style={{ fontSize: '18.5px', color: ink }}
                >
                  {u.headline}
                </h2>
              )}
            </div>
            <div className="w-full h-[182px] overflow-hidden bg-white/40">
              {u.imageUrl && (
                <img
                  src={u.imageUrl}
                  alt={u.headline || 'Feature portrait'}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  className="w-full h-full object-cover object-top pointer-events-none"
                />
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3.5 flex-1 min-h-0 overflow-hidden text-[5.75px] leading-[1.42] text-justify opacity-90">
            <div className="space-y-2 overflow-hidden">
              {u.bodyCol1 && <p>{u.bodyCol1}</p>}
              {u.bodyCol1After && <p>{u.bodyCol1After}</p>}
            </div>
            <div className="space-y-2 overflow-hidden">
              {u.bodyCol2 && <p>{u.bodyCol2}</p>}
              {u.bodyCol2After && <p>{u.bodyCol2After}</p>}
            </div>
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 19d. TOP RULE + CENTERED HERO + 2-COL BODY WRAPPING CENTER TEAL CIRCLE (Page 33 — "Instaselfie")
  if (u.layout === 'centered-circle-quote-2col') {
    return (
      <div
        className="w-full h-full px-5 pt-4 pb-3.5 flex flex-col justify-between overflow-hidden select-none"
        style={rootStyle}
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {u.showTopBar !== false && (
            <div className="w-full h-[5px] mb-7 shrink-0" style={{ backgroundColor: ink }} />
          )}
          <div className="text-center shrink-0 mb-5 px-2">
            {u.kicker && (
              <div
                className="text-[12.5px] font-extrabold tracking-[-0.015em] opacity-85"
                style={{ color: ink }}
              >
                {u.kicker}
              </div>
            )}
            {u.headline && (
              <h2
                className="font-extrabold tracking-[-0.045em] leading-[0.94] mt-1"
                style={{ fontSize: '48px', color: ink }}
              >
                {u.headline}
              </h2>
            )}
            {u.leadDeck && (
              <p className="mt-4 text-[8.4px] font-bold leading-[1.42] max-w-[42ch] mx-auto">
                {u.leadDeck}
              </p>
            )}
          </div>

          <div className="relative flex-1 min-h-0 overflow-hidden grid grid-cols-2 gap-2.5 text-[5.7px] leading-[1.42] text-justify opacity-90">
            {/* Left column wrapping smoothly around left half of teal circle */}
            <div className="overflow-hidden">
              <div
                style={{
                  float: 'right',
                  width: '58px',
                  height: '116px',
                  marginTop: '30px',
                  marginLeft: '5px',
                  marginBottom: '6px',
                  shapeOutside: 'circle(58px at 100% 50%)',
                  shapeMargin: '4px',
                }}
              />
              {u.bodyCol1 && <p>{u.bodyCol1}</p>}
              {u.bodyCol1After && <p className="mt-2">{u.bodyCol1After}</p>}
            </div>

            {/* Right column wrapping smoothly around right half of teal circle */}
            <div className="overflow-hidden">
              <div
                style={{
                  float: 'left',
                  width: '58px',
                  height: '116px',
                  marginTop: '30px',
                  marginRight: '5px',
                  marginBottom: '6px',
                  shapeOutside: 'circle(58px at 0% 50%)',
                  shapeMargin: '4px',
                }}
              />
              {u.bodyCol2 && <p>{u.bodyCol2}</p>}
              {u.bodyCol2After && <p className="mt-2">{u.bodyCol2After}</p>}
            </div>

            {/* Centered Teal Quote Circle */}
            {u.quoteText && (
              <div
                className="absolute left-1/2 -translate-x-1/2 w-[108px] h-[108px] rounded-full flex flex-col items-center justify-center text-center px-3.5 z-10 pointer-events-none"
                style={{ top: '34px', backgroundColor: teal, color: '#ffffff' }}
              >
                <p className="text-[9.2px] font-extrabold leading-[1.18] tracking-[-0.015em]">
                  {u.quoteText}
                </p>
                {u.quoteAuthor && (
                  <div className="mt-1.5 text-[5.8px] font-semibold italic opacity-95 leading-tight">
                    {u.quoteAuthor}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <Folio num={folio} color={ink} />
      </div>
    );
  }

  // 20. WIDE PHOTO + HEADLINE + DECK ("More or less" / "Inside brain")
  return (
    <div
      className="w-full h-full px-6 py-5 flex flex-col justify-between overflow-hidden select-none"
      style={rootStyle}
    >
      <div className="flex flex-col flex-1 min-h-0">
        <RunningHeader
          left={u.runningLeft}
          rightTitle={u.runningRightTitle}
          rightSub={u.runningRightSub}
          color={ink}
        />
        {u.imagePosition === 'bottom' && u.headline && (
          <h2
            className="font-extrabold tracking-[-0.04em] leading-none mt-4 mb-3"
            style={{ fontSize: '36px', color: ink }}
          >
            {u.headline}
          </h2>
        )}
        <div className="w-full flex-1 min-h-[55%] overflow-hidden bg-white/40 my-1.5 relative">
          {u.imageUrl && (
            <img
              src={u.imageUrl}
              alt={u.headline || 'Feature'}
              referrerPolicy="no-referrer"
              loading="eager"
              className="w-full h-full object-cover object-top pointer-events-none"
            />
          )}
        </div>
        {u.imagePosition !== 'bottom' && u.headline && (
          <h2
            className="font-extrabold tracking-[-0.04em] leading-none mt-3"
            style={{ fontSize: '34px', color: ink }}
          >
            {u.headline}
          </h2>
        )}
        {u.leadDeck && (
          <p className="mt-3 text-[8.4px] font-bold leading-[1.45] pb-1">
            {u.leadDeck}
          </p>
        )}
      </div>
      <Folio num={folio} color={ink} />
    </div>
  );
};
