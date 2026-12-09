import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { roomMiddleware } from './server/rooms.mjs'

const attachRooms = (server: {middlewares: {use: (handler: ReturnType<typeof roomMiddleware>)=>unknown}, httpServer: {once: (event: string, handler: ()=>void)=>unknown}|null}) => {
  const api=roomMiddleware(undefined,{background:true})
  server.middlewares.use(api)
  server.httpServer?.once('close',api.stop)
}

export default defineConfig({
  plugins: [react(), {
    name: 'game-rooms',
    configureServer: attachRooms,
    configurePreviewServer: attachRooms,
  }],
})
