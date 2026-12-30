# OrderHub Design System Specification (`design.md`)

> **Visual Reference**: Adapted from the dark-first, tactile OLED aesthetic of `https://way-up.pages.dev/` for the **OrderHub** grocery & retail pre-order progressive web application.
> **Implementation Rule**: All tokens are defined as CSS custom properties in `src/index.css` (`:root` + Tailwind v4 `@theme`) and consumed via Tailwind CSS utility classes. No ad-hoc vanilla CSS stylesheets.

---

## 1. Design Principles

1. **Clean Daylight Operational Clarity**: Soft warm-alabaster canvas (`#f5f6f4`) with crisp `#ffffff` cards, subtle `#eef0ec` recessed item/input wells, and `1px` hairline borders (`#dce0d8`) — inspired by the crisp geometry, tabular typography, and tactile pill controls of `https://way-up.pages.dev/`, tuned for high-legibility bright store & kitchen environments.
2. **High-Contrast Monochrome Primary Actions**: Primary CTAs use deep obsidian-slate (`#141a16`) fills with `#ffffff` ink (`--primary` / `--on-primary`) and a clear `--primary-hover` (`#28332c`) state.
3. **Electric Blue Focus & Semantic Status**: `#0070f3` (`--accent-blue`) is reserved for focus rings and interactive links; `#15803d` (ready/paid), `#b45309` (pending/unpaid/supplier), and `#dc2626` (destructive/overdue/cancelled) communicate order state at a glance.
4. **Thumb-First Mobile Ergonomics**: Built for 320px–430px handheld operation with `44×44px` minimum touch targets, `16px+` form inputs (no iOS Safari auto-zoom), safe-area inset support, portaled bottom-sheet modals, and a thumb-reachable mobile bottom dock.

---

## 2. Design Tokens

### 2.1 Color Palette

| Token | Value | Role |
|---|---|---|
| `--canvas` | `#f5f6f4` | App background canvas (`<html>`, `<body>`) |
| `--surface-1` | `#ffffff` | Primary cards, sticky headers, modal sheets |
| `--surface-2` | `#eef0ec` | Nested containers, item preview wells, inputs |
| `--surface-3` | `#e3e6e0` | Hover/pressed surface states, elevated chips |
| `--hairline` | `#dce0d8` | Default 1px borders and dividers |
| `--hairline-soft` | `#ecefe9` | Subtle internal row dividers |
| `--ink` | `#141a16` | Primary headings, body copy, active labels |
| `--ink-muted` | `#5b655f` | Secondary captions, timestamps, placeholders |
| `--primary` | `#141a16` | Primary CTA button fill |
| `--primary-hover` | `#28332c` | Primary CTA hover fill |
| `--on-primary` | `#ffffff` | Text/icon color inside primary CTA |
| `--accent-blue` | `#0070f3` | Focus outlines, active indicators, links |
| `--accent-blue-ring` | `rgba(0, 112, 243, 0.18)` | Focus/active halo ring |
| `--semantic-success` | `#15803d` | Paid, completed, ready for pickup, live sync |
| `--semantic-success-hover` | `#166534` | Hover state for success CTA buttons |
| `--semantic-success-bg` | `#eaf7ef` | Success badge/alert background |
| `--semantic-warning` | `#b45309` | Unpaid, supplier pending, due-soon |
| `--semantic-warning-bg` | `#fef6e6` | Warning badge/alert background |
| `--semantic-danger` | `#dc2626` | Cancelled, overdue, destructive actions |
| `--semantic-danger-bg` | `#fef2f2` | Error/danger badge/alert background |
| `--semantic-danger-ink` | `#991b1b` | High-contrast text on danger tint |
| `--grad-violet` | `#6a4cf5` | Brand orb / highlight gradient stop 1 |
| `--grad-magenta` | `#d44df0` | Brand orb / highlight gradient stop 2 |
| `--grad-orange` | `#ff7a3d` | Brand orb / highlight gradient stop 3 |
| `--grad-coral` | `#ff5577` | Brand orb / highlight gradient stop 4 |

### 2.2 Typography Scale

- **Display Font (`--font-display`)**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` (tight tracking, `font-weight: 600`–`700`, `text-wrap: balance`).
- **Body Font (`--font-body`)**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` with OpenType features `"cv01" 1, "cv05" 1, "cv09" 1, "cv11" 1, "ss03" 1, "ss07" 1`.
- **Mono Font (`--font-mono`)**: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` with `font-variant-numeric: tabular-nums` for order `#shortCode`, counts, phone numbers, and times.

