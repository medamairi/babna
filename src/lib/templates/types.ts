import type { EventTypeKey, VerseChoice } from "@/lib/content/schemas";

/** Catalogue groups of the light library v4. */
export type ThemeKey = "mariage" | "fiancailles" | "fetes" | "entreprise";

export interface Palette {
  name: string;
  light: string;
  sky: string;
  mid: string;
  deep: string;
  accent: string;
  ink: string;
}

/** One botanical cut-out placed on the page (px on a 390 px wide phone; negative = bleeds off the edge). */
export interface FloraPiece {
  /** File in public/signature/flora, without extension. */
  src: string;
  w: number;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  /** Rotation in degrees (plates are drawn stem down). */
  rot: number;
  /** Seconds of one gentle sway (0 = still). */
  sway?: number;
  /** CSS filter, for leaves that print too dark. */
  filter?: string;
  /** Mirror the piece (a left-edge cut-out reused on the right). */
  flip?: boolean;
}

/**
 * "Signature" collection (Dec 2026): few templates at stationery level. Ivory cotton paper, real botanical
 * watercolours (public domain), a gatefold card closed by a satin ribbon and a wax seal, Quran verse,
 * families side by side, calligraphy names in gold foil.
 */
/** Colours of one extra palette of a Signature template (palette 2, 3...): replaces the template's own. */
export interface SignatureVariant {
  paper: string;
  ink: string;
  inkSoft: string;
  gold: [string, string, string];
  ribbon: string;
  ribbonEdge: string;
  seal: SignatureStyle["seal"];
  sealInk: string;
  heart?: string;
  petals?: string[];
}

/**
 * The frame drawn around the calendar (Mohamed, Dec 9: "customize the edges of the calendar depending on the
 * template", after ChungDoi's Qasr gold cartouche with flowers in its corners). `flora` sits on the frame itself.
 */
export interface CalendarFrame {
  kind: "cartouche" | "arch" | "round" | "deco" | "harqus";
  flora?: FloraPiece[];
}

