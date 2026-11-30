<?php
declare(strict_types=1);

/* ==============================================================
   Helper: validasi input
   ============================================================== */

/**
 * Validasi sederhana dengan daftar aturan.
 * Aturan yang didukung: required|email|min:n|max:n|in:a,b,c|date|time|int|numeric|password
 *
 * @return array<string,string>  pesan error per field (kosong = valid)
 */
function validate(array $data, array $rules, array $labels = []): array
{
    $errors = [];

    foreach ($rules as $field => $ruleString) {
        $label = $labels[$field] ?? ucfirst(str_replace('_', ' ', $field));
        $value = $data[$field] ?? null;
        $isString = is_string($value);
        $trimmed = $isString ? trim($value) : $value;

        foreach (explode('|', $ruleString) as $rule) {
            if ($rule === '') {
                continue;
            }

            [$name, $param] = array_pad(explode(':', $rule, 2), 2, null);

            switch ($name) {
                case 'required':
                    if ($trimmed === null || $trimmed === '' || $trimmed === []) {
                        $errors[$field] = $label . ' wajib diisi.';
                        continue 3;
                    }
                    break;

                case 'email':
                    if ($trimmed !== null && $trimmed !== '' && !filter_var($trimmed, FILTER_VALIDATE_EMAIL)) {
                        $errors[$field] = 'Format ' . strtolower($label) . ' tidak valid.';
                        continue 3;
                    }
                    break;

                case 'min':
                    if (is_string($trimmed) && mb_strlen($trimmed) < (int) $param) {
                        $errors[$field] = $label . ' minimal ' . (int) $param . ' karakter.';
                        continue 3;
                    }
                    break;

                case 'max':
                    if (is_string($trimmed) && mb_strlen($trimmed) > (int) $param) {
                        $errors[$field] = $label . ' maksimal ' . (int) $param . ' karakter.';
                        continue 3;
                    }
                    break;

                case 'in':
                    $allowed = explode(',', (string) $param);
                    if (!in_array((string) $trimmed, $allowed, true)) {
                        $errors[$field] = $label . ' tidak valid.';
                        continue 3;
                    }
                    break;

                case 'int':
                    if ($trimmed !== null && $trimmed !== '' && filter_var($trimmed, FILTER_VALIDATE_INT) === false) {
                        $errors[$field] = $label . ' harus berupa angka bulat.';
                        continue 3;
                    }
                    break;

                case 'numeric':
                    if ($trimmed !== null && $trimmed !== '' && !is_numeric($trimmed)) {
                        $errors[$field] = $label . ' harus berupa angka.';
                        continue 3;
                    }
                    break;

                case 'date':
                    $d = DateTime::createFromFormat('Y-m-d', (string) $trimmed);
                    if (!$d || $d->format('Y-m-d') !== (string) $trimmed) {
                        $errors[$field] = 'Format ' . strtolower($label) . ' harus YYYY-MM-DD.';
                        continue 3;
                    }
                    break;

                case 'time':
                    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', (string) $trimmed)) {
                        $errors[$field] = 'Format ' . strtolower($label) . ' harus HH:MM.';
                        continue 3;
                    }
                    break;

                case 'password':
                    if (is_string($trimmed) && $trimmed !== '' && strlen($trimmed) < 8) {
                        $errors[$field] = $label . ' minimal 8 karakter.';
                        continue 3;
                    }
                    break;
            }
        }
    }

    return $errors;
}

/** Lempar error validasi sebagai response 422. */
function assert_valid(array $data, array $rules, array $labels = []): void
{
    $errors = validate($data, $rules, $labels);
    if ($errors !== []) {
        fail((string) reset($errors), 422, ['errors' => $errors]);
    }
}

/** Normalisasi jam "08.00" / "8:0" menjadi "08:00:00". */
function normalize_time(string $value): string
{
    $value = str_replace(['.', ','], ':', trim($value));
    $parts = explode(':', $value);
    $h = str_pad((string) max(0, min(23, (int) ($parts[0] ?? 0))), 2, '0', STR_PAD_LEFT);
    $m = str_pad((string) max(0, min(59, (int) ($parts[1] ?? 0))), 2, '0', STR_PAD_LEFT);
    return $h . ':' . $m . ':00';
}
