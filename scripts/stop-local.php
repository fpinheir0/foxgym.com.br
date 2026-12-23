<?php
if(PHP_SAPI!=='cli'||getenv('APP_ENV')!=='development'||getenv('DB_DSN')!=='mysql:host=127.0.0.1;port=33671;dbname=test;charset=utf8mb4') exit(1);
require __DIR__.'/../services/api/app/db.php';
$path=realpath(row('SELECT @@datadir AS dir')['dir']);
if($path && in_array($path,[realpath(__DIR__.'/../.local/dev/db'),realpath(__DIR__.'/../.local/app/db')],true)) $db->exec('SHUTDOWN');
