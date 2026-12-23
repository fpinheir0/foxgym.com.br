<?php
if(PHP_SAPI!=='cli'||getenv('APP_ENV')!=='development'||getenv('DB_DSN')!=='mysql:host=127.0.0.1;port=33671;dbname=test;charset=utf8mb4') exit(1);
require __DIR__.'/../../services/api/app/db.php';
require __DIR__.'/../../services/api/app/training.php';
if(realpath(row('SELECT @@datadir AS dir')['dir'])!==realpath(__DIR__.'/../../.local/dev/db')) exit(1);
$id=row("SELECT ID FROM USUARIO WHERE TX_EMAIL='qa@example.test'")['ID'];
if(!$id||row("SELECT ID FROM USUARIO_MEDIDA WHERE ID_USUARIO=?",$id))exit;
$db->beginTransaction();
foreach([96.2,95.4,94.8,93.5,92.5] as $i=>$weight){
    $b=['weight'=>$weight,'waist'=>90-$i];
    measurements($id,true);
    query('UPDATE USUARIO_MEDIDA SET DH_CRIACAO=DATE_SUB(NOW(),INTERVAL ? DAY) WHERE ID_USUARIO=? ORDER BY ID DESC LIMIT 1',28-7*$i,$id);
}
$img=imagecreatefrompng(__DIR__.'/atleta.png');
function previewImage($img,$width){
    ob_start();
    imagejpeg(imagescale($img,$width),null,84);
    return base64_encode(ob_get_clean());
}
query('UPDATE USUARIO SET TX_AVATAR=? WHERE ID=?',previewImage($img,180),$id);
$pid=insert("INSERT INTO PUBLICACAO(ID_USUARIO,TX_TEXTO,TP_VISIBILIDADE) VALUES(?,?,'public')",$id,"Treino B finalizado!\nMais um dia de evolução.");
query('INSERT INTO PUBLICACAO_MIDIA VALUES(?,?)',$pid,previewImage($img,960));
$db->commit();
