# Monorepo migration

Use the [issue migration and archival plan](ISSUE_MIGRATION_PLAN.md) to track the cutover for all 16 source repositories. The [triage reports](legacy-issue-triage/README.md) record each issue’s recommendation and eventual outcome. The [original inventory](legacy-issue-manifest-2026-11-29.json) captures the 92 issues open on November 29, 2026.

| Migration document | What it covers |
|---|---|
| [Post-migration program](POST_MIGRATION_PROGRAM.md) | Engineering milestones after the source import and the remaining repository transitions |
| [Documentation rebuild specification](DOCUMENTATION_SPEC.md) | Scope and acceptance criteria for consolidating the documentation sites |
| [Independent package release plan](RELEASE_PLEASE_PLAN.md) | Release proposals and publishing for individual monorepo packages |
| [Release Please compatibility check](RELEASE_PLEASE_COMPATIBILITY.md) | Experiments with package history, dependency ranges, and the shared lockfile |
| [React Hybrid tag restoration](REACT_HYBRID_3_TAG_RESTORATION.md) | How the 3.0.0 tag and its upstream ancestry were restored after import |

The [pre-cleanup Git tree](https://github.com/ui-router/ui-router/tree/82bbde2ab696c6acc431de916429db8bcca28f3c) preserves the original migration specification and acceptance records. For day-to-day release operations, see the [release instructions](../README.md#releases) and [Release Please setup guide](../planning/RELEASE_PLEASE_SETUP.md).
