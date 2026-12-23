<?php
$root=dirname(__DIR__,3);
$assets=[
 '/'=>['text/html','apps/landing/index.html'],
 '/app'=>['text/html','apps/web/index.html'],
 '/panel.js'=>['text/javascript','apps/admin/panel.js'],
 '/app.js'=>['text/javascript','apps/web/app.js'],
 '/style.css'=>['text/css','apps/web/style.css'],
 '/tokens.css'=>['text/css','packages/design-system/tokens.css'],
 '/social.png'=>['image/png','packages/design-system/social.png'],
 '/treinoliga.svg'=>['image/svg+xml','packages/design-system/treinoliga.svg']
];
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
if(isset($assets[$path])){
    [$mime,$file]=$assets[$path];
    header("Content-Type: $mime; charset=utf-8");
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    readfile("$root/$file");
    exit;
}
require __DIR__.'/index.php';
