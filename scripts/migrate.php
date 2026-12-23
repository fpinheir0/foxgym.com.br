<?php
require __DIR__.'/../services/api/app/db.php';
$db->exec('CREATE TABLE IF NOT EXISTS MIGRACAO(CD_ARQUIVO VARCHAR(100) PRIMARY KEY, CD_HASH CHAR(64))');
foreach(glob(__DIR__.'/../database/migrations/*.sql') as $file){
    $name=basename($file);
    $hash=hash_file('sha256',$file);
    $old=row('SELECT * FROM MIGRACAO WHERE CD_ARQUIVO=?',$name);
    if($old){
        if($old['CD_HASH']!==$hash) throw new Exception("Migration alterada $name");
        continue;
    }
    $db->exec(file_get_contents($file));
    query('INSERT INTO MIGRACAO VALUES(?,?)',$name,$hash);
    echo "$name OK\n";
}
