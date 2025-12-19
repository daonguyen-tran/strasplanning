FROM node:20-bullseye

# Install dependencies for Electron and graphical libraries
RUN apt-get update && apt-get install -y \
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libgbm1 \
    libasound2 \
    libpangocairo-1.0-0 \
    libxss1 \
    libgtk-3-0 \
    libxshmfence1 \
    libglu1 \
    xvfb \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --force

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Generate addresses and setup database
RUN npm run generate:addresses
RUN npm run db:reset

# Build the React app (optional, if needed for electron)
RUN npm run build-react

# Expose ports if needed (e.g. for socket server)
EXPOSE 5555

# Command to run the app (using xvfb-run to simulate display)
CMD ["xvfb-run", "--auto-servernum", "--server-args='-screen 0 1024x768x24'", "npm", "run", "electron", "--", "--no-sandbox"]
