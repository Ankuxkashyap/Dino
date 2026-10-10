<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UI / UX Design Rules

Goal: a clean, minimal, calm interface. Think Linear, Vercel, Stripe, Notion. When unsure, choose the simpler option and remove elements instead of adding them.

## 1. Order of work (mandatory)
1. Before building any screen, set up design tokens (colors, fonts, radius, spacing) in the global CSS / Tailwind theme. Do this once.
2. Use shadcn/ui (Radix based) + Tailwind for all components. Do NOT hand-build buttons, inputs, dialogs, dropdowns, tabs, tooltips, or toasts if shadcn has them.
3. Use `lucide-react` for icons. Never use emoji as icons.
4. Build ONE screen at a time. After each screen, run the visual check (section 9) before moving on.

## 2. Color
- Neutral base: white / near-white background, near-black text, gray borders.
- ONE accent color, used only for primary buttons, links, and active states.
- Semantic colors (red, green, amber) only for errors, success, warnings.
- Always use theme tokens (`bg-background`, `text-foreground`, `text-muted-foreground`, `border`, `bg-primary`). Never hardcode hex values inside components.
- Support light and dark mode through the same tokens.
- Text contrast must meet WCAG AA (4.5:1 for body text).

## 3. Typography
- One font family (Inter, Geist, or system sans). Load it with `next/font`.
- Type scale: 12, 14, 16, 20, 24, 32. Body text is 14 or 16.
- Max 3 font weights: 400, 500, 600.
- Line height 1.5 for body, 1.2 to 1.3 for headings.
- Limit text line length to about 65 characters for paragraphs.
- Hierarchy comes from size, weight, and gray shades, not from colors.

## 4. Spacing and layout
- Use only the 4px scale: 4, 8, 12, 16, 24, 32, 48, 64. No random values like 13px or 27px.
- Generous whitespace. Group related things closely, separate sections widely.
- Use a max content width (about 1100 to 1200px) and center it.
- Use CSS grid / flex. Align everything to a consistent left edge.
- Mobile first. Every screen must work at 375px, 768px, and 1280px.

## 5. Shape, borders, shadows
- One border radius for the whole app (8px recommended). Pills only for badges.
- Prefer 1px subtle borders over shadows. Shadows are rare, soft, and used only for floating layers (dropdowns, dialogs).
- No heavy borders, no outlines for decoration.

## 6. Components
- One primary button per view. Others are secondary / ghost.
- Buttons: clear verb labels ("Save changes", not "Submit"). Minimum 40px height, 44px touch target on mobile.
- Forms: visible label above every input, helper text below, inline error messages next to the field. Never use placeholder as the label.
- Tables and lists: simple rows, light dividers, no zebra stripes, no boxes around every row.
- Avoid cards inside cards. Use a card only when it groups a real unit of content.
- Keep navigation simple: max 5 to 6 top-level items, current page clearly highlighted.

## 7. States and UX (never skip these)
Every data-driven screen must handle:
- Loading: skeletons that match the layout (not a lone spinner for whole pages).
- Empty: short explanation + one clear action.
- Error: plain-language message + a way to retry.
- Success: small toast or inline confirmation.
Also:
- Hover, focus-visible, active, and disabled states on all interactive elements.
- Destructive actions need a confirmation dialog.
- Show immediate feedback for every user action (under 100ms).
- Keep flows short: fewest steps and fields possible. Use sensible defaults.
- Copy is short, human, and specific. No lorem ipsum, no "Click here".

## 8. Motion and accessibility
- Animations: 150 to 200ms, ease-out, only for opacity/transform. Respect `prefers-reduced-motion`. No decorative animation.
- Fully keyboard navigable, visible focus rings, correct semantic HTML (`button`, `nav`, `main`, `label`).
- Every image has `alt`. Every icon-only button has `aria-label`.
- Use `next/image` for images.

## 9. Visual check loop (mandatory)
After building or changing any screen:
1. Run the app and take screenshots with Playwright at 375px and 1280px width (light and dark if supported).
2. Look at the screenshots and list problems: alignment, spacing, contrast, overflow, cramped or empty areas, inconsistent sizes.
3. Fix the problems and screenshot again. Do not report the screen as done until it passes.

## 10. Banned (these cause the "AI slop" look)
- Purple / blue-to-pink gradients, gradient text, glowing effects, glassmorphism
- Emoji used as icons or decoration
- Multiple accent colors or rainbow badges
- Cards inside cards, shadows on everything, thick colored borders
- Centered-everything layouts and giant hero text for app screens
- More than 2 font families or more than 3 font weights
- Random spacing values, inconsistent radius
- Fake stats, fake testimonials, placeholder lorem ipsum
- Adding extra sections, features, or decoration that were not requested

## 11. Before finishing any task
Confirm: tokens used, no hardcoded colors, spacing on the scale, all states handled, responsive at 375/768/1280, keyboard accessible, no banned patterns.