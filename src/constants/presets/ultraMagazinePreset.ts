import { BookProject } from '../../types/flipbook';

// Bespoke watermark-free editorial plates generated for TheUltra Magazine
import ultraCoverBike from '../../assets/images/ultra_cover_beach_bike_1798741347363.webp';
import ultraBeachRun from '../../assets/images/ultra_beach_run_friends_1798741346595.webp';
import ultraHoneyTrap from '../../assets/images/ultra_honey_trap_couple_1798741346881.webp';
import ultraInstaselfie from '../../assets/images/ultra_instaselfie_friends_1798741347372.webp';
import ultraWriterStudio from '../../assets/images/ultra_writer_studio_1798741347094.webp';
import ultraBackCover from '../../assets/images/ultra_back_cover_portrait_1798741347975.webp';

// Clean watermark-free secondary studio & lifestyle plates
import neOakChair from '../../assets/images/ne_plate_oak_chair_1798597295528.webp';
import neTravertineTable from '../../assets/images/ne_plate_travertine_table_1798597294419.webp';
import neOpalLamp from '../../assets/images/ne_plate_opal_lamp_1798597295994.webp';
import neCeramicsShelf from '../../assets/images/ne_plate_ceramics_shelf_1798597296898.webp';
import amPositanoDawn from '../../assets/images/am_plate_positano_dawn_1798599731084.webp';
import amLemonPergola from '../../assets/images/am_plate_lemon_pergola_1798599730539.webp';
import amRavelloTerrace from '../../assets/images/am_plate_ravello_terrace_1798599729588.webp';
import amRivaYacht from '../../assets/images/am_plate_riva_yacht_1798599730082.webp';
import hcIvorySilhouette from '../../assets/images/hc_plate_ivory_silhouette_1798593957184.webp';
import hcAtelierHands from '../../assets/images/hc_plate_atelier_hands_1798593956232.webp';
import hcEveningBack from '../../assets/images/hc_plate_evening_back_1798593955352.webp';
import hvLiving from '../../assets/images/hv_plate_living_1798595875718.webp';
import hvPoolDeck from '../../assets/images/hv_plate_pool_deck_1798595875309.webp';
import hvCliffside from '../../assets/images/hv_plate_cliffside_1798595875521.webp';

const EDITORIAL_COL_A =
  'Start with proportion before color. Across every spread in this first issue, generous blush margins give bold geometric headlines room to breathe while photography carries the emotional pace. When a feature opens with quiet tension, readers naturally pause at the lead deck before settling into the two-column story below.';

const EDITORIAL_COL_B =
  'Each assignment was photographed on location in natural daylight using minimal reflectors and simple lenses. Rather than over-styling the frame, we kept textures tactile — sea salt on bicycle tires, linen jackets against white brick, and candid laughter caught between takes on the road out of town.';

const EDITORIAL_LONG_A =
  'By midsummer the notebook was filled with train tickets, café sketches, and half-finished headlines scribbled beside coastal highways. Great independent magazines feel like a conversation with someone who notices the details everyone else walks past — the exact angle of late afternoon light across a concrete pier, or the unexpected warmth of a vintage brass dial on a quiet morning desk.';

const EDITORIAL_LONG_B =
  'Designing a modern print issue means balancing structure with surprise. Rigid columns anchor long-form interviews and product sheets, while sudden bursts of teal framing, full-bleed portraits, and rosy magenta chapter openers keep the pacing alive from cover to cover. Every turn of the page introduces a fresh rhythm without ever breaking the visual family.';

const EDITORIAL_DENSE_C =
  'Out along the coastal road every stop turns into a spontaneous portrait session. Vintage luggage stacked across the trunk, tinted sunglasses catching the misty sea breeze, and unhurried afternoons far away from inbox alerts remind us why printed keepsakes matter more than ever.';

const EDITORIAL_DENSE_D =
  'Between shooting film rolls and sketching fresh page grids in seaside cafés, we discovered that tighter margins and bolder rules give soft blush stock unmistakable editorial authority. Contrast is never just about color — it is about rhythm, tension, and generous breathing room.';

