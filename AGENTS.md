# Agent Guidelines & Design System Rules

## Styling Framework Rule (MANDATORY)
- **Use Tailwind CSS exclusively**: All UI styling, layout, spacing, colors, animations, and responsive states MUST be written using **Tailwind CSS** utility classes directly in JSX/HTML.
- **NO manual / plain CSS**: Do NOT write manual vanilla CSS stylesheets, ad-hoc `.css` classes, or keep switching back to plain CSS. All components must leverage Tailwind CSS.

## Mobile UX & Responsiveness (iPhones 13–17 & Samsung Galaxy)
- **Prevent iOS Safari Auto-Zoom**: All `<input>`, `<textarea>`, and `<select>` elements on mobile must have at least `16px` font size (`text-base` or `text-[16px] sm:text-sm`). Font sizes below 16px cause iOS to force-zoom the entire page and disorient the viewport.
- **Modal & Form Positioning with Virtual Keyboard**:
  - Modal headers (title, order info, close button) MUST remain pinned/sticky at the top (`sticky top-0 z-20`) so the top of the form is never cut off or pushed off-screen when the virtual keyboard opens.
  - Modals should behave as polished bottom sheets on mobile with a grab handle pill, using dynamic viewport units (`max-h-[90dvh] flex flex-col`) with an internal scrollable body (`flex-1 overflow-y-auto overscroll-contain`).
  - Do NOT use aggressive `autoFocus` on mobile devices that triggers the keyboard instantly before the user can orient themselves.
  - Sticky or easily reachable modal action footer (`sticky bottom-0 z-20`) with safe-area padding.
- **Safe Area Insets**: Support iPhone Dynamic Island / notch and Samsung gesture navigation bars using `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` (e.g. `pb-[calc(1rem+env(safe-area-inset-bottom))]`).
- **Touch Targets & Smooth Feedback**:
  - Minimum touch target size of 44×44px for buttons, chips, tabs, links, and close triggers.
  - Smooth active feedback (`active:scale-[0.98] transition-transform duration-100 ease-out`).
  - Eliminate mobile tap delay and gray highlights with `touch-action: manipulation;` and `-webkit-tap-highlight-color: transparent;`.
  - Momentum kinetic touch scrolling with `-webkit-overflow-scrolling: touch;`.

## Core Font Size Guidelines
- **Body text size**: Use 14–18px for digital screens or 10–12pt for print to ensure everyday readability.
- **Header size**: Make main headings roughly two to three times larger than your body text to catch the eye immediately.
- **Secondary size**: Set supporting details and captions about 2px smaller than the main body text.
- **Type scales**: Use mathematical ratios—like the golden ratio (1.618) or a modular scale—to scale sizes harmoniously rather than guessing.
- **Line height (Leading)**: Set line height to 1.5–2 times your text size for body copy, and 1–1.25 times for headings.
- **Line length**: Keep lines between 40 and 75 characters (including spaces) so the reader's eye can easily track from one line to the next.
- **Weight contrast**: Skip a weight level (such as pairing regular body text with a semi-bold or bold header) instead of adding extra font sizes for contrast.

## Button & Interaction Rules
- **Pointer cursor**: Always add a pointer cursor (`cursor-pointer`) to all buttons, clickable chips, role toggles, and interactive elements across the web application.

## DESIGN.md (`getdesign.md`)
Always use `DESIGN.md` (sourced via `getdesign.md`) as the design system reference whenever making any changes to the UI. DO NOT CHANGE `DESIGN.md` UNLESS asked to do so. 