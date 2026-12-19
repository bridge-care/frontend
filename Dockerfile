FROM oven/bun:1-alpine AS dev

WORKDIR /app

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

ENV VITE_DEV_HOST=0.0.0.0
ENV VITE_DEV_PORT=5173

EXPOSE 5173

CMD ["bun", "run", "dev"]
