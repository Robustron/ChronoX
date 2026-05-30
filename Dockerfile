FROM node:20-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG BUILD_TARGET=sqlite
RUN if [ "$BUILD_TARGET" = "postgres" ]; then npm run build:postgres; else npm run build:sqlite; fi

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "run", "start"]
