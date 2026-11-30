
FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY index.html ./
COPY src ./src
COPY public ./public
COPY server ./server

EXPOSE 4173

CMD ["node", "server/server.js"]
