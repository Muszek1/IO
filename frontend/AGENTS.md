
# AGENTS.md

# Project UI Guidelines

## 1. Overview

This project uses a clean, modern dashboard interface for managing events.

The UI should be:
- Modern and minimalistic.
- Responsive across desktop, tablet, and mobile devices.
- Consistent in spacing, colors, typography, and component appearance.
- Accessible and easy to navigate.
- Built with reusable UI components.

When modifying the frontend, follow the existing CSS design system and avoid introducing unnecessary styling variations.

## 2. Design System

Use CSS variables defined in `:root` as the single source of truth for colors, spacing-related values, shadows, and border radiuses.

### Colors

| Variable | Purpose |
|---|---|
| `--bg` | Main application background |
| `--surface` | Cards, modals, inputs, and surfaces |
| `--border` | Borders and separators |
| `--text` | Primary text |
| `--text-muted` | Secondary text |
| `--primary` | Primary actions and highlights |
| `--primary-hover` | Primary hover state |
| `--success` | Success states |
| `--success-bg` | Success backgrounds |
| `--warning` | Warning states |
| `--warning-bg` | Warning backgrounds |
| `--danger` | Error and destructive states |
| `--danger-bg` | Error backgrounds |
| `--draft-text` | Draft status text |
| `--draft-bg` | Draft status background |

Do not hardcode colors when an existing CSS variable can be reused.

If a new color is required, consider whether it should become a reusable CSS variable.

### General Styling

- Use `border-box` for all elements.
- Use the existing Inter/system font stack.
- Maintain a line-height of approximately `1.5`.
- Use the existing `12px` border radius for standard cards.
- Use subtle shadows instead of heavy visual effects.
- Prefer consistent spacing and alignment.
- Avoid unnecessary gradients and decorative effects.

## 3. Layout

### Main Container

Use `.container` for centered content.

- Maximum width: `1180px`.
- Horizontal padding: `20px`.
- Keep content centered.

### Header

Use `.topbar` and `.topbar-inner`.

The header should:
- Have a white surface.
- Include a subtle bottom border.
- Support wrapping on smaller screens.
- Keep brand information and header actions aligned.

### Main Content

Use `.main-content` for the main dashboard area.

Maintain consistent spacing between:
- Statistics.
- Alerts.
- Toolbar.
- Event cards.

## 4. Dashboard Components

### Statistics

Use `.stats-grid` and `.stat-card`.

Requirements:
- Use a responsive CSS grid.
- Cards should have a white background.
- Use subtle borders and shadows.
- Labels should use muted text.
- Values should be visually prominent.

Use semantic status colors:
- Draft: `--draft-text`
- Published: `--success`
- Archived: `--warning`

### Alerts

Use `.alert` with one of the following variants:

- `.alert-success`
- `.alert-error`

Alerts should:
- Be visually distinct.
- Have readable text.
- Use appropriate background and border colors.
- Support an optional `.alert-row` layout.

Do not use success styling for error messages or vice versa.

### Toolbar and Tabs

Use `.toolbar` to organize filtering and search controls.

Use `.tabs` and `.tab` for navigation between event categories.

The active tab must use `.tab-active`.

Search inputs should use `.search-input`.

Requirements:
- Keep controls aligned.
- Allow wrapping on smaller screens.
- Preserve visible focus states.
- Ensure search remains usable on mobile devices.

## 5. Event Cards

Use `.events-grid` and `.event-card`.

Each event card should support:

1. Event category.
2. Event status.
3. Event title.
4. Event metadata.
5. Available seats information.
6. Action buttons.

### Category

Use `.category-tag`.

### Status Badges

Use the following variants:

- `.badge-draft`
- `.badge-published`
- `.badge-archived`

Always use the appropriate variant for the event status.

### Event Metadata

Use `.event-meta`.

- Keep metadata readable and compact.
- Use muted text for secondary information.
- Use strong text for important values.

### Seat Availability

Use `.seats-box`, `.seats-row`, `.progress-track`, and `.progress-fill`.

The progress indicator should:
- Represent the actual seat occupancy.
- Never exceed 100%.
- Use the primary color.
- Include readable numerical information.

Calculate occupancy using:

`(occupiedSeats / totalSeats) * 100`

Handle zero total seats safely to avoid division by zero.

## 6. Buttons

Use the existing `.btn` component and its variants.

Available variants:

- `.btn-primary`
- `.btn-secondary`
- `.btn-success`
- `.btn-warning`
- `.btn-danger`

Use `.btn-sm` for compact buttons.

