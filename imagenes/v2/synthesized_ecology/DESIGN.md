---
name: Synthesized Ecology
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#4c444f'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#7e7480'
  outline-variant: '#cfc3d0'
  surface-tint: '#7a4a95'
  primary: '#34014f'
  on-primary: '#ffffff'
  primary-container: '#4b1d66'
  on-primary-container: '#bb88d7'
  inverse-primary: '#e6b4ff'
  secondary: '#2b6954'
  on-secondary: '#ffffff'
  secondary-container: '#adedd3'
  on-secondary-container: '#306d58'
  tertiary: '#002416'
  on-tertiary: '#ffffff'
  tertiary-container: '#003c27'
  on-tertiary-container: '#00b27b'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#f5d9ff'
  primary-fixed-dim: '#e6b4ff'
  on-primary-fixed: '#30004a'
  on-primary-fixed-variant: '#60327b'
  secondary-fixed: '#b0f0d6'
  secondary-fixed-dim: '#95d3ba'
  on-secondary-fixed: '#002117'
  on-secondary-fixed-variant: '#0b513d'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  display:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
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
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 48px
  xl: 80px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 64px
---

## Brand & Style

This design system embodies a **Tech-Nature** aesthetic, harmonizing biological organicism with digital precision. The brand personality is sophisticated, reliable, and forward-thinking, targeting professional sectors where technology meets environmental stewardship.

The visual style is **Corporate / Modern** with a focus on high-clarity information density. It utilizes structured layouts and subtle organic depth to evoke a sense of "digital growth." The emotional response should be one of calm confidence—feeling as much like a high-end research facility as a modern software suite.

## Colors

The palette is anchored by the deep purple derived from the brand mark, serving as the primary accent for high-priority actions and leadership moments.

- **Primary (Purple):** Used for primary buttons, active navigation states, and key data highlights.
- **Secondary (Forest Green):** A deep, professional green used for structural branding elements, headers, and footer backgrounds to ground the UI.
- **Tertiary (Emerald & Sage):** Emerald is used for success states and growth indicators; Sage is utilized for subtle background washes and secondary container fills.
- **Neutral:** A spectrum of soft, cool greys and off-whites ensure the interface remains breathable and high-contrast, facilitating professional readability.

## Typography

The typography system utilizes **Inter** exclusively to maintain a utilitarian, systematic feel. It relies on tight tracking in larger headlines to feel "engineered," while maintaining generous line heights in body copy for maximum legibility.

- **Headlines:** Use semi-bold or bold weights in Forest Green or Deep Purple to establish clear hierarchy.
- **Body:** Standardized at 16px for optimal reading, utilizing a dark slate grey rather than pure black to reduce eye strain.
- **Labels:** Used for metadata and small UI details, often in all-caps with slight letter spacing for the smallest sizes to ensure clarity on high-density dashboards.

## Layout & Spacing

The layout follows a **Fluid Grid** model based on an 8px square rhythm.

- **Desktop:** A 12-column grid with 24px gutters. Content is typically contained within a maximum width of 1440px, but backgrounds extend to the edge.
- **Tablet:** 8-column grid with 24px gutters.
- **Mobile:** 4-column grid with 16px gutters and 16px side margins.

Vertical rhythm is strictly enforced using the 8px base unit. Components should favor internal padding of 12px (sm) or 16px (base*2) to balance density with approachability.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and extremely subtle **Ambient Shadows**.

- **Surface 0 (Background):** Neutral Grey-50 (#F9FAFB).
- **Surface 1 (Cards/Containers):** Pure White (#FFFFFF) with a soft, 4% opacity shadow tinted with the Primary Purple to create a "lifted" effect.
- **Surface 2 (Floating/Modals):** Pure White with a more pronounced, diffused shadow (12% opacity) and a thin 1px border in Sage-100 to define the edge against the background.

Avoid heavy black shadows; depth should feel atmospheric and clean.

## Shapes

The shape language is defined by **Rounded (0.5rem)** corners. This specific radius provides a "technological" feel that isn't as harsh as sharp corners, yet remains more professional and structured than pill-shaped aesthetics.

- **Buttons & Inputs:** Use the 0.5rem (8px) base radius.
- **Cards:** Utilize the `rounded-lg` token (1rem / 16px) to create a clear container distinction.
- **Data Visualizations:** Elements like bar charts should use the base radius on their top edges to maintain the visual motif.

## Components

- **Buttons:** Primary buttons use the Deep Purple background with White text. Secondary buttons use a Forest Green outline with 1px thickness. Ghost buttons use Sage text for low-priority actions.
- **Inputs:** High-contrast fields with a 1px border in Light Sage. On focus, the border transitions to Primary Purple with a subtle outer glow.
- **Chips:** Used for categorization; they feature a light Sage background with Forest Green text to keep them distinct but secondary.
- **Cards:** White backgrounds with the `rounded-lg` radius. Headers within cards should be separated by a subtle 1px divider in Neutral-100.
- **Checkboxes/Radios:** When active, these utilize the Primary Purple fill with a white checkmark/dot to ensure high visibility.
- **Lists:** Clean, borderless rows separated by 8px of space, using a 1px Sage divider between items.