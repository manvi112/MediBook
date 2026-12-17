# Debian rather than Alpine: bcrypt is a native module and ships prebuilt
# binaries for glibc, so this avoids pulling a whole toolchain in to compile it.
FROM node:22-bookworm-slim

WORKDIR /app

# package files first: this layer is only rebuilt when dependencies change, so
# editing source does not reinstall node_modules on every build
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
ENV PORT=4000

# node:22 images ship an unprivileged `node` user; nothing here needs root
USER node

EXPOSE 4000

CMD ["node", "server.js"]
