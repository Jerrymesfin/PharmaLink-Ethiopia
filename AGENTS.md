# AGENTS.md — PharmaLink Ethiopia

## 1. Project Overview

PharmaLink Ethiopia is a web-based medicine discovery and pharmacy availability platform.

It connects customers with pharmacies, allowing customers to search for medicines, discover pharmacies, compare listed prices, and confirm availability.

Pharmacies manage their profiles and medicine listings, while administrators manage pharmacy verification and platform operations.

## 2. Project Documentation

Before making changes, understand the relevant project documentation:

- `docs/requirements.md` — Product requirements and scope.
- `docs/architecture.md` — Technical architecture and conventions.
- `docs/adr/` — Important architectural decisions.
- `ui/design.md` — UI/UX design specifications.
- `ui/designs/` — Visual design references.
- `.kiro/specs/pharmalink-mvp/requirements.md` — MVP requirements and acceptance criteria.
- `.kiro/specs/pharmalink-mvp/design.md` — MVP technical design and architecture.
- `.kiro/specs/pharmalink-mvp/tasks.md` — MVP implementation plan and task checklist.

Treat these documents as the primary project references.

If implementation reveals a necessary change, update the relevant documentation rather than allowing it to become outdated.

## 3. Core Development Principles

Follow these principles throughout development:

1. Prefer simple, readable, maintainable solutions.
2. Build only what the current requirements need.
3. Avoid unnecessary abstractions, dependencies, and design patterns.
4. Reuse existing functionality before creating new implementations.
5. Keep code organized around clear responsibilities.
6. Follow existing project conventions.
7. Avoid modifying unrelated functionality.
8. Consider security, data integrity, and future maintainability.
9. Prefer incremental improvements over large unnecessary rewrites.

Do not sacrifice code quality for unnecessary speed.

## 4. Technical Direction

Follow the technologies and architectural direction defined in `docs/architecture.md`.

- Frontend: React and JavaScript.
- Backend: Node.js and Express.
- Database: MySQL.
- API: REST.

Do not introduce major technologies or architectural patterns without a clear technical reason.

The architecture can evolve when actual product requirements justify it.

## 5. Implementation Workflow

For each task:

1. Understand the requested functionality.
2. Inspect relevant existing code and documentation.
3. Identify the simplest appropriate implementation.
4. Implement the changes.
5. Run relevant checks and essential tests.
6. Review the changes for errors, security issues, and unintended side effects.
7. Summarize what changed and any remaining issues.

Keep changes focused and avoid unnecessary rewrites.

If a requirement is unclear or a decision could significantly affect the architecture, ask before proceeding.

## 6. Code Quality

- Write clear and understandable code.
- Use meaningful variable, function, and component names.
- Keep functions and components focused.
- Avoid duplicated logic.
- Handle errors appropriately.
- Validate untrusted input.
- Use parameterized database queries.
- Keep secrets and credentials out of source code.
- Avoid unnecessary comments; explain non-obvious decisions when useful.

## 7. Testing

Testing should be practical and proportional to the change.

- Run relevant existing checks after implementation.
- Test critical functionality and important user workflows.
- Check authentication, authorization, and data validation when affected.
- Fix obvious regressions introduced by the changes.
- Do not introduce excessive test suites or testing infrastructure without a real need.

Do not claim that something was tested unless the relevant checks were actually performed.

## 8. Security

Security must never be treated as optional.

- Enforce authentication and authorization on protected backend routes.
- Never trust frontend permission checks alone.
- Hash passwords securely.
- Protect sensitive information.
- Validate incoming requests.
- Use environment variables for secrets.
- Never expose credentials, tokens, or sensitive data in logs or responses.

## 9. UI Development

- Follow `ui/design.md` and the available Google Stitch designs.
- Maintain consistent visual styles and reusable components.
- Ensure responsive behavior.
- Prioritize accessibility and usability.
- Avoid introducing unnecessary UI libraries.
- Do not invent unrelated features or redesign existing screens without a reason.

If a design is missing or ambiguous, use consistent existing patterns and ask when the decision materially affects the user experience.

## 10. Architectural Decisions

Use `docs/adr/` to record significant architectural decisions.

Create or update an ADR when a decision materially changes:

- System architecture.
- Technology choices.
- Database design.
- Authentication or security approach.
- Important integration boundaries.

Routine implementation decisions do not require ADRs.


## 11. Completion Summary

After completing a task, provide a concise summary containing:

- What was implemented.
- Important files changed.
- Checks and tests performed.
- Any remaining issues or decisions requiring attention.

Always be transparent about incomplete work.

---
