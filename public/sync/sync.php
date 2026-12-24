<?php
// Financier-Sync – kleiner Abgleich-Server für das eigene Webhosting.
//
// Speichert die Datensätze (Buchungen, Kategorien, Konten, ...) aller Budgets
// als einzelne Einträge in MySQL. Jedes Gerät holt sich, was sich seit seinem
// letzten Abgleich geändert hat, und schickt seine eigenen Änderungen. Pro
// Datensatz gewinnt die neuere Fassung, Löschungen werden mit abgeglichen.
//
// Nur ein Endpunkt, nur JSON per POST, nur mit Sync-Passwort. Die Daten
// können auf dem Gerät verschlüsselt werden, dann sieht der Server nur
// unlesbaren Text.
//
// Konfiguration: config.php im selben Ordner (Vorlage: config.sample.php).

declare(strict_types=1);

const FS_MAX_BODY = 20 * 1024 * 1024; // 20 MB pro Anfrage
const FS_MAX_DOC = 5 * 1024 * 1024;   // 5 MB pro Datensatz
const FS_MAX_PUSH = 1000;             // Datensätze pro Anfrage
const FS_PULL_LIMIT = 500;            // Datensätze pro Antwort
const FS_LOCK_FAILS = 5;              // Fehlversuche bis zur Sperre
const FS_LOCK_SECONDS = 900;          // Sperre: 15 Minuten

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function fs_reply(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fs_fail(int $status, string $code, string $message = ''): void
{
    fs_reply($status, ['error' => $code, 'message' => $message]);
}

set_exception_handler(function ($e) {
    error_log('financier-sync: ' . $e->getMessage());
    fs_fail(500, 'server_error');
});

// ---------------------------------------------------------------- Anfrage

// Bis zur Anmeldung bleiben alle Antworten allgemein: Fremde erfahren nicht,
// ob und wie der Server eingerichtet ist. Der Grund steht im Fehlerprotokoll.

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    fs_fail(405, 'method_not_allowed');
}

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
    || (($_SERVER['SERVER_PORT'] ?? '') === '443');
$local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
if (!$https && !$local) {
    fs_fail(403, 'https_required');
}

$length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($length > FS_MAX_BODY) {
    fs_fail(413, 'too_large');
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input) || !isset($input['action']) || !is_string($input['action'])) {
    fs_fail(400, 'bad_request');
}

// Gleiche Antwort für "falsches Passwort" und "nicht eingerichtet"
function fs_unauthorized(): void
{
    usleep(500000);
    fs_fail(401, 'unauthorized');
}

$configFile = __DIR__ . '/config.php';
$config = is_file($configFile) ? require $configFile : null;
if (!is_array($config) || empty($config['sync_password'])
    || $config['sync_password'] === 'HIER-EIN-LANGES-SYNC-PASSWORT') {
    error_log('financier-sync: config.php oder das Sync-Passwort darin fehlt.');
    fs_unauthorized();
}

// ---------------------------------------------------------------- Datenbank

$driverOptions = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];
if (!empty($config['dsn'])) {
    $pdo = new PDO($config['dsn'], $config['db_user'] ?? null, $config['db_pass'] ?? null, $driverOptions);
} else {
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'] ?? 'localhost', $config['db_name'] ?? '');
    $pdo = new PDO($dsn, $config['db_user'] ?? '', $config['db_pass'] ?? '', $driverOptions);
}
$isMysql = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';