| Role | Size (Mobile → Desktop) | Weight | Line Height | Tracking |
|---|---|---|---|---|
| Page Title / Brand | `16px` → `18px` | `600` (`font-semibold`) | `1.2` | `-0.02em` |
| Modal / Section Heading | `18px` → `20px` | `600` (`font-semibold`) | `1.25` | `-0.02em` |
| Metric Value | `20px` → `24px` | `700` (`font-bold`) | `1.0` | `-0.03em` (`tabular-nums`) |
| Card Title (Customer) | `15px` → `16px` | `600` (`font-semibold`) | `1.3` | `-0.01em` |
| Body / Order Items | `14px` → `15px` | `400`–`500` | `1.5` | `0` |
| Form Inputs (`<input>`, `<select>`, `<textarea>`) | **`16px` (min on mobile)** → `14px` (`sm:`) | `400`–`500` | `1.4` | `0` |
| Caption / Badge / Eyebrow | `11px` → `12px` | `600` (`font-semibold`) | `1.2` | `+0.04em` (uppercase eyebrows) |

### 2.3 Spacing Scale

| Token | Value | Usage |
|---|---|---|
| `--sp-xxs` | `4px` | Tight icon-text gaps, badge stacks |
| `--sp-xs` | `8px` | Compact control gaps, chip spacing |
| `--sp-sm` | `12px` | Card internal gaps, mobile section spacing |
| `--sp-md` | `15px` | Standard card padding on mobile (`320px–390px`) |
| `--sp-lg` | `20px` | Standard card/modal padding on `>= 640px` |
| `--sp-xl` | `30px` | Auth card padding, major section breaks |
| `--sp-xxl` | `40px` | Empty-state vertical breathing room |

### 2.4 Border Radii

| Token | Value | Usage |
|---|---|---|
| `--r-xs` | `4px` | Micro indicators, grab-handle ends |
| `--r-sm` | `6px` | Inline code/location tags |
| `--r-md` | `10px` | Nested item wells, alert boxes |
| `--r-lg` | `15px` | Standard cards, inputs, dropdown menus |
| `--r-xl` | `20px` | Modal sheets, feature banners, auth card |
| `--r-pill` | `100px` | Buttons, filter chips, badges, search input |
| `--r-full` | `9999px` | Circular icon buttons, avatars |

### 2.5 Shadows & Surface Lighting

| Token | Value | Usage |
|---|---|---|
| `--edge-light` | `inset 0 1px 0 rgba(255,255,255,0.086), inset 0 0 0 1px rgba(255,255,255,0.04)` | Top-edge glass highlight on dark cards & modals |
| `--shadow-float` | `0 20px 50px rgba(0,0,0,0.55), 0 4px 14px rgba(0,0,0,0.4)` | Floating modals, dropdowns, toast pills |
| `--shadow-blue-ring` | `0 0 0 1px rgba(0,153,255,0.6), 0 0 0 4px rgba(0,153,255,0.16)` | Keyboard `:focus-visible` and active input focus |

### 2.6 Motion & Timing

