<?php
declare(strict_types=1);

/* ==============================================================
   Helper: pembacaan input & escaping output
   ============================================================== */

/** Ambil seluruh input dari JSON body atau form-urlencoded. */
function input(): array
{
    static $data = null;
    if ($data !== null) {
        return $data;
    }

    $raw = file_get_contents('php://input');
    $json = null;

    if (is_string($raw) && trim($raw) !== '') {
        $json = json_decode($raw, true);
    }

    $data = is_array($json) ? $json : $_POST;
    return $data;
}

function inp(string $key, $default = null)
{
    $data = input();
    $value = $data[$key] ?? $default;
    return is_string($value) ? trim($value) : $value;
}

function inp_int(string $key, int $default = 0): int
{
    return (int) inp($key, $default);
}

/** Escape output (anti XSS) untuk teks yang dikirim ke HTML. */
function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