### Button Rules

- Primary actions should use `.btn-primary`.
- Secondary actions should use `.btn-secondary`.
- Confirmation actions can use `.btn-success`.
- Warning actions should use `.btn-warning`.
- Destructive actions must use `.btn-danger`.

All buttons must:
- Have clear labels.
- Include hover states.
- Support disabled states.
- Be keyboard accessible.
- Trigger the expected action.

Do not use color alone to communicate an action's meaning.

## 7. Forms

Use `.form-group` to organize form fields.

Use:
- `.form-row` for two-column layouts.
- `.form-row-3` for three-column layouts.
- `.checkbox-row` for checkbox controls.
- `.field-error` for validation messages.

Requirements:
- Every field must have a visible label.
- Required fields must be clearly indicated.
- Validation errors must be displayed near the relevant field.
- Inputs must have visible focus states.
- Use consistent padding, borders, and border radiuses.
- Preserve entered values when validation fails.

Avoid creating custom form styles if an existing class already provides the required appearance.

## 8. Modals

Use `.modal-backdrop` and `.modal`.

Modal structure:

- `.modal-header`
- `.modal-body`
- `.modal-footer`

For details-oriented headers, use `.details-title-wrap`.

For action groups, use `.action-group`.

Requirements:
- Modals must remain within the viewport.
- Use a maximum height of `90vh`.
- Allow vertical scrolling when content exceeds available space.
- Keep header and footer visually separated.
- Use clear close and confirmation actions.
- Support keyboard interaction and accessible focus management.

## 9. Details Views

Use `.details-grid` for structured information.

Use:
- `.detail-label` for field labels.
- `.detail-value` for field values.
- `.detail-mono` for identifiers and technical values.
- `.details-description` for longer descriptions.

Keep detail layouts consistent and readable.

## 10. Empty States

Use `.empty-state` when there are no events or search results.

Empty states should:
- Explain why no content is displayed.
- Provide a helpful next action when appropriate.
- Use centered alignment.
- Maintain sufficient whitespace.
- Avoid unnecessary visual clutter.

## 11. Responsive Design

The application must work on desktop, tablet, and mobile.

Follow the existing breakpoint:

`@media (max-width: 640px)`

At mobile widths:
- Form rows must become single-column layouts.
- Details grids must become single-column layouts.
- Header elements must wrap naturally.
- Toolbars must remain usable.
- Event cards must fit the available viewport width.
- Buttons must remain accessible and easy to interact with.

Avoid horizontal overflow.

When introducing new responsive rules, keep them consistent with the existing breakpoint strategy.

## 12. Accessibility

Follow these rules:

- Use semantic HTML elements.
- Use buttons for interactive actions.
- Use labels for form controls.
- Maintain visible keyboard focus indicators.
- Ensure sufficient text/background contrast.
- Provide accessible names for icon-only buttons.
- Do not communicate status exclusively through colors.
- Ensure modals can be operated using a keyboard.
- Use appropriate ARIA attributes when necessary.

## 13. Code Quality

When modifying the application:

- Prefer reusable components over duplicated markup.
- Keep styling separate from application logic.
- Reuse existing CSS classes.
- Avoid unnecessary inline styles.
- Avoid duplicated CSS declarations.
- Keep class names descriptive.
- Do not introduce additional CSS frameworks without an explicit requirement.
- Do not modify unrelated components.
- Preserve existing application functionality.

## 14. CSS Maintenance Rules

When adding or changing styles:

1. Check whether an appropriate CSS class already exists.
2. Reuse existing CSS variables.
3. Follow the established naming conventions.
4. Add component-specific styles in the appropriate section.
5. Add responsive styles where necessary.
6. Verify hover, focus, active, and disabled states.
7. Check for layout overflow and visual regressions.

Avoid using `!important` unless absolutely necessary.

Do not introduce a second design system alongside the existing one.

## 15. Development Principles

The AI agent must follow these priorities:

1. Preserve the existing visual identity.
2. Maintain consistency across all dashboard components.
3. Prefer simple and maintainable solutions.
4. Ensure responsive behavior.
5. Preserve existing functionality.
6. Keep accessibility in mind.
7. Avoid unnecessary dependencies and complexity.

## 16. Definition of Done

A frontend task is complete when:

- The implementation follows the existing design system.
- Components use the appropriate CSS classes.
- The interface works on desktop and mobile.
- Forms and buttons behave correctly.
- Loading, empty, success, and error states are handled where applicable.
- No unnecessary styling duplication has been introduced.
- No existing functionality has been unintentionally broken.
