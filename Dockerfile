FROM oven/bun:1-alpine AS dev

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

ENV VITE_DEV_HOST=0.0.0.0
ENV VITE_DEV_PORT=5173

EXPOSE 5173

CMD ["bun", "run", "dev"]

FROM oven/bun:1-alpine AS builder

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

ARG VITE_API_URL
ARG VITE_MIDTRANS_CLIENT_KEY
ARG VITE_MIDTRANS_SNAP_URL
ARG VITE_AMBULANCE_COVERAGE_POLYGON

RUN bun run build

FROM caddy:2.8-alpine AS production

RUN addgroup -S app && adduser -S app -G app

WORKDIR /srv

COPY --from=builder /app/dist /srv

RUN printf '{\n\tauto_https off\n}\n\n:8080 {\n\troot * /srv\n\tencode gzip\n\theader {\n\t\tX-Content-Type-Options "nosniff"\n\t\tX-Frame-Options "DENY"\n\t\tReferrer-Policy "strict-origin-when-cross-origin"\n\t\tPermissions-Policy "camera=(self), microphone=(self), geolocation=(self)"\n\t\tContent-Security-Policy "default-src \x27self\x27; script-src \x27self\x27 https://app.sandbox.midtrans.com https://app.midtrans.com; style-src \x27self\x27 \x27unsafe-inline\x27; img-src \x27self\x27 blob: data: https://*.tile.openstreetmap.org; connect-src \x27self\x27 ws: wss: https://app.sandbox.midtrans.com https://app.midtrans.com; frame-src \x27self\x27 https://app.sandbox.midtrans.com https://app.midtrans.com; frame-ancestors \x27none\x27"\n\t}\n\ttry_files {path} /index.html\n\tfile_server\n}\n' > /etc/caddy/Caddyfile && chown -R app:app /srv /etc/caddy

ENV XDG_DATA_HOME=/tmp/caddy-data
ENV XDG_CONFIG_HOME=/tmp/caddy-config

USER app

EXPOSE 8080

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
