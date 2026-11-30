# Migrate the legacy UI-Router issues

Move open work into `ui-router/ui-router`, archive the 16 source repositories, then start fixing the backlog. The cutover is complete when maintainers can find each unresolved report in a monorepo package queue and contributors can follow their original issue to its outcome.

The [November 29, 2026 inventory](legacy-issue-manifest-2026-11-29.json) contains **92 issues**. The proposed split is **74 to move** (40 actionable, 34 needing verification) and **18 to consider closing**. This includes moving the [Lit integration request](https://github.com/ui-router/core/issues/847) so the outstanding publishing decision has a home in the monorepo. The [four review batches](legacy-issue-triage/README.md) contain the evidence, next checks and a place to record what happened to every issue.

## Order of operations

- [ ] **Direct new reports to the monorepo.** Update the README and issue chooser in each legacy repo to point to the [monorepo issue forms](https://github.com/ui-router/ui-router/issues/new/choose). Leave the trackers writable through reconciliation. Refresh the list of open issues against the snapshot and add new or reopened reports to the appropriate review batch.
- [ ] **Move the 58 open issues under the `ui-router` organization.** Use GitHub’s native transfer while the issue is open. This preserves the discussion and redirects the original URL. Labels carry over only when their names match in the destination. [GitHub issue transfer documentation](https://docs.github.com/en/issues/tracking-your-work-with-issues/administering-issues/transferring-an-issue-to-another-repository)
- [ ] **Recreate the 16 open issues from `angular-ui/ui-router`.** Native transfer requires a common owner. Search the destination for the source URL first so a retry or an existing equivalent report does not create a duplicate. Credit the original reporter and retain the reproduction, relevant discussion, and links to related PRs. Verify the destination, post its link on the original issue, then close the original as migrated. Both threads should point to each other.
- [ ] **Verify each destination as it lands.** Apply the owning `pkg:*` label or labels and check the issue appears in the package queue. The [routing workflow](../.github/workflows/issue-packages.yml) handles newly opened issues, and transferred reports can lack the form fields it reads. Route by the affected code. For example, the [AngularJS date-parameter report](https://github.com/angular-ui/ui-router/issues/3816) belongs in Core. For the 34 uncertain cases, carry over the next check in the batch report. Record the destination link in the row’s **Outcome** column.
- [ ] **Recheck the 18 closure candidates.** Read any new replies. Give the fixed version, working answer, or other evidence that settles the report. For a duplicate, first move the issue that will stay open, preserve any unique details there, and link the duplicate to that destination. For example, transfer [Core #848](https://github.com/ui-router/core/issues/848) before closing [Angular #1013](https://github.com/ui-router/angular/issues/1013). Record the closure comment in **Outcome**. Move any candidate whose evidence falls short.
- [ ] **Reconcile and archive each repository.** Scan again for new or reopened issues, including in repositories that started with zero. Check open PRs for fixes or reproductions and link them from their destination issues. Confirm every source issue has a destination or an evidenced closure. Before archiving, follow the [repository transition requirements](POST_MIGRATION_PROGRAM.md#p06-and-p07-release-observation-and-repository-transition). After the agreed stable-release observation window, record the new issue and PR links, redirect text, and release/history check for that repository. Obtain its maintainer approval, then archive and record the date below. If approval is pending, leave the tracker status at “issues reconciled”. Archiving makes issues, PRs and comments read-only. [GitHub repository archival](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories)
- [ ] **Start fixes after all 16 repositories are archived.** Prioritize from the monorepo package queues. Maintainers can pick up confirmed bugs and investigate the reports marked **Needs verification** there.

## Repository tracker

Counts below are the starting plan. Update the status as each repo progresses through intake redirected, issues reconciled, and archived (date). Use the linked batch for individual outcomes. Leave the dated inventory as the original snapshot.

| Source repository | Open at snapshot | Move | Review for closure | Status |
|---|---:|---:|---:|---|
| [ui-router/core](legacy-issue-triage/core-and-tools.md#ui-routercore) | 6 | 6 | 0 | Pending |
| [angular-ui/ui-router](legacy-issue-triage/angularjs.md) | 22 | 16 | 6 | Pending |
| [ui-router/angular](legacy-issue-triage/angular.md#ui-routerangular) | 6 | 5 | 1 | Pending |
| [ui-router/angular-hybrid](legacy-issue-triage/angular.md#ui-routerangular-hybrid) | 4 | 4 | 0 | Pending |
| [ui-router/react](legacy-issue-triage/react.md#ui-routerreact) | 6 | 6 | 0 | Pending |
| [ui-router/react-hybrid](legacy-issue-triage/react.md#ui-routerreact-hybrid) | 13 | 9 | 4 | Pending |
| [ui-router/redux](legacy-issue-triage/react.md#ui-routerredux) | 5 | 4 | 1 | Pending |
| [ui-router/visualizer](legacy-issue-triage/core-and-tools.md#ui-routervisualizer) | 10 | 9 | 1 | Pending |
| [ui-router/dsr](https://github.com/ui-router/dsr/issues) | 0 | 0 | 0 | Pending |
| [ui-router/rx](https://github.com/ui-router/rx/issues) | 0 | 0 | 0 | Pending |
| [ui-router/sticky-states](https://github.com/ui-router/sticky-states/issues) | 0 | 0 | 0 | Pending |
| [ui-router/sample-app-angularjs](legacy-issue-triage/core-and-tools.md#ui-routersample-app-angularjs) | 3 | 3 | 0 | Pending |
| [ui-router/sample-app-angular](legacy-issue-triage/angular.md#ui-routersample-app-angular) | 7 | 4 | 3 | Pending |
| [ui-router/sample-app-angular-hybrid](legacy-issue-triage/angular.md#ui-routersample-app-angular-hybrid) | 9 | 7 | 2 | Pending |
| [ui-router/sample-app-react](https://github.com/ui-router/sample-app-react/issues) | 0 | 0 | 0 | Pending |
| [ui-router/publish-scripts](legacy-issue-triage/core-and-tools.md#ui-routerpublish-scripts) | 1 | 1 | 0 | Pending |
| **Total** | **92** | **74** | **18** | |
