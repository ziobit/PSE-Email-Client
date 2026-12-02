<?php
declare(strict_types=1);

// A synthetic Outlook email with FAT and mini-FAT streams, an attached file and a nested email.
$source = file_get_contents(dirname(__DIR__) . '/index.php');
$begin = strpos($source, 'function pseEncodeHeader(');
$end = strpos($source, 'function pseNormalizeRecipients(', $begin);
eval(substr($source, $begin, $end - $begin));
const PSE_MAX_ATTACHMENT_BYTES = 15728640;
define('PSE_DATA_DIR', sys_get_temp_dir() . '/pse-msg-' . bin2hex(random_bytes(8)));
define('PSE_UPLOAD_DIR', PSE_DATA_DIR . '/uploads');
function check($ok, string $why): void { if (!$ok) throw new RuntimeException($why); }
function fails(callable $call, string $expected): void {
  try { $call(); } catch (RuntimeException $error) {
    check(stripos($error->getMessage(), $expected) !== false, $error->getMessage());
    return;
  }
  throw new RuntimeException('Expected an error containing ' . $expected);
}
function pseIsGmailAccount($settings) { return $settings['account_type'] === 'gmail'; }
function pseGoogleApi($settings, $method, $path, $query, $data) {
  global $writes;
  $writes[] = [$method, $path, $query, $data];
  return ['id' => 'fixture-id'];
}
function pseBase64UrlEncode($bytes) { return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '='); }
function pseOpenImap($settings, $folder) { check($folder === 'INBOX', 'IMAP opened wrong folder'); return 'imap'; }
function pseImapBase($settings) { return '{fixture}'; }
const FT_UID = 1;
$inbox = [8 => "Message-ID: <fixture@example.test>\r\n"];
$visible = true;
function imap_num_msg($imap) { return count($GLOBALS['inbox']); }
function imap_uid($imap, $seq) { return array_keys($GLOBALS['inbox'])[$seq - 1]; }
function imap_ping($imap) { return true; }
function imap_fetchheader($imap, $uid, $flags) {
  check($flags === FT_UID, 'Header lookup uses a UID');
  return $GLOBALS['inbox'][$uid];
}
function imap_append($imap, $folder, $raw, $flags, $date) {
  global $writes;
  $writes[] = [$folder, $raw, $flags, $date];
  if ($GLOBALS['visible']) {
    $GLOBALS['inbox'][42] = explode("\r\n\r\n", $raw, 2)[0] . "\r\n";
    $GLOBALS['inbox'][43] = "Message-ID: <fixture@example.test>\r\nSubject: Fixture subject\r\n";
  }
  return true;
}
function imap_close($imap) {}
function pseEnsureStorage() { pseEnsureDirectory(PSE_UPLOAD_DIR); }
function pseEnsureDirectory($path) { if (!is_dir($path)) mkdir($path, 0700, true); }
function pseWriteJson($path, $data) { file_put_contents($path, json_encode($data)); }
function pseReadJson($path) { return json_decode(file_get_contents($path), true); }
function pseAttachmentUploadDirectory($id) { return PSE_UPLOAD_DIR . '/' . $id; }
function pseAttachmentUploadManifest($settings, $id, $complete) {
  global $manifest;
  check($id === 'fixture' && $complete && $settings['account_id'] === 'one', 'Staging must verify account ownership and completion');
  return $manifest;
}
function pseCleanupMessageAttachmentUploads($settings, $data) {
  foreach ($data['attachments'] as $attachment) {
    $dir = pseAttachmentUploadDirectory($attachment['uploadId']);
    if (is_dir($dir)) pseDeleteDirectoryTree($dir);
  }
}
function pseDeleteDirectoryTree($dir) {
  foreach (glob($dir . '/*') ?: [] as $f) { if (is_dir($f)) pseDeleteDirectoryTree($f); else unlink($f); }
  rmdir($dir);
}
function pseMailCacheInvalidateFolderLists($settings, $folder) {}
function pseMailCacheFoldersFile($settings) { return 'folders'; }
function pseGmailHistoryRemoveFile($file) {}

