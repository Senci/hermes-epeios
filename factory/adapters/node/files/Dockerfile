FROM oven/bun:{{bun}} AS build
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
# For an app below a path: docker build --build-arg BASE_PATH=/some/path
ARG BASE_PATH
@@docker.build@@
RUN bun run prepare && bun run build && rm -rf node_modules \
	&& bun install --frozen-lockfile --production --ignore-scripts

FROM node:{{node}}-alpine
ARG BASE_PATH
ENV NODE_ENV=production PORT=3000 BASE_PATH=$BASE_PATH
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
USER node
EXPOSE 3000
HEALTHCHECK CMD ["node", "-e", "fetch('http://localhost:' + process.env.PORT + process.env.BASE_PATH + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "build"]
