<?php
function integer($v,$max=2147483647){
    if(!is_int($v)||$v<1||$v>$max) fail(422);
    return $v;
}
function uuid($v){
    if(!is_string($v)||!preg_match('/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/Di',$v)) fail(422);
    return strtolower($v);
}
function plan($id,$plan){
    $p=row('SELECT * FROM FICHA_TREINO WHERE ID_USUARIO=? AND ID=?',$id,$plan);
    if(!$p) fail(404);
    $p['TX_TREINOS']=json_decode($p['TX_TREINOS'],true);
    $p['TX_METAS']=json_decode($p['TX_METAS']??'null',true);
    return $p;
}
function addSet($s,$list,$set){
    $exercise=integer($set['exercise']??null);
    $reps=integer($set['reps']??null,500);
    $kg=$set['kg']??null;
    if(!in_array($exercise,$list,true)||(!is_float($kg)&&!is_int($kg))||$kg<0||$kg>1500) fail(422);
    $key=uuid($set['uuid']??null);
    $old=row('SELECT * FROM TREINO_SESSAO_SERIE WHERE ID_SESSAO=? AND CD_UUID=?',$s,$key);
    if($old){
        if($old['ID_EXERCICIO']!=$exercise||$old['QT_REPETICOES']!=$reps||$old['VL_CARGA']!=round($kg,2)) fail(409);
        return $old['ID'];
    }
    return insert('INSERT INTO TREINO_SESSAO_SERIE(ID_SESSAO,ID_EXERCICIO,QT_REPETICOES,VL_CARGA,CD_UUID) VALUES(?,?,?,?,?)',$s,$exercise,$reps,$kg,$key);
}
function measurements($id,$write,$all=false){
    global $b;
    $key=getenv('DATA_KEY');
    if(!preg_match('/^[a-f0-9]{64}$/i',$key)) fail(503);
    $key=hex2bin($key);
    if($write){
        foreach(['weight','waist'] as $k)
            if(!is_numeric($b[$k]??null)||$b[$k]<=0||$b[$k]>800) fail(422);
        $iv=random_bytes(12);
        $cipher=openssl_encrypt(json_encode([(float)$b['weight'],(float)$b['waist']]),'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,(string)$id);
        if($cipher===false) fail(503);
        query('INSERT INTO USUARIO_MEDIDA(ID_USUARIO,TX_DADOS) VALUES(?,?)',$id,base64_encode($iv.$tag.$cipher));
    }
    $out=[];
    foreach(query('SELECT * FROM USUARIO_MEDIDA WHERE ID_USUARIO=? ORDER BY ID DESC'.($all?'':' LIMIT 90'),$id) as $m){
        $raw=base64_decode($m['TX_DADOS']);
        $v=openssl_decrypt(substr($raw,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),(string)$id);
        if($v===false) fail(503);
        $out[]=[$m['DH_CRIACAO'],...json_decode($v)];
    }
    return $out;
}
function training($route,$id){
    global $b;
    if(in_array($route,['POST /progress/measurements','GET /progress/measurements'])) return measurements($id,str_starts_with($route,'POST'));
    if(preg_match('~^GET /exercises/([1-9][0-9]*)/history$~D',$route,$m)){
        $exercise=(int)$m[1];
        if(!row('SELECT ID FROM EXERCICIO WHERE ID=?',$exercise))fail(404);
        return query("SELECT s.ID,s.DH_FIM,COUNT(*) series,MAX(t.VL_CARGA) maxKg,
            SUM(t.QT_REPETICOES) reps,SUM(t.QT_REPETICOES*t.VL_CARGA) volume
            FROM TREINO_SESSAO s JOIN TREINO_SESSAO_SERIE t ON t.ID_SESSAO=s.ID
            WHERE s.ID_USUARIO=? AND t.ID_EXERCICIO=? AND s.DH_FIM IS NOT NULL
            GROUP BY s.ID,s.DH_FIM ORDER BY s.DH_FIM DESC,s.ID DESC LIMIT 30",$id,$exercise)->fetchAll();
    }
    if($route==='GET /exercises'){
        $q=$_GET['q']??'';
        $group=$_GET['group']??'';
        if(!is_string($q)||!is_string($group)) fail(422);
        return query("SELECT * FROM EXERCICIO WHERE LOCATE(?,TX_NOME)>0 AND (?='' OR TX_GRUPO=?) ORDER BY TX_GRUPO,TX_NOME",$q,$group,$group)->fetchAll();
    }
    if($route==='POST /workout-plans'){
        $days=$b['days']??null;
        if(!is_array($days)||!array_is_list($days)||!count($days)||count($days)>7) fail(422);
        $valid=query('SELECT ID FROM EXERCICIO')->fetchAll(PDO::FETCH_COLUMN);
        foreach($days as $day){
            if(!is_array($day)||!array_is_list($day)||!count($day)||count($day)>30) fail(422);
            foreach($day as $e) if(!in_array($e,$valid,true)) fail(422);
        }
        $goals=$b['goals']??null;
        if($goals!==null){
            if(!is_array($goals)||!array_is_list($goals)||count($goals)!==count($days))fail(422);
            $normalized=[];
            foreach($goals as $i=>$goal){
                $weekday=$goal['weekday']??0;
                $targets=$goal['targets']??null;
                if(!is_int($weekday)||$weekday<0||$weekday>7||!is_array($targets)||!array_is_list($targets)||count($targets)!==count($days[$i])||count(array_unique($days[$i]))!==count($days[$i]))fail(422);
                $items=[];$total=0;
                foreach($targets as $target){
                    $sets=integer($target['sets']??null,200);
                    $total+=$sets;
                    if($total>200)fail(422);
                    $items[]=['sets'=>$sets,'reps'=>integer($target['reps']??null,500)];
                }
                $normalized[]=['weekday'=>$weekday,'targets'=>$items];
            }
            $goals=json_encode($normalized);
        }
        return plan($id,insert('INSERT INTO FICHA_TREINO(ID_USUARIO,TX_NOME,TX_TREINOS,TX_METAS) VALUES(?,?,?,?)',$id,field('name',80),json_encode($days),$goals));
    }
    if($route==='GET /workout-plans') return query('SELECT ID,TX_NOME,NR_PROXIMO FROM FICHA_TREINO WHERE ID_USUARIO=? ORDER BY ID DESC LIMIT 50',$id)->fetchAll();
    if(preg_match('~^GET /workout-plans/(\d+)$~',$route,$m)) return plan($id,$m[1]);
    if($route==='GET /workout-sessions/history') return query('SELECT s.ID,s.DH_FIM,f.TX_NOME,s.NR_TREINO,COUNT(*) AS series,SUM(t.QT_REPETICOES*t.VL_CARGA) AS volume FROM TREINO_SESSAO s JOIN FICHA_TREINO f ON f.ID=s.ID_FICHA JOIN TREINO_SESSAO_SERIE t ON t.ID_SESSAO=s.ID WHERE s.ID_USUARIO=? AND DH_FIM IS NOT NULL GROUP BY s.ID,s.DH_FIM,f.TX_NOME,s.NR_TREINO ORDER BY s.DH_FIM DESC LIMIT 50',$id)->fetchAll();
    $sync=$route==='POST /sync/workouts';
    if($route==='POST /workout-sessions'||$sync){
        $p=plan($id,integer($b['plan']??null));
        $key=uuid($b['uuid']??null);
        $s=row('SELECT * FROM TREINO_SESSAO WHERE ID_USUARIO=? AND CD_UUID=?',$id,$key);
        if($s && $s['ID_FICHA']!=$p['ID']) fail(409);
        if($sync){
            if(!is_array($b['sets']??null)||!array_is_list($b['sets'])||count($b['sets'])>200) fail(422);
            if($s && $s['NR_TREINO']!==($b['day']??null)) fail(409);
            if($s && $s['DH_FIM']){
                $stored=query('SELECT CD_UUID,ID_EXERCICIO,VL_CARGA,QT_REPETICOES FROM TREINO_SESSAO_SERIE WHERE ID_SESSAO=? ORDER BY ID',$s['ID'])->fetchAll();
                if(count($stored)!==count($b['sets'])) fail(409);
                foreach($stored as $i=>$old){
                    $new=$b['sets'][$i];
                    if(uuid($new['uuid']??null)!==$old['CD_UUID']||($new['exercise']??null)!==$old['ID_EXERCICIO']
                        ||($new['reps']??null)!==$old['QT_REPETICOES']||!is_numeric($new['kg']??null)
                        ||round((float)$new['kg'],2)!==(float)$old['VL_CARGA']) fail(409);
                }
            }
        }
        if(!$s){
            if($sync&&($b['day']??null)!==$p['NR_PROXIMO']) fail(409,'Sequência alterada. Revise a ficha.');
            $sid=insert('INSERT INTO TREINO_SESSAO(ID_USUARIO,ID_FICHA,NR_TREINO,CD_UUID) VALUES(?,?,?,?)',$id,$p['ID'],$p['NR_PROXIMO'],$key);
        }else $sid=$s['ID'];
        if(!$sync) return ['id'=>$sid];
        $route="POST /workout-sessions/$sid/finish";
    }
    if(preg_match('~^(GET|POST) /workout-sessions/(\d+)(/sets|/finish|/cancel)?$~',$route,$m)){
        $sid=$m[2];
        $s=row('SELECT * FROM TREINO_SESSAO WHERE ID=? AND ID_USUARIO=?',$sid,$id);
        if(!$s) fail(404);
        $p=plan($id,$s['ID_FICHA']);
        $list=$p['TX_TREINOS'][$s['NR_TREINO']];
        if($m[1]==='GET' && isset($m[3])) fail(404);
        if($m[1]==='GET') return $s+['sets'=>query('SELECT * FROM TREINO_SESSAO_SERIE WHERE ID_SESSAO=?',$sid)->fetchAll()];
        $action=$m[3]??'';
        if($s['DH_FIM']){
            if($action==='/finish') return ['id'=>$sid,'replayed'=>true];
            fail(409);
        }
        if($action==='/cancel'){
            query('DELETE FROM TREINO_SESSAO WHERE ID=?',$sid);
            return [];
        }
        if($action==='/sets') return ['id'=>addSet($sid,$list,$b)];
        if($action!=='/finish') fail(404);
        if($sync){

            foreach($b['sets'] as $set) addSet($sid,$list,$set);
        }
        $done=query('SELECT DISTINCT ID_EXERCICIO FROM TREINO_SESSAO_SERIE WHERE ID_SESSAO=?',$sid)->fetchAll(PDO::FETCH_COLUMN);
        if(array_diff($list,$done)||$p['NR_PROXIMO']!==$s['NR_TREINO']) fail(409,'Complete ao menos uma série por exercício e confira a sequência.');
        query('UPDATE TREINO_SESSAO SET DH_FIM=NOW() WHERE ID=?',$sid);
        query('UPDATE FICHA_TREINO SET NR_PROXIMO=? WHERE ID=?',($s['NR_TREINO']+1)%count($p['TX_TREINOS']),$p['ID']);
        return ['id'=>$sid]+checkin($id,$s['CD_UUID'],$sid);
    }
    return null;
}
