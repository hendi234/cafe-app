# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Compile Rust CLI calculation engine (`rust/target/release/rust`)
# ==============================================================================
FROM rust:1-bookworm AS rust-builder

WORKDIR /build/rust

COPY rust/Cargo.toml rust/Cargo.lock ./
COPY rust/src ./src

RUN cargo build --release --locked \
    && strip target/release/rust


# ==============================================================================
# Stage 2: Base PHP 8.3 + Apache + Extensions + Composer Dependencies
# ==============================================================================
FROM php:8.3-apache-bookworm AS php-base

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    APACHE_DOCUMENT_ROOT=/var/www/html/public

RUN apt-get update && apt-get install -y --no-install-recommends \
        curl \
        ca-certificates \
        unzip \
        libicu-dev \
        libzip-dev \
        libpng-dev \
        libjpeg62-turbo-dev \
        libwebp-dev \
        libfreetype6-dev \
        libxml2-dev \
        libonig-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" \
        bcmath \
        exif \
        gd \
        intl \
        opcache \
        pdo_mysql \
        zip \
    && a2dismod mpm_event mpm_worker >/dev/null 2>&1 || true \
    && a2enmod mpm_prefork rewrite headers expires \
    && rm -rf /var/lib/apt/lists/*

# Konfigurasi PHP untuk produksi (mendukung upload foto menu/slider hingga 3 MB+ & Excel export)
RUN { \
        echo "memory_limit = 256M"; \
        echo "upload_max_filesize = 12M"; \
        echo "post_max_size = 32M"; \
        echo "max_execution_time = 60"; \
        echo "expose_php = Off"; \
        echo "opcache.enable = 1"; \
        echo "opcache.memory_consumption = 128"; \
        echo "opcache.interned_strings_buffer = 16"; \
        echo "opcache.max_accelerated_files = 10000"; \
        echo "opcache.validate_timestamps = 0"; \
    } > /usr/local/etc/php/conf.d/99-cafe-pos.ini

# Arahkan Apache DocumentRoot ke /var/www/html/public
RUN echo "ServerName localhost" > /etc/apache2/conf-available/servername.conf \
    && a2enconf servername \
    && sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && printf '<Directory /var/www/html/public>\n    Options FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' \
        > /etc/apache2/conf-available/laravel.conf \
    && a2enconf laravel

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

COPY composer.json composer.lock ./
RUN composer install \
        --no-dev \
        --no-interaction \
        --no-plugins \
        --no-scripts \
        --prefer-dist \
        --optimize-autoloader


# ==============================================================================
# Stage 3: Build Frontend Assets (React 19 + Vite 7 + Tailwind CSS v4)
# ==============================================================================
FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY vite.config.js ./
COPY resources ./resources
COPY public ./public
# Sediakan folder referensi @source Tailwind v4 agar pemindaian class identik dengan lokal
COPY --from=php-base /var/www/html/vendor/laravel/framework/src/Illuminate/Pagination/resources/views ./vendor/laravel/framework/src/Illuminate/Pagination/resources/views
RUN mkdir -p storage/framework/views \
    && rm -f public/hot \
    && npm run build


# ==============================================================================
# Stage 4: Final Production Runtime Image (Railway App Service)
# ==============================================================================
FROM php-base AS app

WORKDIR /var/www/html

# Salin kode aplikasi (file lokal .env, vendor/, node_modules/, rust/target/ diabaikan via .dockerignore)
COPY . .

# Salin hasil build Vite & binary CLI Rust (hanya binary hasil kompilasi, bukan folder target penuh)
COPY --from=frontend-builder /build/public/build ./public/build
COPY --from=rust-builder /build/rust/target/release/rust ./rust/target/release/rust

# Finalisasi autoloader, verifikasi binary CLI Rust, dan siapkan direktori writable Laravel
RUN rm -f public/hot public/storage \
    && chmod +x ./rust/target/release/rust \
    && printf '{"harga_menu":10000,"qty_jual":1,"resep":[{"harga_per_satuan":2000,"qty":1}]}' \
        | ./rust/target/release/rust hitung-transaksi >/dev/null \
    && mkdir -p \
        storage/app/public/branding \
        storage/app/public/banners \
        storage/app/public/menus \
        storage/app/public/bahans \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
        bootstrap/cache \
    && composer dump-autoload --optimize --no-dev \
    && chown -R www-data:www-data storage bootstrap/cache \
    && chmod -R ug+rwx storage bootstrap/cache

COPY start.sh /usr/local/bin/start.sh
RUN sed -i 's/\r$//' /usr/local/bin/start.sh \
    && chmod +x /usr/local/bin/start.sh

EXPOSE 8080

CMD ["/usr/local/bin/start.sh"]
