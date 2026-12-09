import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { roomMiddleware } from './server/rooms.mjs'

export default defineConfig({
  plugins: [react(), {
    name: 'game-rooms',
    configureServer(server) { server.middlewares.use(roomMiddleware()) },
    configurePreviewServer(server) { server.middlewares.use(roomMiddleware()) },
  }],
})
