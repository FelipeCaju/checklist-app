# Mobile Execution Routines Design

## Goal

Improve the mobile execution experience and replace eager recurring execution creation with a daily routine generator.

## Scope

- Keep the mobile drawer logout action visible at the bottom when the side menu is open.
- Show item observations and approver observations clearly in execution detail on mobile.
- Let users tap loaded execution photos to inspect them in a responsive larger viewer.
- Create recurring executions only on the due day by storing recurring rules as routines.
- When editing a generated recurring execution, ask whether changes apply only to that execution or to future occurrences.

## Design

### Mobile Drawer

`Layout.jsx` keeps the side drawer as the owner of the full navigation. The drawer will use a fixed viewport-height flex layout. Navigation scrolls independently and the logout button stays in a non-scrolling footer with safe-area padding.

### Execution Detail Cards

`ExecutionDetail.jsx` will render each item as a vertical card on small screens. The status badge moves below or beside the title without hiding text. Observation fields are rendered as separate blocks below the answer so they remain visible on narrow screens.

### Photo Viewer

A small `PhotoLightbox` component will open from item photos in execution detail and execution run cards. It uses the existing dialog primitives, keeps thumbnails in cards, and renders the selected image with `object-contain`, `max-height: 85vh`, and device-friendly padding.

### Recurring Routines

A new `ExecutionRoutine` entity stores the recurring rule and execution snapshot inputs:

- organization, template, location, executor, approver, schedule, priority, instructions
- recurrence rule: `period`, `weekdays`, `custom_days`, `start_date`, `occurrences`
- state: `active`, `generated_count`, `last_generated_date`

Creating a recurring execution creates one active routine and creates only the initial due execution. A scheduled workflow runs daily in `America/Sao_Paulo` and invokes `generate-recurring-executions`, which creates today’s execution when the routine is due and no execution exists for that routine/date.

### Editing Recurring Executions

Generated executions keep `routine_id`. Editing one asks:

- `Apenas esta execução`: update only the selected `Execution`.
- `Todas as próximas`: update the selected `Execution` and the `ExecutionRoutine` so future generated executions follow the new rule.

Already completed/cancelled executions are not rewritten by routine edits.

## Testing

- Unit tests cover recurrence due-date calculation and duplicate prevention helpers.
- Existing node tests remain green.
- Lint and production build must pass.
