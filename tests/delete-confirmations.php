<?php
declare(strict_types=1);

$source = file_get_contents(dirname(__DIR__) . '/index.php');
function check(bool $condition, string $message): void
{
  if (!$condition) throw new RuntimeException($message);
}

foreach (['pseDefaults', 'pseAccountSettingKeys', 'pseAccountDefaults', 'pseSafeAccountId',
  'pseNewAccountId', 'pseNormalizeLegacyAppTitle', 'pseNormalizeSettings', 'pseBulkMessages'] as $name) {
  check((bool)preg_match('/^function ' . $name . '\(.*?^}/ms', $source, $match), 'Missing ' . $name);
  eval($match[0]);
}

function pseSpecialFolder(array $settings, string $special): string
{
  return ['trash' => 'TRASH', 'inbox' => 'INBOX'][$special];
}
function pseIsGmailAccount(array $settings): bool { return true; }
function pseGmailBulkMessages(array $settings, array $uids, string $operation, string $confirmation): int
{
  return count($uids);
}
function expectBlocked(callable $action, string $message): void
{
  try {
    $action();
  } catch (RuntimeException $error) {
    check(strpos($error->getMessage(), $message) !== false, 'Unexpected rejection: ' . $error->getMessage());
    return;
  }
  throw new RuntimeException('Expected rejection: ' . $message);
}

$keys = ['confirm_delete_single', 'confirm_delete_multiple', 'confirm_delete_forever'];
foreach ([[], ['confirm_delete_messages' => false], ['accounts' => ['legacy' => ['id' => 'legacy', 'confirm_delete_messages' => false]]]] as $old) {
  $settings = pseNormalizeSettings($old);
  foreach ($keys as $key) {
    check($settings[$key] === true, 'Fresh and upgraded accounts both enable ' . $key);
  }
}
$settings = pseNormalizeSettings([
  'active_account_id' => 'first',
  'accounts' => ['first' => ['id' => 'first', 'confirm_delete_forever' => false], 'second' => ['id' => 'second']]
]);
check($settings['confirm_delete_forever'] === false && $settings['confirm_delete_multiple'] === true, 'A saved opt-out is independent.');
check($settings['accounts']['second']['confirm_delete_forever'] === true, 'A separate account keeps its default.');
expectBlocked(fn() => pseBulkMessages([], 'TRASH', ['msg1'], 'delete_forever'), 'Confirm permanent deletion');
expectBlocked(fn() => pseBulkMessages($settings, 'INBOX', ['msg1'], 'delete_forever'), 'only from the Trash folder');
check(pseBulkMessages([], 'TRASH', ['msg1'], 'delete_forever', 'DELETE FOREVER') === 1, 'Confirmed deletion passes to provider.');
check(pseBulkMessages($settings, 'TRASH', ['msg1'], 'delete_forever') === 1, 'Deliberate opt-out passes to provider.');
check(pseBulkMessages([], 'TRASH', ['msg1'], 'restore') === 1, 'Restore is not a deletion.');
echo "PASS: account defaults, upgrade defaults, independent opt-outs, and Trash safeguard.\n";
