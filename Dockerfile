# syntax=docker/dockerfile:1.7

FROM node:20-bullseye-slim AS builder

WORKDIR /app

# install python toolchain
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip && rm -rf /var/lib/apt/lists/*

# install dependencies
COPY package.json package-lock.json ./
RUN npm ci

COPY requirements.txt ./
RUN python3 -m pip install --no-cache-dir -r requirements.txt

# copy sources
COPY . ./

# generate datasets and build dashboard
RUN python3 scripts/prepare_datasets.py
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

RUN npm install --global serve@14.2.1

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public/data ./dist/data

EXPOSE 4173

CMD ["serve", "-s", "dist", "-l", "4173"]