function fs_schema(PDO $pdo, bool $isMysql): void
{
    try {
        $pdo->query('SELECT seq FROM fs_counter WHERE id = 1')->fetch();
        fs_migrate($pdo, $isMysql);
        return;
    } catch (PDOException $e) {
        // Tabellen fehlen noch: beim ersten Aufruf anlegen.
    }

    $suffix = $isMysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin' : '';
    $text = $isMysql ? 'LONGTEXT' : 'TEXT';

    $pdo->exec("CREATE TABLE IF NOT EXISTS fs_docs (
        id VARCHAR(191) NOT NULL PRIMARY KEY,
        rev VARCHAR(100) NOT NULL,
        gen INT NOT NULL,
        deleted SMALLINT NOT NULL DEFAULT 0,
        seq BIGINT NOT NULL,
        updated BIGINT NOT NULL,
        data $text
    )$suffix");
    if ($isMysql) {
        $pdo->exec('ALTER TABLE fs_docs ADD INDEX fs_docs_seq (seq)');
    } else {
        $pdo->exec('CREATE INDEX IF NOT EXISTS fs_docs_seq ON fs_docs (seq)');
    }
    $pdo->exec("CREATE TABLE IF NOT EXISTS fs_meta (
        k VARCHAR(64) NOT NULL PRIMARY KEY,
        v $text
    )$suffix");
    $pdo->exec("CREATE TABLE IF NOT EXISTS fs_fail (
        ip VARCHAR(64) NOT NULL PRIMARY KEY,
        fails INT NOT NULL,
        last BIGINT NOT NULL
    )$suffix");
    $pdo->exec("CREATE TABLE IF NOT EXISTS fs_snapshots (
        day VARCHAR(32) NOT NULL PRIMARY KEY,
        created BIGINT NOT NULL,
        docs INT NOT NULL,
        data $text
    )$suffix");
    $pdo->exec("CREATE TABLE IF NOT EXISTS fs_counter (
        id INT NOT NULL PRIMARY KEY,
        seq BIGINT NOT NULL
    )$suffix");

    $pdo->exec('INSERT INTO fs_counter (id, seq) VALUES (1, 0)');
    $meta = $pdo->prepare('INSERT INTO fs_meta (k, v) VALUES (?, ?)');
    $meta->execute(['epoch', bin2hex(random_bytes(8))]);
    $meta->execute(['encrypted', '0']);
    $meta->execute(['salt', '']);
    $meta->execute(['verifier', '']);
    $meta->execute(['schema', '2']);
}

// Spätere Änderungen an bestehenden Tabellen
function fs_migrate(PDO $pdo, bool $isMysql): void
{
    $stmt = $pdo->query("SELECT v FROM fs_meta WHERE k = 'schema'");
    $version = (int)($stmt->fetchColumn() ?: 1);
    if ($version < 2) {
        // v2: Sicherungen auch mit Uhrzeit (Sicherung vor einer Wiederherstellung)
        if ($isMysql) {
            $pdo->exec('ALTER TABLE fs_snapshots MODIFY day VARCHAR(32) NOT NULL');
        }
        fs_meta_set($pdo, 'schema', '2');
    }
}

function fs_meta_set(PDO $pdo, string $k, string $v): void
{
    $pdo->prepare('DELETE FROM fs_meta WHERE k = ?')->execute([$k]);
    $pdo->prepare('INSERT INTO fs_meta (k, v) VALUES (?, ?)')->execute([$k, $v]);
}

fs_schema($pdo, $isMysql);

// ---------------------------------------------------------------- Anmeldung

$ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 64);
$now = time();

$row = $pdo->prepare('SELECT fails, last FROM fs_fail WHERE ip = ?');
$row->execute([$ip]);
$failRow = $row->fetch();
if ($failRow && (int)$failRow['fails'] >= FS_LOCK_FAILS && $now - (int)$failRow['last'] < FS_LOCK_SECONDS) {
    fs_fail(429, 'locked');
}

$given = (string)($_SERVER['HTTP_X_FINANCIER_SYNC'] ?? '');
$expected = (string)$config['sync_password'];
// Vergleich in konstanter Zeit (über die Hashes, damit auch die Länge nichts verrät)
if (!hash_equals(hash('sha256', $expected), hash('sha256', $given))) {
    $fails = ($failRow && $now - (int)$failRow['last'] < FS_LOCK_SECONDS) ? (int)$failRow['fails'] + 1 : 1;
    $pdo->prepare('DELETE FROM fs_fail WHERE ip = ?')->execute([$ip]);
    $pdo->prepare('INSERT INTO fs_fail (ip, fails, last) VALUES (?, ?, ?)')->execute([$ip, $fails, $now]);
    fs_unauthorized();
}
if ($failRow) {
    $pdo->prepare('DELETE FROM fs_fail WHERE ip = ?')->execute([$ip]);
}

// ---------------------------------------------------------------- Helfer

function fs_meta(PDO $pdo): array
{
    $meta = [];
    foreach ($pdo->query('SELECT k, v FROM fs_meta') as $r) {
        $meta[$r['k']] = $r['v'];
    }
    $seq = (int)$pdo->query('SELECT seq FROM fs_counter WHERE id = 1')->fetchColumn();
    $docs = (int)$pdo->query('SELECT COUNT(*) FROM fs_docs')->fetchColumn();

    $last = $pdo->query('SELECT MAX(created) FROM fs_snapshots')->fetchColumn();

    return [
        'last_snapshot' => $last ? (int)$last : null,
        'keep' => fs_keep($pdo),
        'epoch' => $meta['epoch'] ?? '',
        'encrypted' => ($meta['encrypted'] ?? '0') === '1',
        'salt' => $meta['salt'] ?? '',
        'verifier' => $meta['verifier'] ?? '',
        'seq' => $seq,
        'docs' => $docs,
    ];
}

