# Use Node.js 18 on Debian Linux
FROM node:18-bullseye

# Install dependencies for Oracle Instant Client
RUN apt-get update && \
    apt-get install -y libaio1 unzip wget curl && \
    rm -rf /var/lib/apt/lists/*

# Download and install Oracle Instant Client
RUN wget https://download.oracle.com/otn_software/linux/instantclient/219000/instantclient-basic-linux.x64-21.9.0.0.0dbru.zip && \
    unzip instantclient-basic-linux.x64-21.9.0.0.0dbru.zip -d /opt && \
    rm instantclient-basic-linux.x64-21.9.0.0.0dbru.zip && \
    ln -s /opt/instantclient_21_9 /opt/instantclient

ENV LD_LIBRARY_PATH=/opt/instantclient:$LD_LIBRARY_PATH

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build
RUN npm ci --only=production

EXPOSE 3000
CMD ["npm", "start"]