- **Easing**: `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out tactile snap)
- **Durations**: `120ms` micro-press (`active:scale-[0.97]`), `180ms` fade/scale-up, `240ms` mobile bottom-sheet slide-up.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables smooth-scroll and collapses keyframe animations.

---

## 3. Layout, Grid & Breakpoints

### 3.1 Responsive Breakpoints (Mobile-First `min-width`)

| Breakpoint | Width | Layout Behavior |
|---|---|---|
| Base (Default) | `320px–359px` | Single-column stack, compact `12px` horizontal padding, 2-col metric grid, bottom dock visible |
| `xs` | `>= 360px` | Slightly roomier card padding (`15px`), full button labels where space allows |
| `sm` | `>= 640px` | Bottom dock hidden; desktop `New Order` CTA in search bar; 3/4-col metrics; centered modals instead of bottom sheets |
| `md` | `>= 768px` | Full header subtitles, wider container (`max-w-4xl` / `896px` for operational focus, capped at `--container-max: 1199px`) |
| `lg` | `>= 1024px` | Full multi-column management forms and spacious order cards |

### 3.2 Shell & Safe-Area Rules

- **Sticky Top Header**: `h-14 sm:h-16` + `pt-[env(safe-area-inset-top,0px)]`, frosted `bg-[#090909]/85 backdrop-blur-xl border-b border-[var(--hairline)]`.
- **Main Scroll Container**: `max-w-4xl mx-auto px-3 sm:px-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] sm:pb-12` so content never hides behind the mobile bottom dock.
- **Horizontal Overflow Prevention**: `overflow-x: clip` on `html`/`body`, `min-w-0` on all flex/grid children, `break-words` on long customer names/item lists, `truncate` on single-line header labels.

---

## 4. Component Inventory & States

### 4.1 Buttons
- **Primary (`bg-[var(--primary)] text-[var(--on-primary)] rounded-full min-h-[44px] font-semibold`)**
  - *Default*: `#ffffff` fill, `#000000` text.
  - *Hover*: `bg-white/90`.
  - *Active*: `active:scale-[0.97]`.
  - *Focus*: `focus-visible:shadow-[var(--shadow-blue-ring)]`.
  - *Disabled / Loading*: `opacity-40 cursor-not-allowed`, inline spinner.
- **Secondary / Surface (`bg-[var(--surface-2)] text-[var(--ink)] border border-[var(--hairline)] rounded-full min-h-[44px]`)**
  - *Hover*: `bg-[var(--surface-3)] border-white/15`.
- **Semantic Success / Handover (`bg-[var(--semantic-success)] text-black rounded-full min-h-[44px] font-semibold`)**
- **Danger / Destructive (`bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-ink)] border border-[#ff5577]/30 rounded-full min-h-[44px]`)**

### 4.2 Inputs & Textareas
- *Default*: `bg-[var(--surface-2)] border border-[var(--hairline)] rounded-[var(--r-lg)] text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] min-h-[44px]`.
- *Focus*: `border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)] outline-none`.
- *Error*: `border-[var(--semantic-danger)] bg-[var(--semantic-danger-bg)]`.
- *Mobile Zoom Prevention*: All `<input>`, `<select>`, and `<textarea>` elements use `16px` (`text-base`) on `< 640px`.

### 4.3 Cards (Orders & Metrics)
- *Default*: `bg-[var(--surface-1)] border border-[var(--hairline)] rounded-[var(--r-xl)] shadow-[var(--edge-light)]`.
- *Active / Selected Metric*: `border-[var(--accent-blue)] shadow-[var(--shadow-blue-ring)]`.
- *Due Today*: `border-[var(--semantic-success)]/50`.
- *Past Due*: `border-[var(--semantic-warning)]/60`.
- *Completed*: `bg-[var(--surface-1)]/70 opacity-80`.
- *Cancelled*: `border-[var(--semantic-danger)]/40 opacity-75`.
- *Empty State*: Centered card with `surface-2` icon orb, clear title, and secondary guidance.

### 4.4 Filter Chips / Tabs
- Horizontal scroll strip (`overflow-x-auto no-scrollbar touch-scroll`) with `min-h-[44px]` pill chips.
- *Active*: `bg-[var(--primary)] text-[var(--on-primary)] font-semibold`.
- *Inactive*: `bg-[var(--surface-1)] text-[var(--ink-muted)] border border-[var(--hairline)] hover:text-[var(--ink)] hover:bg-[var(--surface-2)]`.

### 4.5 Modals & Bottom Sheets (`ModalShell`)
- Mobile (`< 640px`): Bottom sheet (`items-end`, `rounded-t-[var(--r-xl)]`, grab handle pill, `max-h-[92dvh] flex flex-col`).
- Desktop (`>= 640px`): Centered dialog (`sm:items-center`, `sm:rounded-[var(--r-xl)]`, `sm:max-h-[88vh]`).
- Sticky top header + scrollable body (`overscroll-contain`) + sticky bottom footer with `env(safe-area-inset-bottom)`.

### 4.6 Mobile Bottom Dock (`BottomDock`)
- Visible on `< 640px`, fixed bottom with frosted `#090909/90` backdrop, `border-t border-[var(--hairline)]`, `pb-[env(safe-area-inset-bottom,0px)]`.
- Houses thumb-reachable quick filters (`Today`, `All`, `Supply` for managers, `Archive`) plus primary `+ New` pill button.

---

## 5. Accessibility & PWA Checklist

- **Contrast**: `#ffffff` on `#090909` (`19.8:1`), `#ffffff` on `#141414` (`18.1:1`), `#999999` on `#141414` (`6.7:1` — exceeds WCAG AA 4.5:1).
- **Keyboard & Focus**: Visible `2px` `#0099ff` focus ring on all interactive controls (`:focus-visible`).
- **Touch Targets**: Minimum `44×44px` on buttons, chips, tabs, close icons, and links.
- **PWA**: `manifest.json` (`display: standalone`, `#090909` theme/background), `viewport-fit=cover`, `apple-mobile-web-app-capable`, and Service Worker (`public/sw.js`) for app-shell offline caching.
