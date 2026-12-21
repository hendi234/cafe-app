#!/usr/bin/env bash
set -euo pipefail

cd /var/www/html

echo "==> [cafe-app] Menyiapkan environment produksi untuk Railway..."

# 1. Default environment produksi & logging ke container stderr + file
export APP_ENV="${APP_ENV:-production}"
export APP_DEBUG="${APP_DEBUG:-false}"
export APP_TIMEZONE="${APP_TIMEZONE:-Asia/Jakarta}"
export LOG_CHANNEL="${LOG_CHANNEL:-stack}"
export LOG_STACK="${LOG_STACK:-single,errorlog}"
export SESSION_DRIVER="${SESSION_DRIVER:-database}"
export CACHE_STORE="${CACHE_STORE:-database}"

# Otomatis gunakan domain publik Railway jika APP_URL belum diatur
if [ -n "${RAILWAY_PUBLIC_DOMAIN:-}" ] && { [ -z "${APP_URL:-}" ] || [ "${APP_URL}" = "http://localhost" ]; }; then
    export APP_URL="https://${RAILWAY_PUBLIC_DOMAIN}"
fi

# 2. Pemetaan otomatis variabel service MySQL Railway (MYSQL* / MYSQL_URL -> DB_*)
if [ -z "${DB_CONNECTION:-}" ]; then
    if [ -n "${DB_HOST:-}${MYSQLHOST:-}${DB_URL:-}${MYSQL_URL:-}" ]; then
        export DB_CONNECTION="mysql"
    fi
fi

if [ "${DB_CONNECTION:-}" = "mysql" ] || [ "${DB_CONNECTION:-}" = "mariadb" ]; then
    if [ -z "${DB_URL:-}" ] && [ -n "${MYSQL_URL:-}" ]; then
        export DB_URL="${MYSQL_URL}"
    fi
    export DB_HOST="${DB_HOST:-${MYSQLHOST:-127.0.0.1}}"
    export DB_PORT="${DB_PORT:-${MYSQLPORT:-3306}}"
    export DB_DATABASE="${DB_DATABASE:-${MYSQLDATABASE:-railway}}"
    export DB_USERNAME="${DB_USERNAME:-${MYSQLUSER:-root}}"
    export DB_PASSWORD="${DB_PASSWORD:-${MYSQLPASSWORD:-}}"
fi

# 3. Pastikan direktori storage & bootstrap/cache tersedia (termasuk jika Railway Volume dipasang)
mkdir -p \
    storage/app/public/branding \
    storage/app/public/banners \
    storage/app/public/menus \
    storage/app/public/bahans \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

rm -f public/hot

# 4. Pastikan APP_KEY tersedia agar aplikasi tidak gagal boot (500 MissingAppKeyException)
if [ -z "${APP_KEY:-}" ]; then
    KEY_FILE="storage/app/.app_key"
    if [ -f "${KEY_FILE}" ] && [ -s "${KEY_FILE}" ]; then
        export APP_KEY="$(cat "${KEY_FILE}")"
        echo "WARN: APP_KEY dimuat dari ${KEY_FILE}. Disarankan menyalin APP_KEY ke tab Variables di Railway."
    else
        GENERATED_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
        printf '%s' "${GENERATED_KEY}" > "${KEY_FILE}"
        export APP_KEY="${GENERATED_KEY}"
        echo "WARN: APP_KEY belum diatur di Railway Variables! Kunci sementara telah dibuat."
        echo "WARN: Tambahkan APP_KEY di Railway Variables agar sesi login tetap bertahan saat redeploy."
    fi
fi

# 5. Bersihkan cache file lokal lama sebelum migrasi (jangan panggil cache:clear sebelum tabel cache dibuat)
php artisan config:clear --ansi
php artisan route:clear --ansi
php artisan view:clear --ansi

# 6. Buat symlink public/storage -> storage/app/public
if [ ! -L public/storage ]; then
    rm -rf public/storage
    php artisan storage:link --ansi
fi

# 7. Tunggu MySQL siap menerima koneksi sebelum menjalankan migrasi
if [ "${DB_CONNECTION:-}" = "mysql" ] || [ "${DB_CONNECTION:-}" = "mariadb" ]; then
    echo "==> [cafe-app] Menunggu koneksi database MySQL (${DB_HOST}:${DB_PORT}/${DB_DATABASE})..."
    MAX_TRIES=30
    ATTEMPT=1
    until php -r '
        $url = getenv("DB_URL");
        if ($url) {
            $p = parse_url($url);
            $host = trim($p["host"] ?? "127.0.0.1", "[]");
            $port = $p["port"] ?? 3306;
            $db   = ltrim($p["path"] ?? "", "/");
            $user = isset($p["user"]) ? rawurldecode($p["user"]) : "root";
            $pass = isset($p["pass"]) ? rawurldecode($p["pass"]) : "";
        } else {
            $host = trim(getenv("DB_HOST") ?: "127.0.0.1", "[]");
            $port = getenv("DB_PORT") ?: 3306;
            $db   = getenv("DB_DATABASE") ?: "railway";
            $user = getenv("DB_USERNAME") ?: "root";
            $pass = getenv("DB_PASSWORD") ?: "";
        }
        new PDO("mysql:host={$host};port={$port};dbname={$db}", $user, $pass, [
            PDO::ATTR_TIMEOUT => 3,
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);
    ' >/dev/null 2>&1; do
        if [ "${ATTEMPT}" -ge "${MAX_TRIES}" ]; then
            echo "ERROR: Gagal terhubung ke MySQL setelah ${MAX_TRIES} percobaan. Periksa konfigurasi variabel DB / MySQL di Railway."
            exit 1
        fi
        echo "    MySQL belum siap (percobaan ${ATTEMPT}/${MAX_TRIES}), mencoba lagi dalam 2 detik..."
        ATTEMPT=$((ATTEMPT + 1))
        sleep 2
    done
    echo "==> [cafe-app] Koneksi MySQL berhasil!"
fi

# 8. Jalankan migrasi database
echo "==> [cafe-app] Menjalankan migrasi database..."
php artisan migrate --force --ansi

# 9. Seed akun admin awal HANYA jika tabel users masih kosong (tidak menimpa password yang sudah diubah)
USER_COUNT="$(php -r '
    require "vendor/autoload.php";
    $app = require "bootstrap/app.php";
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    echo App\Models\User::count();
')"
if [ "${USER_COUNT}" = "0" ]; then
    echo "==> [cafe-app] Tabel users kosong, membuat akun admin awal (AdminUserSeeder)..."
    php artisan db:seed --class=AdminUserSeeder --force --ansi
fi

# 10. Optimasi cache konfigurasi, route, dan blade view untuk produksi
echo "==> [cafe-app] Mengoptimalkan cache Laravel..."
php artisan config:cache --ansi
php artisan route:cache --ansi
php artisan view:cache --ansi

# Pastikan izin tulis milik www-data setelah seluruh perintah artisan (root) selesai
chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache
chmod -R ug+rwx /var/www/html/storage /var/www/html/bootstrap/cache

# 11. Sesuaikan port Apache dengan variabel $PORT dari Railway (default 8080)
LISTEN_PORT="${PORT:-8080}"
sed -ri "s/^Listen [0-9]+/Listen ${LISTEN_PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${LISTEN_PORT}>/" /etc/apache2/sites-available/000-default.conf

echo "==> [cafe-app] Menjalankan Apache pada port ${LISTEN_PORT}..."
exec apache2-foreground
