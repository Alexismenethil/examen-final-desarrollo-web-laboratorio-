FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src/shared ./src/shared
COPY server/index.ts ./server/index.ts
ENV PORT=3000
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["npm","run","api"]
