FROM node:20-alpine

WORKDIR /app
COPY package.json .
RUN npm install --omit=dev && npm cache clean --force

COPY server.js .
COPY public ./public

ENV DB_PATH=/data/financas.db
VOLUME /data
EXPOSE 8080

CMD ["node", "server.js"]