// Wie viele Sicherungen bleiben: Einstellung aus der App, sonst config.php, sonst 30
function fs_keep(PDO $pdo): int
{
    global $config;
    $stmt = $pdo->query("SELECT v FROM fs_meta WHERE k = 'snapshots_keep'");
    $value = (int)($stmt->fetchColumn() ?: 0);
    if ($value < 1) {
        $value = (int)($config['snapshots'] ?? 30);
    }
    return max(1, min(365, $value));
}

function fs_lock(PDO $pdo): int
{
    // Schreibsperre für die ganze Transaktion (MySQL: Zeilensperre, SQLite: Datenbanksperre)
    $pdo->exec('UPDATE fs_counter SET seq = seq WHERE id = 1');
    return (int)$pdo->query('SELECT seq FROM fs_counter WHERE id = 1')->fetchColumn();
}

function fs_rev_gen(string $rev): int
{
    return (int)strtok($rev, '-');
}

// true, wenn Fassung a neuer ist als Fassung b (gleiche Regel wie CouchDB)
function fs_newer(string $a, string $b): bool
{
    $ga = fs_rev_gen($a);
    $gb = fs_rev_gen($b);
    if ($ga !== $gb) {
        return $ga > $gb;
    }
    return strcmp($a, $b) > 0;
}

