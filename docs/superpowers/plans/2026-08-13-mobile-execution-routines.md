# Mobile Execution Routines Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix mobile execution usability and replace eager recurring execution creation with daily routine generation.

**Architecture:** Keep UI fixes local to layout/detail/photo components. Introduce `ExecutionRoutine` as the source of truth for recurrence and create `Execution` records only when due from the already deployed scheduled reminder workflow.

**Tech Stack:** React, Vite, Base44 entities/functions/workflows, Node test runner.

## Global Constraints

- Use the existing Base44 SDK client and entity/function patterns.
- Do not add new external dependencies.
- Preserve existing route names and execution status values.
- Use `America/Sao_Paulo` for scheduled workflow recurrence generation.
- Run `node --test tests\*.test.mjs`, `npm.cmd run lint`, and `npm.cmd run build` before completion.

---

### Task 1: Mobile Layout And Photo Viewer

**Files:**
- Modify: `src/components/Layout.jsx`
- Create: `src/components/PhotoLightbox.jsx`
- Modify: `src/pages/ExecutionDetail.jsx`
- Modify: `src/components/run/ItemCard.jsx`

**Interfaces:**
- Produces: `<PhotoLightbox photos={string[]} initialIndex={number} open={boolean} onOpenChange={(open:boolean)=>void} />`

- [ ] Make the mobile side drawer a fixed-height flex column and keep logout in a footer.
- [ ] Add a reusable lightbox component backed by existing dialog primitives.
- [ ] Render item photos as buttons that open the lightbox.
- [ ] Rework execution detail item layout so observations are visible on mobile.

### Task 2: Recurrence Rule Helpers

**Files:**
- Modify: `src/lib/recurrence.js`
- Create/modify: `tests/recurrence.test.mjs`

**Interfaces:**
- Produces: `isRoutineDueOnDate(routine, dateStr): boolean`
- Produces: `buildRoutineFromExecutionForm(form, context): object`

- [ ] Write failing tests for weekly, biweekly, monthly, and custom recurrence due checks.
- [ ] Implement minimal helper logic.
- [ ] Run the recurrence tests and full node tests.

### Task 3: Routine Entity And Generator Function

**Files:**
- Create: `base44/entities/ExecutionRoutine.jsonc`
- Create: `base44/functions/generate-recurring-executions/entry.ts`
- Modify: `base44/functions/send-execution-reminders/entry.ts`

**Interfaces:**
- Consumes: `ExecutionRoutine` records.
- Produces: due `Execution` records with `routine_id` and `recurrence_id`.

- [ ] Add entity schema with RLS matching organization-scoped `Execution`.
- [ ] Add generator function that lists active routines, checks today, prevents duplicates, creates due executions, and updates routine counters.
- [ ] Run the generator from the existing scheduled reminder workflow function to avoid duplicate schedulers.

### Task 4: Creation And Editing Flows

**Files:**
- Modify: `src/components/executions/NewExecutionDialog.jsx`
- Modify: `src/components/executions/EditExecutionDialog.jsx`
- Modify: `base44/entities/Execution.jsonc`
- Modify: `src/pages/Executions.jsx`

**Interfaces:**
- Consumes: recurrence helpers and `ExecutionRoutine`.
- Produces: creation of one initial execution plus routine for recurring forms.

- [ ] Change new recurring execution creation to create one routine and one due execution.
- [ ] Add `routine_id` to `Execution`.
- [ ] In edit flow, ask whether changes apply only to the selected execution or all future occurrences.
- [ ] Update copy that says multiple copies are created.
- [ ] Run lint, build, and deploy.