$file = file_get_contents(__DIR__ . '/fixtures/outlook-email.msg');
$message = pseMsgConvert($file);
$raw = $message['raw'];
check($message['timestamp'] === strtotime('2026-12-01T01:00:00Z') && !$message['seen'], 'MSG timestamp and unread flag');
foreach (['sender@example.test', 'recipient@example.test', 'reply@example.test', '<fixture@example.test>',
  base64_encode('Fixture text'), base64_encode('<html><p>Fixture HTML</p></html>'), 'sample.bin',
  chunk_split(base64_encode(str_repeat(chr(165), 5000))), 'message/rfc822', 'forward.eml', base64_encode('Nested message body')] as $value) {
  check(strpos($raw, $value) !== false, 'MIME content missing: ' . substr($value, 0, 60));
}
fails(function () { pseMsgConvert('ordinary text'); }, 'Outlook');
fails(function () use ($file) { pseMsgConvert(substr($file, 0, 1024)); }, 'invalid storage');
$contact = str_replace(implode("\0", str_split('IPM.Note')), implode("\0", str_split('IPM.Task')), $file);
fails(function () use ($contact) { pseMsgConvert($contact); }, 'item type');
$settings = ['account_type' => 'gmail', 'account_id' => 'one'];
$writes = [];
$request = ['accountId' => 'one', 'operation' => str_repeat('b', 32), 'uploadId' => 'fixture'];
try {
  fails(function () use ($settings, $request) { pseImportMsg($settings, ['accountId' => 'two'] + $request); }, 'changed');
  pseEnsureDirectory(pseAttachmentUploadDirectory('fixture'));
  file_put_contents(pseAttachmentUploadDirectory('fixture') . '/000000.part', $file);
  $manifest = ['totalChunks' => 1, 'sha256' => hash('sha256', $file)];
  check(pseImportMsg($settings, $request) === 'fixture-id', 'Gmail returns the inserted ID for opening');
  check(pseImportMsg($settings, $request) === 'fixture-id', 'A replay returns the same Gmail ID');
  check(count($writes) === 1, 'Retry must not duplicate the import');
  [$method, $path, $query, $data] = $writes[0];
  check($method === 'POST' && $path === 'messages' && $query === ['internalDateSource' => 'dateHeader'], 'Gmail insert endpoint');
  check($data['labelIds'] === ['INBOX', 'UNREAD'], 'Gmail destination and flag');
  check(strpos(base64_decode(strtr($data['raw'], '-_', '+/')), 'forward.eml') !== false, 'Gmail receives the complete converted email');
  $settings['account_type'] = 'imap';
  $saved = pseAppendImportedMsg($settings, $message);
  check($saved['uid'] === '42', 'Open the imported copy when concurrent deliveries have the same subject and Message-ID');
  check($writes[1] === ['{fixture}INBOX', 'X-PSE-Import-ID: ' . $saved['marker'] . "\r\n" . $raw, '', '01-Dec-2026 01:00:00 +0000'], 'IMAP destination, marker, bytes, flags and date');

  $visible = false;
  $request['operation'] = str_repeat('c', 32);
  pseEnsureDirectory(pseAttachmentUploadDirectory('fixture'));
  file_put_contents(pseAttachmentUploadDirectory('fixture') . '/000000.part', $file);
  check(pseImportMsg($settings, $request) === '', 'A delayed UID still records a successful append');
  $inbox[44] = explode("\r\n\r\n", $writes[2][1], 2)[0] . "\r\n";
  unset($request['uploadId']);
  check(pseImportMsg($settings, $request) === '44', 'Resolve the delayed UID without uploading again');
  check(pseImportMsg($settings, $request) === '44' && count($writes) === 3, 'A replay uses the saved UID and never appends again');
  $digest = hash('sha256', $file);
  $lookup = ['accountId' => 'one', 'operation' => $digest, 'lookupOnly' => true];
  check(pseImportMsg($settings, $lookup) === null, 'Checking a new MSG never writes to the mailbox');
  $contentRequest = ['accountId' => 'one', 'operation' => $digest, 'uploadId' => 'fixture'];
  $stage = static function () use ($file): void {
    pseEnsureDirectory(pseAttachmentUploadDirectory('fixture'));
    file_put_contents(pseAttachmentUploadDirectory('fixture') . '/000000.part', $file);
  };
  $stage();
  fails(function () use ($settings, $contentRequest) {
    pseImportMsg($settings, ['operation' => str_repeat('a', 64)] + $contentRequest);
  }, 'contents changed');
  check(count($writes) === 3, 'A digest mismatch fails before the mailbox write');
  $visible = true;
  // Add a new UID beyond the existing messages for the simulated append.
  $inbox = [8 => "Message-ID: <fixture@example.test>\r\n"];
  $stage();
  check(pseImportMsg($settings, $contentRequest) === '42', 'An initial content-based import opens the appended mail');
  pseDeleteDirectoryTree(PSE_UPLOAD_DIR);
  check(pseImportMsg($settings, $lookup) === '42', 'A later launch reopens the original after upload cleanup');
  $stage();
  check(pseImportMsg($settings, $contentRequest) === '42' && !is_dir(pseAttachmentUploadDirectory('fixture')),
    'A second staged upload that races the first one reuses the receipt and releases its upload');
  check(count($writes) === 4, 'Repeated opens append exactly once');
  $other = ['account_type' => 'imap', 'account_id' => 'two'];
  check(pseImportMsg($other, ['accountId' => 'two'] + $lookup) === null, 'The same bytes have independent receipts in different accounts');
  $inbox[42] = "X-PSE-Import-ID: unrelated\r\n";
  fails(function () use ($settings, $lookup) { pseImportMsg($settings, $lookup); }, 'already imported');
  check(count($writes) === 4, 'A reassigned IMAP UID cannot open unrelated mail or create a duplicate');
  echo "Outlook MSG conversion, import, account isolation and retry checks passed.\n";
} finally {
  if (is_dir(PSE_DATA_DIR)) pseDeleteDirectoryTree(PSE_DATA_DIR);
}
