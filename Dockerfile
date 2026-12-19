FROM node:22-alpine AS dev

WORKDIR /app

COPY package.json ./

RUN npm install

COPY . .

ENV VITE_DEV_HOST=0.0.0.0
ENV VITE_DEV_PORT=5173

EXPOSE 5173

CMD ["npm", "run", "dev"]