// Tägliche Sicherung (Schlüssel = Datum) oder sofortige (Schlüssel = Datum + Uhrzeit)
function fs_snapshot(PDO $pdo, array $config, bool $force, bool $manual = false): ?string
{
    $day = $manual ? date('Y-m-d H:i:s') : date('Y-m-d');
    $exists = $pdo->prepare('SELECT COUNT(*) FROM fs_snapshots WHERE day = ?');
    $exists->execute([$day]);
    if (!$force && (int)$exists->fetchColumn() > 0) {
        return null;
    }

    $docs = [];
    foreach ($pdo->query('SELECT id, rev, deleted, data FROM fs_docs') as $r) {
        $docs[] = [$r['id'], $r['rev'], (int)$r['deleted'], $r['data']];
    }
    if (!$docs) {
        return null;
    }

    $meta = fs_meta($pdo);
    $payload = json_encode(['meta' => $meta, 'docs' => $docs], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $data = function_exists('gzencode') ? 'gz:' . base64_encode(gzencode($payload, 6)) : $payload;

    $pdo->prepare('DELETE FROM fs_snapshots WHERE day = ?')->execute([$day]);
    $pdo->prepare('INSERT INTO fs_snapshots (day, created, docs, data) VALUES (?, ?, ?, ?)')
        ->execute([$day, time(), count($docs), $data]);

    fs_prune($pdo);
    return $day;
}

function fs_prune(PDO $pdo): void
{
    $keep = fs_keep($pdo);
    $days = $pdo->query('SELECT day FROM fs_snapshots ORDER BY created DESC, day DESC')->fetchAll(PDO::FETCH_COLUMN);
    $drop = $pdo->prepare('DELETE FROM fs_snapshots WHERE day = ?');
    foreach (array_slice($days, $keep) as $old) {
        $drop->execute([$old]);
    }
}

function fs_snapshot_decode(string $data): ?array
{
    if (strpos($data, 'gz:') === 0) {
        $data = (string)gzdecode((string)base64_decode(substr($data, 3)));
    }
    $snapshot = json_decode($data, true);
    return is_array($snapshot) ? $snapshot : null;
}

// Ist die Sicherung verschlüsselt? Steht ganz am Anfang der Daten, darum
// reichen die ersten Zeichen ($head). null = nicht erkennbar.
function fs_snapshot_encrypted(string $head): ?bool
{
    if (strpos($head, 'gz:') === 0) {
        $b64 = substr($head, 3);
        $b64 = substr($b64, 0, strlen($b64) - strlen($b64) % 4);
        $head = (string)@inflate_add(inflate_init(ZLIB_ENCODING_GZIP), (string)base64_decode($b64), ZLIB_SYNC_FLUSH);
    }
    if (preg_match('/^\{"meta":\{[^{}]*?"encrypted":(true|false)/', $head, $m) !== 1) {
        return null;
    }
    return $m[1] === 'true';
}

function fs_valid_doc($doc): bool
{
    return is_array($doc)
        && isset($doc['id'], $doc['rev'])
        && is_string($doc['id']) && is_string($doc['rev'])
        && $doc['id'] !== '' && strlen($doc['id']) <= 191 && $doc['id'][0] !== '_'
        && preg_match('/^[1-9][0-9]{0,8}-[A-Za-z0-9]{1,64}$/', $doc['rev']) === 1
        && (!isset($doc['data']) || (is_string($doc['data']) && strlen($doc['data']) <= FS_MAX_DOC));
}

function fs_row_out(array $r): array
{
    return [
        'id' => $r['id'],
        'rev' => $r['rev'],
        'deleted' => (int)$r['deleted'] === 1,
        'seq' => (int)$r['seq'],
        'data' => $r['data'],
    ];
}

// ---------------------------------------------------------------- Aktionen

switch ($input['action']) {
    case 'info':
        fs_reply(200, ['ok' => true, 'meta' => fs_meta($pdo)]);

    case 'pull':
        $since = max(0, (int)($input['since'] ?? 0));
        $limit = min(FS_PULL_LIMIT, max(1, (int)($input['limit'] ?? FS_PULL_LIMIT)));
        $meta = fs_meta($pdo);
        if (($input['epoch'] ?? '') !== $meta['epoch']) {
            fs_reply(409, ['error' => 'epoch', 'meta' => $meta]);
        }
        $stmt = $pdo->prepare("SELECT id, rev, deleted, seq, data FROM fs_docs WHERE seq > ? ORDER BY seq LIMIT $limit");
        $stmt->execute([$since]);
        $docs = array_map('fs_row_out', $stmt->fetchAll());
        $last = $docs ? end($docs)['seq'] : $since;
        fs_reply(200, [
            'ok' => true,
            'docs' => $docs,
            'last_seq' => $last,
            'more' => count($docs) === $limit,
            'meta' => $meta,
        ]);

    case 'push':
        $docs = $input['docs'] ?? null;
        if (!is_array($docs) || count($docs) > FS_MAX_PUSH) {
            fs_fail(400, 'bad_request', 'Ungültige Datensätze.');
        }
        foreach ($docs as $doc) {
            if (!fs_valid_doc($doc)) {
                fs_fail(400, 'bad_request', 'Ungültiger Datensatz.');
            }
        }

        $pdo->beginTransaction();
        $seq = fs_lock($pdo);
        $meta = fs_meta($pdo);
        if (($input['epoch'] ?? '') !== $meta['epoch']) {
            $pdo->rollBack();
            fs_reply(409, ['error' => 'epoch', 'meta' => $meta]);
        }
        if ((bool)($input['encrypted'] ?? false) !== $meta['encrypted']) {
            $pdo->rollBack();
            fs_reply(409, ['error' => 'encryption', 'meta' => $meta]);
        }

        if ($docs) {
            fs_snapshot($pdo, $config, false);
        }

        $select = $pdo->prepare('SELECT id, rev, deleted, seq, data FROM fs_docs WHERE id = ?');
        $insert = $pdo->prepare('INSERT INTO fs_docs (id, rev, gen, deleted, seq, updated, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $update = $pdo->prepare('UPDATE fs_docs SET rev = ?, gen = ?, deleted = ?, seq = ?, updated = ?, data = ? WHERE id = ?');

        $accepted = 0;
        $rejected = [];
        foreach ($docs as $doc) {
            $select->execute([$doc['id']]);
            $current = $select->fetch();
            $select->closeCursor();

            if ($current && !fs_newer($doc['rev'], $current['rev'])) {
                if ($current['rev'] !== $doc['rev']) {
                    // Der Server hat eine neuere Fassung: zurückgeben, das Gerät übernimmt sie.
                    $rejected[] = fs_row_out($current);
                }
                continue;
            }

            $seq++;
            $values = [$doc['rev'], fs_rev_gen($doc['rev']), !empty($doc['deleted']) ? 1 : 0, $seq, $now, $doc['data'] ?? null];
            if ($current) {
                $update->execute(array_merge($values, [$doc['id']]));
            } else {
                $insert->execute(array_merge([$doc['id']], $values));
            }
            $accepted++;
        }

        $pdo->prepare('UPDATE fs_counter SET seq = ? WHERE id = 1')->execute([$seq]);
        $pdo->commit();

        fs_reply(200, ['ok' => true, 'accepted' => $accepted, 'rejected' => $rejected, 'seq' => $seq]);

    case 'reset':
        // Alles neu: wird beim Ein- oder Ausschalten der Verschlüsselung benutzt.
        // Vorher wird eine Sicherung angelegt, danach lädt das Gerät alles neu hoch.
        $encrypted = (bool)($input['encrypted'] ?? false);
        $salt = (string)($input['salt'] ?? '');
        $verifier = (string)($input['verifier'] ?? '');
        if ($encrypted && ($salt === '' || $verifier === '' || strlen($salt) > 200 || strlen($verifier) > 1000)) {
            fs_fail(400, 'bad_request', 'Salt oder Prüfwert fehlt.');
        }

        $pdo->beginTransaction();
        fs_lock($pdo);
        $meta = fs_meta($pdo);
        if (($input['epoch'] ?? '') !== $meta['epoch']) {
            $pdo->rollBack();
            fs_reply(409, ['error' => 'epoch', 'meta' => $meta]);
        }
        fs_snapshot($pdo, $config, true);
        $pdo->exec('DELETE FROM fs_docs');
        $set = $pdo->prepare('UPDATE fs_meta SET v = ? WHERE k = ?');
        $set->execute([bin2hex(random_bytes(8)), 'epoch']);
        $set->execute([$encrypted ? '1' : '0', 'encrypted']);
        $set->execute([$encrypted ? $salt : '', 'salt']);
        $set->execute([$encrypted ? $verifier : '', 'verifier']);
        $pdo->commit();

        fs_reply(200, ['ok' => true, 'meta' => fs_meta($pdo)]);

    case 'snapshots':
        $list = $pdo->query('SELECT day, created, docs, SUBSTR(data, 1, 4000) AS head FROM fs_snapshots ORDER BY created DESC, day DESC')->fetchAll();
        fs_reply(200, [
            'ok' => true,
            'snapshots' => array_map(function ($r) {
                return ['key' => $r['day'], 'created' => (int)$r['created'], 'docs' => (int)$r['docs'],
                    'encrypted' => fs_snapshot_encrypted((string)$r['head'])];
            }, $list),
            'meta' => fs_meta($pdo),
        ]);

    case 'snapshot_get':
        $stmt = $pdo->prepare('SELECT data FROM fs_snapshots WHERE day = ?');
        $stmt->execute([(string)($input['key'] ?? '')]);
        $data = $stmt->fetchColumn();
        if ($data === false) {
            fs_fail(404, 'not_found', 'Sicherung nicht gefunden.');
        }
        fs_reply(200, ['ok' => true, 'snapshot' => fs_snapshot_decode($data)]);

    case 'snapshots_remove_plain':
        // Alte Sicherungen im Klartext entfernen, nachdem die Verschlüsselung an ist.
        // Verschlüsselte und nicht eindeutig lesbare bleiben immer erhalten.
        if (!fs_meta($pdo)['encrypted']) {
            fs_fail(409, 'not_encrypted', 'Die Verschlüsselung ist nicht eingeschaltet.');
        }
        $removed = 0;
        $get = $pdo->prepare('SELECT data FROM fs_snapshots WHERE day = ?');
        $drop = $pdo->prepare('DELETE FROM fs_snapshots WHERE day = ?');
        foreach ($pdo->query('SELECT day FROM fs_snapshots')->fetchAll(PDO::FETCH_COLUMN) as $day) {
            $get->execute([$day]);
            $snapshot = fs_snapshot_decode((string)$get->fetchColumn());
            $get->closeCursor();
            if ($snapshot !== null && ($snapshot['meta']['encrypted'] ?? null) === false) {
                $drop->execute([$day]);
                $removed++;
            }
        }
        fs_reply(200, ['ok' => true, 'removed' => $removed]);

    case 'snapshot_now':
        $pdo->beginTransaction();
        fs_lock($pdo);
        $key = fs_snapshot($pdo, $config, true, true);
        $pdo->commit();
        fs_reply(200, ['ok' => true, 'key' => $key, 'meta' => fs_meta($pdo)]);

    case 'settings':
        $keep = (int)($input['keep'] ?? 0);
        if ($keep < 1 || $keep > 365) {
            fs_fail(400, 'bad_request', 'Anzahl zwischen 1 und 365.');
        }
        fs_meta_set($pdo, 'snapshots_keep', (string)$keep);
        fs_prune($pdo);
        fs_reply(200, ['ok' => true, 'meta' => fs_meta($pdo)]);

    default:
        fs_fail(400, 'bad_request', 'Unbekannte Aktion.');
}
