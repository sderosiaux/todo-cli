# todo-cli

A full-featured command-line todo application built with Bun and TypeScript.

## The Story: Built by AI Orchestration

This project wasn't just coded—it was **orchestrated**. Built using an AI agent framework that enforces disciplined delivery through mandatory gates and checkpoints, this todo-cli demonstrates what structured AI-assisted development looks like.

### How It Was Built

The entire application was created in approximately **19 minutes** across 6 phases, with mandatory quality gates that had to pass before proceeding:

```
Phase 0: Mission Analysis        → Gate G0: Mission confirmed
Phase 1: Test Specification      → Gate G1: Tests exist and run
Phase 2: Core Implementation     → Gate G2: All tests pass
Phase 3: Advanced Features       → Gate G2: All tests pass
Phase 4: Security Review         → Gate G3: No critical vulnerabilities
Phase 5: Edge Case Analysis      → Gate G4: Breaking scenarios documented
```

### The Orchestrator Approach

The key insight: **tests come first, not last**.

Before writing a single line of implementation code:
- 59 test cases were written across 4 test files
- Tests were run (and failed, as expected—no implementation existed yet)
- Only after Gate G1 passed did implementation begin

This test-first discipline meant:
- Implementation was guided by clear specifications
- Every feature had coverage from the start
- 71/71 tests passing at completion

### Quality Gates

Each phase had mandatory checkpoints:

| Gate | Requirement | How It Was Verified |
|------|-------------|---------------------|
| G0 | Mission confirmed | User approved scope |
| G1 | Tests exist and run | `bun test` executed (expected failures) |
| G2 | All tests pass | `bun test` → 71/71 passing |
| G3 | Security review | Automated security analyzer found 0 critical issues |
| G4 | Edge cases reviewed | Breaking scenarios documented |

### What the Security Review Found

An automated security analyzer examined all 12 TypeScript files and found:
- **0 Critical** vulnerabilities
- **0 High** severity issues
- **3 Medium** issues (JSON validation, input sanitization, DoS potential)
- **3 Low** issues (integer overflow edge case, race condition, info disclosure)

All findings were documented with remediation guidance.

### What the Edge Case Analysis Revealed

A "what breaks this?" analysis identified:
- **Concurrent writes** can corrupt the JSON store (no file locking)
- **ID collisions** if someone manually edits nextId in the JSON
- **Memory exhaustion** with 10,000+ todos
- **Timezone drift** when users travel

These aren't bugs—they're documented tradeoffs. The architecture chose:
- **JSON file** → Zero dependencies, human-readable (gave up: ACID, concurrency)
- **In-memory cache** → Fast reads (gave up: multi-process consistency)

### The Audit Trail

Every decision, every phase, every outcome was documented:

```
.orchestrator/todo-cli/
├── 00-mission.md           # Mission scope and constraints
├── 01-phase-1.md           # Test specification plan
├── 01-phase-2.md           # Core implementation plan
├── 01-phase-3.md           # Advanced features plan
├── 02-results-0.md         # Mission analysis results
├── 02-results-1.md         # Test spec results (59 tests)
├── 02-results-2.md         # Core implementation results
├── 02-results-3.md         # Advanced features results
├── 02-results-4.md         # Security review findings
├── 02-results-5.md         # Edge case analysis
├── 03-checkpoint.md        # Current state + resume info
└── 04-final-report.md      # Complete summary
```

## Features

### Basic CRUD
- **add** - Create todos with projects, tags, priorities, due dates
- **list** - Filter by project, tag, priority, due date
- **complete** - Mark done (auto-generates next instance for recurring)
- **delete** - Remove with confirmation
- **edit** - Update any field
- **show** - Detailed view of a single todo

### Advanced
- **Recurring tasks** - Daily, weekly, monthly, or custom intervals
- **Relative dates** - `tomorrow`, `+3d`, `next week`
- **Priorities** - low, medium, high, critical (color-coded)
- **Statistics** - Completion rates, overdue counts

## Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/todo-cli.git
cd todo-cli

# Install Bun (if not installed)
curl -fsSL https://bun.sh/install | bash

# Install dependencies
bun install

# Run directly
bun run src/index.ts help

# Or link globally
bun link
todo help
```

## Usage

```bash
# Add todos
todo add "Buy groceries"
todo add "Daily standup" -p work -d tomorrow -P high --recurring daily
todo add "Weekly review" -p personal --recurring weekly --day monday

# List and filter
todo list                          # All active todos
todo list -p work                  # Filter by project
todo list -t urgent                # Filter by tag
todo list --due today              # Due today
todo list -P critical --sort dueDate

# Complete and manage
todo complete 1                    # Marks complete, generates next for recurring
todo edit 2 --title "Updated" -P critical
todo show 3                        # Detailed view
todo delete 4 --force

# Statistics
todo stats
```

## Technical Details

- **Runtime**: Bun 1.3.4
- **Language**: TypeScript (strict mode)
- **Storage**: JSON file at `~/.todos.json`
- **Dependencies**: Zero runtime dependencies (only dev types)

## Tests

```bash
bun test
```

**Result**: 71 tests, 125 expect() calls, 0 failures

## Known Limitations

Documented tradeoffs for a local CLI tool:

1. **Single-user only** - No file locking for concurrent access
2. **Memory-bound** - All todos loaded into memory
3. **Local timezone** - Dates stored in local time

## License

MIT

---

*This project demonstrates AI-orchestrated development with mandatory quality gates. The orchestrator framework enforces test-first discipline, security review, and edge case analysis as non-negotiable steps in the delivery process.*
