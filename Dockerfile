# Angular 22 requiere Node 26 (o una versión compatible reciente).
FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build -- --configuration=production

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/farmavista/browser /usr/share/nginx/html
EXPOSE 80
