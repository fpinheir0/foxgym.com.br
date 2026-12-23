<?php
$root=dirname(__DIR__,3);
$assets=[
 '/'=>['text/html','apps/landing/index.html'],
 '/app'=>['text/html','apps/web/index.html'],
 '/panel.js'=>['text/javascript','apps/admin/panel.js'],
 '/captions.js'=>['text/javascript','apps/mobile/lib/captions.js'],
 '/programs.json'=>['application/json','apps/mobile/lib/programs.json'],
 '/moves.json'=>['application/json','apps/mobile/lib/moves.json'],
 '/app.js'=>['text/javascript','apps/web/app.js'],
 '/style.css'=>['text/css','apps/web/style.css'],
 '/tokens.css'=>['text/css','packages/design-system/tokens.css'],
 '/social.png'=>['image/png','packages/design-system/social.png'],
 '/treinoliga.svg'=>['image/svg+xml','packages/design-system/treinoliga.svg']
];
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
if(preg_match('~^/movements/([a-z]+)\.mp4$~D',$path,$match)){
    $file=$root.'/apps/web'.$path;
    if(!is_file($file)){http_response_code(404);exit;}
    $size=filesize($file);
    $start=0;$end=$size-1;
    header('Content-Type: video/mp4');
    header('Accept-Ranges: bytes');
    if(isset($_SERVER['HTTP_RANGE'])){
        $range=$_SERVER['HTTP_RANGE'];
        if(!preg_match('~^bytes=(\d+)-(\d*)$~D',$range,$parts)||(int)$parts[1]>$end||($parts[2]!==''&&(int)$parts[2]<(int)$parts[1])){
            http_response_code(416);
            header("Content-Range: bytes */$size");
            exit;
        }
        $start=(int)$parts[1];
        if($parts[2]!=='')$end=min($end,(int)$parts[2]);
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$size");
    }
    $length=$end-$start+1;
    header("Content-Length: $length");
    if($_SERVER['REQUEST_METHOD']!=='HEAD')echo file_get_contents($file,false,null,$start,$length);
    exit;
}
if(isset($assets[$path])){
    [$mime,$file]=$assets[$path];
    header("Content-Type: $mime; charset=utf-8");
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    readfile("$root/$file");
    exit;
}
require __DIR__.'/index.php';