export const THE_ULTRA_MAGAZINE_PROJECT: BookProject = {
  id: 'tpl-the-ultra-magazine',
  title: 'TheUltra Magazine — Issue 001',
  subtitle: 'Beach beauty · Battle for the sun / Festival season, style, travel & stuff',
  author: 'TheUltra Editorial Studio',
  edition: 'Edition 001 · Summer Issue',
  year: '2025',
  publisher: 'TheUltra Press',
  themeId: 'ultra-blush',
  soundEnabled: true,
  pageTurnSpeed: 'smooth',
  coverImageUrl: ultraCoverBike,
  pages: [
    // 0: FRONT COVER
    {
      id: 'ultra-p0-cover',
      template: 'cover-front',
      title: 'TheUltra',
      subtitle: 'Beach beauty · Battle for the sun/',
      headerTag: 'EDITION 001 – SUMMER ISSUE',
      footerNote: 'TheUltra Press',
      coverImageUrl: ultraCoverBike,
      imageUrl: ultraCoverBike,
      coverStyle: 'tpl-the-ultra-magazine',
      ultra: {
        layout: 'cover-front',
        brandName: 'TheUltra',
        edition: 'EDITION 001 – SUMMER ISSUE',
        imageUrl: ultraCoverBike,
        accentColor: '#119795',
        teasers: [
          'Festival season/',
          'New bloggers/',
          'Nights out/',
          'Nights in/',
          'Stuff/',
        ],
        headline: 'Beach beauty',
        subHeadline: 'Battle for the sun/',
      },
    },

    // 1: CONTENTS LEFT (Folio 2)
    {
      id: 'ultra-p1-contents-l',
      template: 'ultra-magazine',
      title: 'Contents',
      headerTag: 'New magazine',
      ultra: {
        layout: 'contents-grid',
        runningLeft: 'New magazine',
        runningRightTitle: 'Welcome',
        runningRightSub: 'The contents',
        headline: 'Contents',
        folioNumber: '2',
        cards: [
          {
            id: 'toc-1',
            imageUrl: ultraWriterStudio,
            title: 'New threads new',
            pageRef: 'p6',
            targetPage: 5,
            description: 'Sharp silhouettes, linen tailoring and candid studio portraits for the new season.',
          },
          {
            id: 'toc-2',
            imageUrl: neCeramicsShelf,
            title: 'Working lunch',
            pageRef: 'p10',
            targetPage: 9,
            description: 'Inside independent creative studios where ideas move from sketchpad to launch.',
          },
          {
            id: 'toc-3',
            imageUrl: ultraBeachRun,
            title: 'A long walk of love',
            pageRef: 'p8',
            targetPage: 7,
            description: 'Sunset runs along the shoreline, open horizons and stories worth keeping.',
          },
          {
            id: 'toc-4',
            imageUrl: ultraHoneyTrap,
            title: 'The honey trap',
            pageRef: 'p20',
            targetPage: 19,
            description: 'Road-trip portraits, vintage luggage and a playful holiday story.',
          },
        ],
      },
    },

    // 2: CONTENTS RIGHT (Folio 3)
    {
      id: 'ultra-p2-contents-r',
      template: 'ultra-magazine',
      title: 'Contents Continued',
      headerTag: 'Welcome',
      ultra: {
        layout: 'contents-grid',
        runningLeft: 'New magazine',
        runningRightTitle: 'Welcome',
        runningRightSub: 'Issue 001 guide',
        headline: '',
        folioNumber: '3',
        cards: [
          {
            id: 'toc-5',
            imageUrl: hcAtelierHands,
            title: 'Studio craft',
            pageRef: 'p11',
            targetPage: 10,
            description: 'Behind the curtain with designers, makers and voices shaping independent print.',
          },
          {
            id: 'toc-6',
            imageUrl: neOakChair,
            title: 'Stuff we love',
            pageRef: 'p15',
            targetPage: 14,
            description: 'Sculpted oak chairs, travertine plinths, opal lamps and quiet home essentials.',
          },
          {
            id: 'toc-7',
            imageUrl: amPositanoDawn,
            title: 'After Vegas',
            pageRef: 'p18',
            targetPage: 17,
            description: 'A bold magenta dispatch on coastal detours, late nights and unfiltered laughter.',
          },
          {
            id: 'toc-8',
            imageUrl: ultraInstaselfie,
            title: 'Instaselfie & memories',
            pageRef: 'p22',
            targetPage: 21,
            description: 'Selfie framing, teal quote circles and a 3×2 scrapbook saved in pictures.',
          },
        ],
      },
    },

    // 3: TEAL FRAME STATEMENT (Folio 4)
    {
      id: 'ultra-p3-teal-frame',
      template: 'ultra-magazine',
      title: 'Ultra Magazine Statement',
      ultra: {
        layout: 'teal-frame',
        runningLeft: 'New magazine',
        accentColor: '#119795',
        headlineLines: [
          'ULTRA',
          'MAGAZINE',
          'MAKES',
          'YOU',
          'BETTER',
          'LOOKING',
        ],
        leadDeck:
          'Curated photography, sharp editorial layouts and fresh stories crafted to stand out across print and interactive digital screens.',
        folioNumber: '4',
      },
    },

    // 4: PORTRAIT INTRO "You made it" (Folio 5)
    {
      id: 'ultra-p4-you-made-it',
      template: 'ultra-magazine',
      title: 'You made it',
      ultra: {
        layout: 'portrait-intro',
        imageUrl: hcIvorySilhouette,
        imageUrl2: neOpalLamp,
        leadDeck:
          'Welcome to the inaugural edition of TheUltra — an independent visual journal celebrating bright coastal days, fearless typography and modern craft.',
        headline: 'You made it',
        bodyCol1: EDITORIAL_COL_A + ' ' + EDITORIAL_COL_B,
        folioNumber: '5',
      },
    },

    // 5: "What's inside the jacket Jack?" (Folio 6)
    {
      id: 'ultra-p5-jacket',
      template: 'ultra-magazine',
      title: "What's inside the jacket Jack?",
      ultra: {
        layout: 'headline-deck-2col',
        runningLeft: 'New magazine',
        runningRightTitle: 'Fashion',
        runningRightSub: 'Mens threads',
        headline: "What’s inside\nthe jacket Jack?",
        leadDeck:
          'Inside the clean layers, soft wool textures and everyday tailoring that move effortlessly from morning coffee to late studio sessions.',
        subHeadline: 'New threads new man',
        bodyCol1: EDITORIAL_LONG_A,
        bodyCol2: EDITORIAL_LONG_B,
        folioNumber: '6',
      },
    },

    // 6: FULL BLEED WRITER (Folio 7)
    {
      id: 'ultra-p6-writer',
      template: 'ultra-magazine',
      title: 'Caption Kicker',
      ultra: {
        layout: 'full-photo',
        imageUrl: ultraWriterStudio,
        kicker: 'Caption kicker',
        kickerSub: 'Mens threads · Caught between notes in natural morning studio light.',
        folioNumber: '7',
      },
    },

    // 7: "Remember that last summer" (Folio 8)
    {
      id: 'ultra-p7-summer',
      template: 'ultra-magazine',
      title: 'Remember that last summer',
      ultra: {
        layout: 'photo-top-headline',
        runningLeft: 'New magazine',
        runningRightTitle: 'Coffee clubs',
        runningRightSub: 'Drinking out',
        imageUrl: ultraBeachRun,
        headline: 'Remember that\nlast summer',
        leadDeck:
          'Five friends chasing golden tide lines before dusk, trading city schedules for salt air, warm sand and one unforgettable coastal weekend.',
        folioNumber: '8',
      },
    },

    // 8: DOUBLE-RULED QUOTE + 2-COL INLINE SUBHEADS (Folio 9)
    {
      id: 'ultra-p8-memories',
      template: 'ultra-magazine',
      title: 'Memories for life',
      ultra: {
        layout: 'quote-2col-subheads',
        quoteText:
          'The best summers are never planned on spreadsheets — they happen barefoot between the shoreline and the last light of day.',
        quoteAuthor: 'By Chris Burkill – graphic designer',
        bodyCol1: EDITORIAL_LONG_A + ' ' + EDITORIAL_COL_A,
        subhead1: 'Memories for life',
        bodyCol1After: EDITORIAL_DENSE_C + ' ' + EDITORIAL_COL_B + ' ' + EDITORIAL_DENSE_D,
        bodyCol2: EDITORIAL_LONG_B + ' ' + EDITORIAL_DENSE_C,
        subhead2: 'Friends forever',
        bodyCol2After: EDITORIAL_COL_B + ' ' + EDITORIAL_LONG_A + ' ' + EDITORIAL_DENSE_D,
        folioNumber: '9',
      },
    },

    // 9: "Inside my business" (Folio 10)
    {
      id: 'ultra-p9-business',
      template: 'ultra-magazine',
      title: 'Inside my business',
      ultra: {
        layout: 'split-top-headline',
        runningLeft: 'New magazine',
        runningRightTitle: 'Big business',
        runningRightSub: 'Independent studios',
        headline: 'Inside my\nbusiness',
        imageUrl: hvLiving,
        imagePosition: 'right',
        leadDeck:
          'How a small team built a playful, recognizable editorial brand by keeping every spread personal, honest and visually unmistakable.',
        folioNumber: '10',
      },
    },

    // 10: ARTICLE + TOP-RIGHT PHOTO + QUOTE (Folio 11)
    {
      id: 'ultra-p10-business-cont',
      template: 'ultra-magazine',
      title: 'Studio Voices',
      ultra: {
        layout: 'article-photo-quote',
        imageUrl: hcAtelierHands,
        bodyCol1: EDITORIAL_LONG_A,
        bodyCol2: EDITORIAL_COL_B,
        quoteText:
          '“Stay curious, publish boldly and let generous whitespace carry the heaviest headlines.”',
        quoteAuthor: 'Editorial note · Issue 001',
        leadDeck: EDITORIAL_COL_A,
        folioNumber: '11',
      },
    },

    // 11: "Together forever / We will never be apart" (Folio 12)
    {
      id: 'ultra-p11-together',
      template: 'ultra-magazine',
      title: 'Together forever',
      ultra: {
        layout: 'split-top-headline',
        runningLeft: 'New magazine',
        runningRightTitle: 'Big business',
        runningRightSub: 'Modern portraits',
        imageUrl: hcEveningBack,
        imagePosition: 'left',
        headline: 'Together\nforever',
        subHeadline: 'We will\nnever be\napart',
        leadDeck:
          'Timeless silhouettes paired with calm blush paper stock prove restraint and contrast remain the strongest tools in visual storytelling.',
        folioNumber: '12',
      },
    },

    // 12: "World travel" (Folio 13)
    {
      id: 'ultra-p12-travel',
      template: 'ultra-magazine',
      title: 'World travel',
      ultra: {
        layout: 'world-travel',
        runningLeft: 'New magazine',
        runningRightTitle: 'Big business',
        runningRightSub: 'Holiday blues',
        imageUrl: amRavelloTerrace,
        headline: 'World travel',
        leadDeck:
          'Early departures, light carry-on packs and coastal bike rides that remind you how little you truly need on the road.',
        showArrow: true,
        folioNumber: '13',
      },
    },

    // 13: FULL-BLEED BEACH BIKE (Folio 14)
    {
      id: 'ultra-p13-bike-full',
      template: 'ultra-magazine',
      title: 'Beach Bicycle Plate',
      ultra: {
        layout: 'full-photo',
        imageUrl: ultraCoverBike,
        folioNumber: '14',
      },
    },

    // 14: "Stuff" PRODUCT CATALOG (Folio 15)
    {
      id: 'ultra-p14-stuff',
      template: 'ultra-magazine',
      title: 'Stuff',
      ultra: {
        layout: 'products-grid',
        runningLeft: 'New magazine',
        headline: 'Stuff',
        folioNumber: '15',
        cards: [
          {
            id: 'prod-chair',
            imageUrl: neOakChair,
            title: 'Nordic oak chair',
            description: 'Sculpted solid white oak lounge frame with natural woven seat.',
            retailer: 'Nordic Living',
            webLink: 'www.theultramag.com/stuff',
            price: '£245',
          },
          {
            id: 'prod-table',
            imageUrl: neTravertineTable,
            title: 'Travertine side table',
            description: 'Architectural honed stone plinth milled with crisp matte edges.',
            retailer: 'Nordic Living',
            webLink: 'www.theultramag.com/stuff',
            price: '£189',
          },
          {
            id: 'prod-lamp',
            imageUrl: neOpalLamp,
            title: 'Opal glass lamp',
            description: 'Warm diffused sphere perched atop brushed brass studio hardware.',
            retailer: 'Studio Light',
            webLink: 'www.theultramag.com/stuff',
            price: '£112',
          },
          {
            id: 'prod-ceramics',
            imageUrl: neCeramicsShelf,
            title: 'Stoneware vessel set',
            description: 'Hand-thrown matte ceramic bowls and carafes in quiet chalk tones.',
            retailer: 'Clay & Form',
            webLink: 'www.theultramag.com/stuff',
            price: '£68',
          },
        ],
      },
    },

    // 15: STACKED PHOTOS ("The beach" visual — Folio 16)
    {
      id: 'ultra-p15-beach-photos',
      template: 'ultra-magazine',
      title: 'Beach Scenes',
      ultra: {
        layout: 'stacked-photos',
        runningLeft: 'New magazine',
        runningRightTitle: 'Coffee clubs',
        runningRightSub: 'Drinking out',
        imageUrl: amPositanoDawn,
        imageUrl2: amLemonPergola,
        folioNumber: '16',
      },
    },

    // 16: BAR + "The beach" (Folio 17)
    {
      id: 'ultra-p16-the-beach',
      template: 'ultra-magazine',
      title: 'The beach',
      ultra: {
        layout: 'bar-headline-col',
        showTopBar: true,
        headline: 'The beach',
        leadDeck:
          'From baggage claim carousel seven straight to a striped terrace overlooking the sea — slow mornings done properly.',
        bodyCol1: EDITORIAL_LONG_A,
        bodyCol2: EDITORIAL_COL_B,
        folioNumber: '17',
      },
    },

    // 17: MAGENTA SPLASH "Before and after Vegas" (Folio 18)
    {
      id: 'ultra-p17-vegas',
      template: 'ultra-magazine',
      title: 'Before and after Vegas',
      ultra: {
        layout: 'magenta-splash',
        bgColor: '#cf4d7d',
        runningLeft: 'New magazine',
        runningRightTitle: 'Lifestyles',
        runningRightSub: 'Stag nights in the US',
        headline: 'Before and\nafter Vegas',
        leadDeck:
          'Bright neon signs, improvised road detours and the morning-after expressions nobody expects to make it into print.',
        imageUrl: amRivaYacht,
        folioNumber: '18',
      },
    },

    // 18: CIRCLE FEATURE "A night to remember and to forget" (Folio 19)
    {
      id: 'ultra-p18-night-out',
      template: 'ultra-magazine',
      title: 'A night to remember and to forget',
      ultra: {
        layout: 'circle-feature',
        runningLeft: 'New magazine',
        runningRightTitle: 'Lifestyles',
        runningRightSub: 'Taking you on a night out',
        imageUrl: hvPoolDeck,
        accentColor: '#119795',
        headline: 'A night to remember and to forget',
        leadDeck:
          'Playful circular framing breaks the rectangular grid and spotlights the candid stories behind the evening’s best laughs.',
        folioNumber: '19',
      },
    },

    // 19: THE HONEY TRAP LEFT — FRAMED PORTRAIT (Folio 20)
    {
      id: 'ultra-p19-honey-left',
      template: 'ultra-magazine',
      title: 'Stag nights in the US',
      ultra: {
        layout: 'framed-full-photo',
        runningLeft: 'New magazine',
        runningRightTitle: 'Lifestyles',
        runningRightSub: 'Stag nights in the US',
        imageUrl: ultraHoneyTrap,
        folioNumber: '20',
      },
    },

    // 20: THE HONEY TRAP RIGHT — QUOTE + HEADLINE + PHOTO + 2-COL BODY (Folio 21)
    {
      id: 'ultra-p20-honey-right',
      template: 'ultra-magazine',
      title: 'The honey trap starts with a holiday',
      ultra: {
        layout: 'quote-headline-photo-2col',
        showTopBar: true,
        quoteText:
          'Pack light, skip the motorway and let the coastline decide where the story stops for espresso.',
        quoteAuthor: 'By Chris Burkill – graphic designer',
        headline: 'The honey trap starts\nwith a holiday',
        imageUrl: amRavelloTerrace,
        bodyCol1: EDITORIAL_LONG_A + ' ' + EDITORIAL_DENSE_C,
        bodyCol1After: EDITORIAL_COL_A + ' ' + EDITORIAL_COL_B,
        bodyCol2: EDITORIAL_LONG_B + ' ' + EDITORIAL_DENSE_D,
        bodyCol2After: EDITORIAL_DENSE_C + ' ' + EDITORIAL_COL_A,
        folioNumber: '21',
      },
    },

    // 21: INSTASELFIE LEFT — FULL-BLEED SELFIE PHOTO (Folio 22)
    {
      id: 'ultra-p21-selfie-left',
      template: 'ultra-magazine',
      title: 'Instaselfie Photo',
      ultra: {
        layout: 'full-photo',
        runningLeft: 'New magazine',
        runningRightTitle: 'Staying in Vegas',
        runningRightSub: 'Your face on a photo — captured handheld on a sunny terrace.',
        imageUrl: ultraInstaselfie,
        folioNumber: '22',
      },
    },

    // 22: INSTASELFIE RIGHT — CENTERED HERO + TEAL CIRCLE QUOTE WRAP (Folio 23)
    {
      id: 'ultra-p22-selfie-right',
      template: 'ultra-magazine',
      title: 'Instaselfie',
      ultra: {
        layout: 'centered-circle-quote-2col',
        showTopBar: true,
        kicker: 'Your face on a photo',
        headline: 'Instaselfie',
        leadDeck:
          'Captured at arm’s length between sunlit streets and laughter, every candid front-camera frame turns an ordinary afternoon into an instant keepsake.',
        accentColor: '#119795',
        quoteText: 'Every candid frame keeps a story alive',
        quoteAuthor: 'By Chris Burkill – graphic designer',
        bodyCol1: EDITORIAL_LONG_A + ' ' + EDITORIAL_COL_B,
        bodyCol1After: EDITORIAL_DENSE_C + ' ' + EDITORIAL_DENSE_D,
        bodyCol2: EDITORIAL_LONG_B + ' ' + EDITORIAL_COL_A,
        bodyCol2After: EDITORIAL_DENSE_D + ' ' + EDITORIAL_COL_B,
        folioNumber: '23',
      },
    },

    // 23: 3x2 PHOTO MOSAIC (Folio 24)
    {
      id: 'ultra-p23-mosaic',
      template: 'ultra-magazine',
      title: 'A life saved in pictures',
      ultra: {
        layout: 'photo-mosaic',
        runningLeft: 'New magazine',
        runningRightTitle: 'Selfie',
        runningRightSub: 'Taking a photo of your face',
        mosaicImages: [
          ultraCoverBike,
          ultraBeachRun,
          ultraHoneyTrap,
          ultraInstaselfie,
          amRivaYacht,
          ultraBackCover,
        ],
        folioNumber: '24',
      },
    },

    // 24: WIDE PHOTO + "More or less" (Folio 25)
    {
      id: 'ultra-p24-more-or-less',
      template: 'ultra-magazine',
      title: 'More or less',
      ultra: {
        layout: 'wide-photo-headline',
        runningLeft: 'New magazine',
        runningRightTitle: 'Big business',
        runningRightSub: 'Closing portrait',
        imageUrl: hvCliffside,
        imagePosition: 'top',
        headline: 'More or less',
        leadDeck:
          'Sometimes one calm horizon says everything a twenty-page manifesto tries to explain. Until Issue 002 — keep turning pages.',
        folioNumber: '25',
      },
    },

    // 25: BACK COVER
    {
      id: 'ultra-p23-back',
      template: 'cover-back',
      title: 'TheUltra',
      subtitle: 'Edition 001 – Summer Issue',
      isbn: '978-1-9084-0015',
      publisherName: 'TheUltra Press',
      coverImageUrl: ultraBackCover,
      imageUrl: ultraBackCover,
      ultra: {
        layout: 'cover-back',
        brandName: 'TheUltra',
        edition: 'EDITION 001 – SUMMER ISSUE',
        imageUrl: ultraBackCover,
        runningLeft: 'TheUltra Press · Issue 001',
        quoteText:
          'Beach beauty, festival season, nights out, travel notes and design essentials — crafted in blush, teal and crisp editorial type.',
      },
    },
  ],
};
