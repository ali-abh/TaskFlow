FROM node:20-alpine

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json package-lock.json* ./
RUN npm install

COPY . .

EXPOSE 3000

# Bind to 0.0.0.0 so the app is reachable from outside the container
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "3000"]
