import { JwtService } from '@nestjs/jwt';
import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import { JwtStrategy } from 'src/user/strategies/jwt.strategy';
import { ORIGENES_PERMITIDOS } from 'src/common/origenes-permitidos';

/** Sala de socket.io de cada usuario: le llegan solo sus avisos (en todas sus pestañas) */
const salaDe = (id_user: number) => `user:${id_user}`;

/**
 * Campanita en vivo: avisa a cada usuario que tiene notificaciones nuevas (o que marcó como leídas en otra pestaña)
 * y el front vuelve a pedir GET /notification/mias. No manda el contenido: así la campanita sigue una sola fuente.
 */
@WebSocketGateway({ namespace: '/notificaciones', cors: { origin: ORIGENES_PERMITIDOS, credentials: true } })
export class NotificationGateway implements OnGatewayInit {
  @WebSocketServer()
  private readonly server: Namespace;

  constructor(
    private readonly jwtService: JwtService,
    private readonly jwtStrategy: JwtStrategy,
  ) {}

  /** Mismo token y validación que JwtAuthGuard en el handshake; si pasa, el socket entra a la sala de su usuario */
  afterInit(namespace: Namespace) {
    namespace.use(async (socket: Socket, next) => {
      try {
        const user = await this.jwtStrategy.validate(this.jwtService.verify(socket.handshake.auth?.token));
        await socket.join(salaDe(user.id));
        next();
      } catch {
        next(new Error('Token invalidado'));
      }
    });
  }

  /** Les llegaron notificaciones nuevas a estos usuarios */
  avisarNuevas(idsUser: number[]) {
    const salas = [...new Set(idsUser)].map(salaDe);
    if (salas.length) this.server.to(salas).emit('notificacion:nueva');
  }

  /** El usuario marcó notificaciones como leídas (sus otras pestañas se actualizan) */
  avisarLeidas(id_user: number) {
    this.server.to(salaDe(id_user)).emit('notificacion:leidas');
  }
}
