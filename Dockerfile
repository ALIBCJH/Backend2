# updated th node version from version 19 to 22
FROM node:22-alpine

WORKDIR /usr/src/app

# Copy package.json and install all deps (including dev for build step)
COPY package*.json ./
RUN npm install

# Copy the rest of the code
COPY . .

# Build with TypeScript
RUN npm run build

# Remove devDependencies to shrink image
RUN npm prune --omit=dev

# Expose port
EXPOSE 3000

# Start the app
CMD ["npm", "start"]
