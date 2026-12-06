<?php
// php/obtener_asistencias.php
ob_start();
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
session_start();
require_once '../config/db.php';

if (ob_get_length()) {
    ob_clean();
}

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['status' => 'error', 'message' => 'Sesión no iniciada o expirada.']);
    exit();
}

$fecha = trim($_GET['fecha'] ?? date('Y-m-d'));
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
    $fecha = date('Y-m-d');
}

try {
    $sql = "
        SELECT 
            ast.id_asistencia,
            ast.fecha,
            ast.estado_asistencia,
            g.id_grupo,
            g.nombre_clase,
            COALESCE(NULLIF(TRIM(g.salon), ''), 'Sala A') AS salon,
            COALESCE(NULLIF(TRIM(g.horario), ''), '18:00 - 19:30') AS horario,
            CONCAT(a.nombre, ' ', a.apellidos) AS nombre_alumno,
            CONCAT(inst.nombre, ' ', inst.apellidos) AS nombre_instructor
        FROM asistencia ast
        INNER JOIN alumno a ON ast.id_alumno = a.id_alumno
        INNER JOIN grupo_taller g ON ast.id_grupo = g.id_grupo
        LEFT JOIN instructor inst ON g.id_instructor = inst.id_instructor
        WHERE ast.fecha = :fecha
        ORDER BY g.nombre_clase ASC, a.apellidos ASC, a.nombre ASC
    ";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([':fecha' => $fecha]);
    $registros = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'fecha'  => $fecha,
        'data'   => $registros
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'status'  => 'error',
        'message' => 'Error interno al consultar las asistencias.'
    ]);
}
exit();