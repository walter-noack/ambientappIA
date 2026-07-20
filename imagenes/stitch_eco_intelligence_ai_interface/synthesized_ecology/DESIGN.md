---
name: Synthesized Ecology
colors:
  surface: '#fff8f4'
  surface-dim: '#e0d9d3'
  surface-bright: '#fff8f4'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#faf2ec'
  surface-container: '#f4ece7'
  surface-container-high: '#eee7e1'
  surface-container-highest: '#e9e1db'
  on-surface: '#1e1b18'
  on-surface-variant: '#3f4944'
  inverse-surface: '#33302c'
  inverse-on-surface: '#f7efe9'
  outline: '#6f7973'
  outline-variant: '#bec9c2'
  surface-tint: '#1b6b51'
  primary: '#004532'
  on-primary: '#ffffff'
  primary-container: '#065f46'
  on-primary-container: '#8bd6b7'
  inverse-primary: '#8bd6b6'
  secondary: '#006d3e'
  on-secondary: '#ffffff'
  secondary-container: '#8cf5b2'
  on-secondary-container: '#007241'
  tertiary: '#3a3c3c'
  on-tertiary: '#ffffff'
  tertiary-container: '#515353'
  on-tertiary-container: '#c6c7c6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#a6f2d1'
  primary-fixed-dim: '#8bd6b6'
  on-primary-fixed: '#002116'
  on-primary-fixed-variant: '#00513b'
  secondary-fixed: '#8ff8b4'
  secondary-fixed-dim: '#73db9a'
  on-secondary-fixed: '#00210f'
  on-secondary-fixed-variant: '#00522d'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c7c6'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#fff8f4'
  on-background: '#1e1b18'
  surface-variant: '#e9e1db'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
  code-sm:
    fontFamily: Geist
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
---

## Brand & Style

This design system blends environmental consciousness with high-performance artificial intelligence. The brand personality is "Enlightened, Technical, and Nuturing"—positioning the AI not as a cold machine, but as a symbiotic steward of nature. 

The visual style is a hybrid of **Minimalism** and **Glassmorphism**. It utilizes expansive white space and precise typography to convey clarity, while translucent, blurred layers suggest the ephemeral, lightweight nature of digital intelligence. The emotional response should be one of calm confidence, reassuring users that complex technology can exist in harmony with the natural world.

## Colors

The palette is rooted in a "Deep Forest" primary green (#065F46) for authority and stability, paired with a vibrant "Living Sage" (#86EFAC) to represent growth and active AI states. 

- **Primary:** Used for core branding, primary actions, and deep structural elements.
- **Secondary:** Used for "Active Intelligence" indicators, accents, and success states.
- **Neutrals:** Soft taupes and warm greys replace harsh blacks to maintain an organic, earthy feel.
- **Backgrounds:** A clean white base is used for the primary canvas, while subtle sage tints define secondary containers.

## Typography

Inter is the sole typeface for this design system to ensure maximum utility and a systematic, clean appearance. 

- **Headlines:** Use tighter letter spacing and heavier weights to create a strong visual anchor.
- **Body Text:** Generous line heights are required to ensure readability against glassmorphic backgrounds.
- **Code:** While the system uses Inter for UI, Geist is specified for technical code blocks to provide a distinct, developer-friendly "machine" layer within the organic aesthetic.

## Layout & Spacing

The design system utilizes a **Fluid Grid** model based on an 8px base unit. 

- **Desktop:** 12-column grid with 24px gutters. Content is centered with a maximum width of 1280px to prevent excessive line lengths.
- **Tablet:** 8-column grid with 20px gutters.
- **Mobile:** 4-column grid with 16px margins.
- **Rhythm:** Spacing should be used to create clear groupings. Use larger 64px+ vertical gaps between major sections to emphasize the "Minimalist" brand pillar and give the content room to breathe.

## Elevation & Depth

Hierarchy is established through **Glassmorphism** and subtle tonal layering. 

- **Surface Level 0:** The white/neutral background.
- **Surface Level 1 (Containers):** Semi-transparent white (opacity 70-80%) with a 12px backdrop blur. This level uses a very thin (1px) inner stroke in a light sage color to define edges without heavy shadows.
- **Surface Level 2 (Floating/Active):** Reserved for modals and dropdowns. These use a more opaque background and a soft, diffused "Ambient Shadow" tinted with the primary green (e.g., #065F46 at 8% opacity) to suggest a natural leaf-shadow effect.

## Shapes

The shape language is purposefully organic. A base roundedness of **16px (1rem)** is the standard for most components.

- **Standard Buttons & Inputs:** 16px radius.
- **Cards & Major Containers:** 24px (1.5rem) radius.
- **Action Pills:** Fully rounded (pill-shaped) for high-relevance interactions like AI prompts or status chips.

## Components

### Buttons
Primary buttons use the Deep Forest green with white text. Secondary buttons use a Sage tint with a 1px border. All buttons should have a subtle "glow" transition on hover, utilizing a secondary green shadow.

### AI Intelligence States
Elements representing "Active AI" (loading, processing, or generating) must use a pulsing linear gradient moving from Emerald to Sage. This transition should be smooth and rhythmic, mimicking a breath.

### Cards
Cards must utilize the glassmorphic style. Backgrounds are `#FFFFFFCC` with a `20px` backdrop blur. Content should be high-contrast (Warm Grey text) to meet accessibility standards against the translucent background.

### Input Fields
Inputs are large (48px height) with a 16px radius. The focus state replaces the border with a 2px Sage stroke and a subtle green outer glow.

### Code Blocks
To distinguish technical data from the organic UI, code blocks always use a **Dark Mode** aesthetic regardless of the system theme. Use a deep charcoal background (#1C1917) with Sage-tinted syntax highlighting.

### Nature Icons
Icons should be thin-stroke (1.5pt) and feature rounded terminals. Use nature metaphors: a leaf for "optimization," a globe for "network," and a pulse-wave for "intelligence."