FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
COPY agents ./agents
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node","server.js"]
