# Koyeb / har qanday Docker xosting uchun
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV PORT=8000
EXPOSE 8000
CMD ["npx", "tsx", "server.ts"]
