# FC26 Wall of Shame - Dockerfile
FROM node:22-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built app and server
COPY dist/ ./dist/
COPY server.mjs ./

# Create data directory
RUN mkdir -p /app/data

# Expose port
EXPOSE 3000

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "server.mjs"]