# PSE Email Client changelog

Release notes are shown when checking for an update and after an update is installed. Dates in automatically recorded merge entries use UTC. The repository keeps the complete history; the single PHP file bundles the latest notes for offline use.

## 2.18.16 (2026-12-30)

- Right-click any mailbox email to access the same eight export formats as the preview toolbar, without opening or marking the email read. The clicked email is exported even if another is currently selected.

### Merged changes
- 2026-12-30: [#16](https://github.com/ziobit/PSE-Email-Client/pull/16) — PSE 2\.18\.16: export emails from their context menu. Commit [9c95b2a](https://github.com/ziobit/PSE-Email-Client/commit/9c95b2a3044829c1b23414f8579c5a44d6a68490). <!-- pse-pr:ziobit/PSE-Email-Client#16 -->

## 2.18.15 (2026-12-09)

- Separate settings control confirmation for moving one email to Trash, moving multiple emails to Trash, and permanently deleting from Trash. All three start enabled for new and existing accounts. Dedicated cleanup safeguards are unchanged.

### Merged changes
- 2026-12-09: [#15](https://github.com/ziobit/PSE-Email-Client/pull/15) — PSE 2\.18\.15: separate deletion confirmations. Commit [b555533](https://github.com/ziobit/PSE-Email-Client/commit/b5555333752727263b145c4da36c29c1bc2e5790). <!-- pse-pr:ziobit/PSE-Email-Client#15 -->

## 2.18.14 (2026-12-09)

- Error notifications stay open until dismissed with their own close button. Informational, warning and success messages keep their existing timer.
- Compose text and highlight colors apply at the typing cursor even when no text is selected. Existing text can still be selected and recolored.

### Merged changes
- 2026-12-09: [#14](https://github.com/ziobit/PSE-Email-Client/pull/14) — PSE 2\.18\.14: keep errors visible and fix compose colors. Commit [aea821d](https://github.com/ziobit/PSE-Email-Client/commit/aea821d28d83b2a8f2f621e476968afc6d3aaf77). <!-- pse-pr:ziobit/PSE-Email-Client#14 -->

## 2.18.13 (2026-12-02)

### Merged changes

- 2026-12-02: [#13](https://github.com/ziobit/PSE-Email-Client/pull/13) — Open Outlook MSG files from Windows Explorer in PSE 2\.18\.13. Commit [11cce77](https://github.com/ziobit/PSE-Email-Client/commit/11cce773d344a8e93a856e75b49b3fb32902fa33). <!-- pse-pr:ziobit/PSE-Email-Client#13 -->

## 2.18.12 (2026-12-01)

- **Import MSG** in the left pane saves an Outlook email in the active account’s Inbox and immediately opens the imported copy in the reading pane. It preserves message dates, recipients, plain-text and HTML bodies, file attachments, and attached emails. The limit is 15 MB per MSG.

### Merged changes
- 2026-12-01: [#12](https://github.com/ziobit/PSE-Email-Client/pull/12) — Add Import MSG to the PSE Email sidebar \(2\.18\.12\). Commit [bde7c6a](https://github.com/ziobit/PSE-Email-Client/commit/bde7c6ab1947023d9558ebee2a2a87d9907ce525). <!-- pse-pr:ziobit/PSE-Email-Client#12 -->

## 2.18.11 (2026-10-12)

- Each account under Space used has a Clean button. Account cleanup previews email larger than 1, 5, 10, 20 or 50 MB, or a custom size, across all folders including Spam and Trash.
- Any date is the default. Choose older than 1, 3 or 6 months, or 1, 2, 3 or 5 years, or an inclusive custom date range with either endpoint optional. Dates follow the selected account timezone.
- Select individual messages, the current preview page or all matching messages. Deletion always requires `YES DELETE SELECTED`; messages already in Trash, or an IMAP account without Trash, are clearly marked for permanent deletion. Other messages move to Trash, which does not immediately free mailbox quota.
- Search and deletion run in cancellable batches. Server snapshots keep accounts, message identifiers and the confirmed selection isolated; retries resume that same selection. Deployment still requires only `index.php`.

### Merged changes
- 2026-10-12: [#11](https://github.com/ziobit/PSE-Email-Client/pull/11) — Release 2\.18\.11: clean accounts by email size and date. Commit [db07c4b](https://github.com/ziobit/PSE-Email-Client/commit/db07c4ba368ae2f4d38a5b0627e529e039e1a5b7). <!-- pse-pr:ziobit/PSE-Email-Client#11 -->

## 2.18.10 (2026-10-10)

- On mobile, the top-left application icon opens a native account selector when more than one email account is configured. It starts on the current account and uses the existing account switch-and-reload behavior.
- The icon stays decorative with a single account, and the desktop account badge menu stays available. The mobile picker prevents repeated switches while a request is pending and restores the current selection after a failure.

### Merged changes
- 2026-10-10: [#10](https://github.com/ziobit/PSE-Email-Client/pull/10) — Release 2\.18\.10: choose accounts from the mobile app icon. Commit [68f5ae2](https://github.com/ziobit/PSE-Email-Client/commit/68f5ae26a592f11725ab68f8218fc70669ff6b3a). <!-- pse-pr:ziobit/PSE-Email-Client#10 -->

## 2.18.9 (2026-10-10)

- Toggle buttons visibly return to unselected when tapped again, including on touch browsers that retain hover styling. Full screen, multiple selection, filters, calendar, layout and compose maximize buttons keep their visual and accessible state in sync.
- The footer unread filter and current-page/all-pages selection controls now toggle off on a second tap. Filter changes reset selection controls immediately, and outdated ID responses cannot reactivate cleared selections or select messages in another view.

### Merged changes
- 2026-10-10: [#9](https://github.com/ziobit/PSE-Email-Client/pull/9) — Release 2\.18\.9: toggle buttons turn off and reset their selected appearance. Commit [3b01489](https://github.com/ziobit/PSE-Email-Client/commit/3b01489dbd8c10c38936cbf52d4b6a7bd4f42b37). <!-- pse-pr:ziobit/PSE-Email-Client#9 -->

## 2.18.8 (2026-10-10)

- Mobile search fits in the top header row beside the avatar and action buttons. The field can shrink with a clipped placeholder, and editing frees the search icon's space for text.
- Portable email (.PSE) is the first option in the message Export menu, ahead of Original email (.eml).

### Merged changes
- 2026-10-10: [#8](https://github.com/ziobit/PSE-Email-Client/pull/8) — Release 2\.18\.8: fit mobile search at the top and put PSE export first. Commit [dd03726](https://github.com/ziobit/PSE-Email-Client/commit/dd037263a6fdb00fe525ed38ef7bc18097f6d6a8). <!-- pse-pr:ziobit/PSE-Email-Client#8 -->

## 2.18.7 (2026-10-10)

- Settings → Appearance now includes a full screen preference and enter/exit controls, remembered immediately in the current browser.
- Supported mobile browsers ask once whether to use full screen. Both answers are remembered; reopening with full screen preferred shows a header button to resume with the tap required by the browser.
- The first mobile prompt waits for local-file opening, update notices and other dialogs. Browser exits and failed requests keep the saved preference available for a later retry.

### Merged changes
- 2026-10-10: [#7](https://github.com/ziobit/PSE-Email-Client/pull/7) — Release 2\.18\.7: remembered full screen and first mobile prompt. Commit [1210237](https://github.com/ziobit/PSE-Email-Client/commit/121023793d6bda01d40e95329272ce1d7f4b0353). <!-- pse-pr:ziobit/PSE-Email-Client#7 -->

## 2.18.6 (2026-10-10)

- On phones, search now occupies its own full-width header row. The icon, text field, saved-search and clear buttons stay together without wrapping.
- Ultra Compact mode no longer reserves desktop logo space on mobile. The message area adjusts to the header height, keeping the footer navigation on screen.

### Merged changes
- 2026-10-10: [#6](https://github.com/ziobit/PSE-Email-Client/pull/6) — Release 2\.18\.6: fix mobile search layout. Commit [5aa5c86](https://github.com/ziobit/PSE-Email-Client/commit/5aa5c8657df4b3cc9fd68377ba96ea6230f2f967). <!-- pse-pr:ziobit/PSE-Email-Client#6 -->

## 2.18.5 (2026-10-10)

- Portable `.pse` email exports and downloaded compose drafts now let you choose the folder and file name, just like saving attachments, when the browser supports the native Save As dialog.
- Cancelling Save As stops before attachments are prepared. Browsers without the native dialog offer a file-name prompt and keep using normal downloads.
- Updates now run automated checks for mailbox synchronization, caching, deletions, cleanup, file opening and exports before merging changes.

### Merged changes
- 2026-10-10: [#5](https://github.com/ziobit/PSE-Email-Client/pull/5) — Release 2\.18\.5: Save As for PSE files and regression CI. Commit [8b7d197](https://github.com/ziobit/PSE-Email-Client/commit/8b7d19763a012c8a5acd7f779e9c75e1ab59fce5). <!-- pse-pr:ziobit/PSE-Email-Client#5 -->

## 2.18.4 (2026-10-07)

- Queuing a deletion immediately removes its rows from the visible folder, including after Gmail history has invalidated the page cache. Read/unread, restore and permanent-delete actions also update visible rows without relying on a cached page.
- Refreshed lists hide pending queued deletions until they are processed or undone. Optimistic cache updates preserve Gmail revision and view-filter metadata.
- Background list responses started before a mailbox action cannot replace the updated list. Multi-batch deletion keeps using its original folder when the user navigates elsewhere.

### Merged changes
- 2026-10-07: [#4](https://github.com/ziobit/PSE-Email-Client/pull/4) — Release 2\.18\.4: remove queued deletions from message lists immediately. Commit [327ab05](https://github.com/ziobit/PSE-Email-Client/commit/327ab059acf6f4f3d74f86278a4cafd1d2c668ec). <!-- pse-pr:ziobit/PSE-Email-Client#4 -->

## 2.18.3 (2026-10-06)

- Gmail accounts now save a per-account `historyId` checkpoint and request mailbox changes since the last successful sync. Unchanged message details, bodies and calendar entries are reused from cache.
- New mail, read/unread changes, moves, deletions and draft changes update the relevant folders. Background refresh preserves the visible Gmail page and filters, including changes that leave message counts unchanged.
- Expired Gmail history checkpoints rebuild the requested cached views safely. Interrupted, rate-limited or failed requests preserve the checkpoint and available cached messages for retry.
- Synchronization coordinates concurrent requests, keeps accounts isolated, and rejects stale cache writes. Local mailbox actions invalidate or update the corresponding cached messages.

### Merged changes
- 2026-10-06: [#3](https://github.com/ziobit/PSE-Email-Client/pull/3) — Release 2\.18\.3: incremental Gmail sync using historyId. Commit [67f3814](https://github.com/ziobit/PSE-Email-Client/commit/67f3814f059b21a71f0bb28d604d3ef79763775b). <!-- pse-pr:ziobit/PSE-Email-Client#3 -->

## 2.18.2 (2026-10-06)

- Opening a `.pse` file requests the existing PWA window without reloading it on browsers supporting the Launch Handler API. Multiple files opened together share one window.
- A new file-launch window goes directly to its local files. Startup folder/message syncing, queued mailbox work, polling, and message prefetch stay paused until Open mailbox or Refresh is chosen. Password sign-in preserves this behavior.
- Folder cleanup now shows a progress bar, spinner, processed counts, estimated finish time, and Cancel. Estimates adjust after completed batches. Cancellation stops future batches after the current request finishes and preserves the remaining selection for a confirmed resume.

### Merged changes
- 2026-10-06: [#2](https://github.com/ziobit/PSE-Email-Client/pull/2) — Release 2\.18\.2: fast PSE file launches and cancellable cleanup progress. Commit [788bd22](https://github.com/ziobit/PSE-Email-Client/commit/788bd224ffc871018c9040c4db0bd738dd8c55c5). <!-- pse-pr:ziobit/PSE-Email-Client#2 -->

## 2.18.1 (2026-10-06)

- Added this changelog and automatic maintenance after every merge into `main`, including GitHub merge, squash, and rebase merges.
- Each merge publishes a new app version automatically if its changes do not already include a higher version number.
- The update dialog presents release notes before installation and again after a successful update. Notes are pinned to the same source revision as the downloaded PHP file.
- The PHP file includes bundled release notes so deployment continues to require only `index.php`.

### Sent, folder cleanup and Windows files

- Sent-folder rows and calendar entries show recipient names and addresses, with Cc/Bcc fallback when To is empty. Sender details remain available for replies and sender filtering.
- Added a red cleanup bin after each folder's unread count. Choose one week, one month, two months, all messages, or a custom date; cutoff dates are inclusive and displayed in the configured account timezone.
- Folder cleanup previews all matching messages and always requires typing `YES DELETE ALL`. Server snapshots bind the operation to the account, folder, selected messages, and destination; batches can resume after a failed request.
- Cleanup normally moves messages to Trash. Cleaning Trash, or an IMAP account without a detected Trash folder, deletes permanently; the confirmation explains which operation applies.
- Added black-cat application and document icons, a Windows `.ico`, portable `.pse` email and draft files, and local-file opening with Reply, Reply all, Forward, and Edit copy.
- Added Windows app installation, `.pse` association, and icon setup instructions in `README-Windows-PSE.md`.

### Merged changes
- 2026-10-06: [#1](https://github.com/ziobit/PSE-Email-Client/pull/1) — Release 2\.18\.1: Sent recipients, folder cleanup, PSE files and update changelog. Commit [cb02eff](https://github.com/ziobit/PSE-Email-Client/commit/cb02eff140abe81ab3d5d8dc0a3d40f1893f8ee5). <!-- pse-pr:ziobit/PSE-Email-Client#1 -->
