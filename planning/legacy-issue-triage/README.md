# Legacy issue triage handoff

This review covers the 92 open issues in the [November 29 manifest](../legacy-issue-manifest-2026-11-29.json). Reviewers used [monorepo main at d822007](https://github.com/ui-router/ui-router/tree/d822007f7024d12c0f2693fc1ab03256acc13884), issue discussions and the releases cited in each report. A “Close candidate” is a recommendation for the legacy ticket. For duplicates, the underlying work stays open in the linked tracker.

Follow the [migration plan](../ISSUE_MIGRATION_PLAN.md) for the order of operations and repository status. Record the destination issue or closure comment in the Outcome column of each batch report.

## Work assignments

| Review | Source repositories | Issues |
|---|---|---:|
| [AngularJS tracker](angularjs.md) | `angular-ui/ui-router`, including Angular and Core reports filed there | 22 |
| [Angular and Angular Hybrid](angular.md) | `angular`, `angular-hybrid`, `sample-app-angular`, `sample-app-angular-hybrid` | 26 |
| [React and Redux](react.md) | `react`, `react-hybrid`, `redux` | 24 |
| [Core, Visualizer and tools](core-and-tools.md) | `core`, `visualizer`, `sample-app-angularjs`, `publish-scripts` | 20 |

All short repository names belong to `ui-router`. The remaining source repositories, `dsr`, `rx`, `sticky-states` and `sample-app-react`, had zero open issues.

## Closure shortlist

Each manifest URL appears once across the four reports. The plan calls for **18 closure candidates**, **40 issues to keep open**, and **34 that need verification and should stay open in the meantime**. The batch reports link to the supporting evidence for each row.

| Legacy issue | Basis for closure or answer to include |
|---|---|
| [angular-ui/ui-router#3831](https://github.com/angular-ui/ui-router/issues/3831) | A thank-you note acknowledged by the maintainer. |
| [angular-ui/ui-router#3844](https://github.com/angular-ui/ui-router/issues/3844) | Cross-link the missing legacy README link to open #3823 and carry over the suggested replacement tag. |
| [angular-ui/ui-router#3845](https://github.com/angular-ui/ui-router/issues/3845) | Answer the Angular API question with the injected UIRouterGlobals example. |
| [angular-ui/ui-router#3848](https://github.com/angular-ui/ui-router/issues/3848) | Angular 16.1.0 shipped standalone component lazy loading. |
| [angular-ui/ui-router#3849](https://github.com/angular-ui/ui-router/issues/3849) | The maintainer answered the maintenance question. Point readers to the current repository. |
| [angular-ui/ui-router#3851](https://github.com/angular-ui/ui-router/issues/3851) | The reported enumerable array-property crash reproduces on Core 6.1.0. The fix shipped in 6.1.1. |
| [ui-router/angular#1013](https://github.com/ui-router/angular/issues/1013) | Duplicate of open Core #848. Preserve Core #848 for the live type mismatch. |
| [ui-router/sample-app-angular#332](https://github.com/ui-router/sample-app-angular/issues/332) | The maintained sample compiles and its 13 browser tests pass with its checked-in TypeScript configuration. |
| [ui-router/sample-app-angular#337](https://github.com/ui-router/sample-app-angular/issues/337) | Same declaration diagnostics as #332. Link its explanation and the passing build. |
| [ui-router/sample-app-angular#338](https://github.com/ui-router/sample-app-angular/issues/338) | The reporter confirmed the download failure was a proxy configuration problem. |
| [ui-router/sample-app-angular-hybrid#381](https://github.com/ui-router/sample-app-angular-hybrid/issues/381) | IE10 is outside the documented browser set of the maintained Angular 22 sample. |
| [ui-router/sample-app-angular-hybrid#558](https://github.com/ui-router/sample-app-angular-hybrid/issues/558) | Current sample CI exercises the two routes reported missing from the registry. |
| [ui-router/react-hybrid#48](https://github.com/ui-router/react-hybrid/issues/48) | A participant confirmed that the corrected named-view configuration works. Include the example. |
| [ui-router/react-hybrid#49](https://github.com/ui-router/react-hybrid/issues/49) | Point to the runnable example in the requested 0.2.0 tag. |
| [ui-router/react-hybrid#244](https://github.com/ui-router/react-hybrid/issues/244) | Release 0.3.11 corrected the React 16 peer range on the affected line. |
| [ui-router/react-hybrid#573](https://github.com/ui-router/react-hybrid/issues/573) | Explain AngularJS state-hook injection and link the reporter’s working annotation. |
| [ui-router/redux#4](https://github.com/ui-router/redux/issues/4) | Include the resolve and dispatch example and how to access the store without importing a singleton. |
| [ui-router/visualizer#32](https://github.com/ui-router/visualizer/issues/32) | The exact plugin call type-checked with published Angular 22.0.0, Core 6.1.2 and Visualizer 7.2.1. |

## Instructions for a reviewer taking over a batch

1. Use the linked report as your worklist and the original issue URL as its identifier. Read the body, all replies, linked fixes and any new activity since the snapshot. Summarize what would satisfy the original report. A later comment may raise a separate unresolved symptom.
2. Check the affected package, including reports filed in the wrong legacy tracker. For bugs, use a focused reproduction or regression test when practical. Record the versions tested, the expected result and what happened. For a claimed fix, check the actual release available to users. For feature requests, verify whether the requested capability exists and addresses the use case.
3. Mark **Keep open** for an actionable bug or an outstanding feature, documentation or release request. Mark **Needs verification** when the decision depends on a reproduction, a support commitment, a private confirmation or missing context. Leave both groups open. A last-update date, a workaround, or an unanswered request for details cannot by itself settle relevance.
4. Mark **Close candidate** when affirmative evidence covers the report. Cite the shipped fix, working answer, explicit absence of a request, or open canonical issue. For a possible duplicate, compare symptoms and scope, preserve unique reproduction details, and identify which ticket stays open. A shared error message is insufficient.
5. Return one row per manifest URL with the decision, evidence links and the next concrete action. Distinguish a successful local check from a reporter’s result or a source-code inference. Keep security reports open while a maintainer verifies any outstanding concern privately.

## Maintainer review

Move the open work first, then revisit the **Close candidate** rows. Recheck the evidence against the latest comments before acting. For a shipped fix, give the package and minimum verified version. For a support question, include the working answer or example. For a duplicate, link the canonical ticket and carry over unique details before closing the copy. If a candidate fails any of those checks, return it to **Needs verification**.

The **Keep open** and **Needs verification** rows form the follow-on migration worklist. Record the destination URL against the legacy issue when a transfer or cross-organization move is actually completed.
