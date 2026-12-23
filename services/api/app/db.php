<?php
declare(strict_types=1);
date_default_timezone_set('UTC');
$file = dirname(__DIR__,3).'/.env';
if (is_file($file)) {
    foreach (parse_ini_file($file,false,INI_SCANNER_RAW) as $k=>$v)
        if (getenv($k)===false) putenv("$k=$v");
}
$db = new PDO(getenv('DB_DSN'),getenv('DB_USER'),getenv('DB_PASSWORD'),[
    PDO::ATTR_EMULATE_PREPARES=>false, PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC
]);
$db->exec("SET time_zone='+00:00'");
function query(string $sql,...$args): PDOStatement {
    global $db;
    $q=$db->prepare($sql);
    $q->execute($args);
    return $q;
}
function row(string $sql,...$args) { return query($sql,...$args)->fetch(); }
function insert(string $sql,...$args): int {
    global $db;
    query($sql,...$args);
    return (int)$db->lastInsertId();
}
