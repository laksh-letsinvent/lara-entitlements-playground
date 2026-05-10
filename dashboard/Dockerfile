FROM node:18-alpine AS builder

WORKDIR /app

# Declare build args so Vite can bake them in at build time
ARG VITE_GATEWAY_URL
ARG VITE_ACCOUNTS_URL
ARG VITE_PAYMENTS_URL
ARG VITE_CARDS_URL

ENV VITE_GATEWAY_URL=$VITE_GATEWAY_URL
ENV VITE_ACCOUNTS_URL=$VITE_ACCOUNTS_URL
ENV VITE_PAYMENTS_URL=$VITE_PAYMENTS_URL
ENV VITE_CARDS_URL=$VITE_CARDS_URL

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# Production: serve with nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