export interface SignatureStyle {
  /** Palace door shown without its satin ribbon and bow. */
  bareDoor?: boolean;
  /** Palace templates whose film ends on plain light: no faded hall behind the hero. */
  noHallHero?: boolean;
  /** The last frame of the opening film stays behind the hero, softly blurred, with the hero text on a frosted
   *  panel over it, so the page continues the scene (Far7a's pages, Dec 10 2026). */
  hallSoft?: boolean;
  /** Reveal screen (Dec 11 2026, after Far7a's pages): the first screen after the opening is the theme's scene
   *  full bleed with an arched card holding the icon, the invitation line, the names large and the date; the
   *  verse follows below. `bg` is an image path (none: the template's own flowers frame the card), `pos` its
   *  background-position, `tone` the card (light ivory or dark). */
  reveal?: {
    bg?: string;
    pos?: string;
    card?: "light" | "dark";
    /** A scene drawn in gold line behind the card (RevealArt). */
    art?: "door" | "harqus";
    /** Strength of the template's watercolour scene behind the card (default: its faint page opacity). */
    sceneOpacity?: number;
  };
  /** Small gold line icon above the invitation text that names the theme. */
  emblem?:
    | "rose"
    | "rings"
    | "blossom"
    | "heart"
    | "star8"
    | "crown"
    | "key"
    | "cage"
    | "fish"
    | "moon"
    | "door"
    | "gem"
    | "book";
  /** Metal of the scratch-to-reveal foil (dark, mid, light), when it should not be the template's gold. */
  foil?: [string, string, string];
  /** Frame around the month grid; none = the plain grid. */
  calFrame?: CalendarFrame;
  paper: string;
  ink: string;
  inkSoft: string;
  /** Gold foil gradient: dark, mid, light. */
  gold: [string, string, string];
  ribbon: string;
  ribbonEdge: string;
  /** Wax seal render in public/signature (seal-<name>.webp). */
  seal: string;
  /** Initials colour pressed into the wax. */
  sealInk: string;
  /** Verse shown when the host has not chosen. */
  verse: VerseChoice;
  /** Dress-code swatches suggested with the template. */
  swatches: string[];
  /** Arabic display font for names and titles, Latin script font for names. */
  fonts: {
    arDisplay: string;
    frDisplay: string;
    arWeight?: number;
    scaleAr?: number;
    scaleFr?: number;
    /** Arabic face with tall ascenders (Nastaliq): titles get more line height. */
    tallAr?: boolean;
    /** Reading faces, when the template does not use Amiri / Cormorant Garamond (professional events). */
    arText?: string;
    frText?: string;
    /** Names and titles in spaced capitals instead of a script (professional events). */
    upper?: boolean;
  };
  /**
   * The page is an old book page (Hikayetna, Dec 10): aged parchment with darker, foxed edges, like a leaf of an
   * old book; with candles burning at the edges of the hero, the calendar and the closing.
   */
  aged?: boolean;
  candles?: boolean;
  /** Dark paper (emerald, bordeaux, navy) with ivory ink; light by default. */
  tone?: "light" | "dark";
  /**
   * Theme scene painted in watercolour (public/signature/flora/<name>.webp), faded behind the names, as
   * ChungDoi's themed models do: the place tells the theme (Sidi Bou Saïd, desert, island...).
   */
  scene?: string;
  /**
   * The couple in watercolour (flora name), standing at the top of the invitation like ChungDoi's Qasr models:
   * seen from behind, so no face is shown (Sahara: jebba and kaftan, design/signature/_generator/couple.py).
   */
  couple?: string;
  /** Extra colour palettes; variants[0] is palette 2 (palette 1 is the style itself). */
  variants?: { name: string; colours: SignatureVariant }[];
  /** Wide watercolour panorama (flora name) that separates the hero from the rest and closes the page. */
  strip?: string;
  /** The panorama stays faint in the background, behind the next section, instead of a full-colour band. */
  stripSoft?: boolean;
  /** Petals that burst out when the card opens (ChungDoi-style); off for professional templates. */
  petals?: string[];
  /** Shape of that burst, themed like Far7a's per-model confetti: petals (default), cut gems with a glint, or
   *  slow golden dust motes (old book). The colours come from `petals`. */
  burst?: "petals" | "gems" | "dust";
  /** Gold arch drawn around the names, as on a framed stationery card. */
  arch?: boolean;
  /** Opening: gatefold card with ribbon (default) or an envelope whose flap is sealed. */
  gate?:
    | "gatefold"
    | "envelope"
    | "door"
    | "badge"
    | "slide"
    | "palace"
    | "portal"
    | "curtain"
    | "veil"
    | "bloom"
    | "trace"
    | "sendouk"
    | "book"
    | "film"
    | "none";
  /** Tap hint of the "film" gate (a Blender opening film in `palace`): the ring box, a room to enter, a window. */
  filmHint?: "box" | "enter" | "window";
  /** Rendered entrance (public/signature/<folder>/hall, door-l, door-r, frame .webp) for the palace gate. */
  palace?: string;
  /**
   * Themed door for the portal gate (Dec 8 2026, after inviti.tn): folder of public/signature/portal/<theme>
   * holding facade.webp (wall, doorway transparent), door-l.webp, door-r.webp (the leaves, full frame) and
   * view.webp (the place seen through the door, also the hero's background).
   */
  portal?: string;
  /** Portal opening where light floods through the doorway, then the place clears while the camera moves on (Sidi Bou, Dec 12). The folder also holds front.webp (flowers over the leaves). */
  portalLight?: boolean;
  /** gate "door": the door modelled in Blender instead of CSS, a folder of full-frame stills (facade, door-l,
   * door-r; the doorway at the place given by the gate's --door-* variables). The satin ribbon and bow stay CSS. */
  doorArt?: string;
  /** Section ornaments: the default gold flourish, or a band of harqus (henna line patterns) that draws itself. */
  ornament?: "flourish" | "harqus";
  /** Art-deco gold corners (pro events). */
  deco?: boolean;
  /** Gold foil confetti on the cover and the hero (birthdays). */
  confetti?: boolean;
  /** Calendar heart colour. */
  heart?: string;
  flora: {
    coverLeft: FloraPiece[];
    coverRight: FloraPiece[];
    heroTop: FloraPiece[];
    heroBottom: FloraPiece[];
    calendar: FloraPiece[];
    programme: FloraPiece[];
    dress: FloraPiece[];
    closing: FloraPiece[];
  };
}

export interface TemplateDefinition {
  code: string;
  slug: string;
  name: string;
  theme: ThemeKey;
  launch: boolean;
  /** Always false since v4: every template is light and eye-friendly. */
  dark: boolean;
  /** Scene function in the design library (also the animated SVG in public/templates). */
  scene: string;
  /** Occasion the design was made for (wedding, kteb, khotba, henna, week, birthday, party, baby, conference, gala). */
  event: string;
  fonts: { latin: string; arabic: string };
  /** Event types the editor can use it for today. Empty = coming soon (corporate). */
  eventTypes: EventTypeKey[];
  idea: string;
  opening: string;
  fit: string;
  sort: number;
  /** Palette indexes (0-based) that have an HQ illustration in public/templates-hq. */
  hq: number[];
  palettes: Palette[];
  /** Page layout: the "Cinéma" story (default) or the Signature stationery layout. */
  /** Hidden from the catalogue and the editor; kept so existing invitations still render. */
  retired?: boolean;
  layout?: "story" | "signature";
  signature?: SignatureStyle;
}
