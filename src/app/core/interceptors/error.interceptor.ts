import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

/**
 * Traduce los errores HTTP a mensajes en español y controla el cierre de sesión.
 *
 * Antes, cualquier respuesta 401 (de cualquier pantalla, por ejemplo Mantenimientos)
 * cerraba la sesión y enviaba al login. Ahora solo se cierra la sesión cuando:
 *  - el token ya expiró o no existe, o
 *  - el servidor rechaza la consulta del perfil (/perfil), que es la prueba
 *    definitiva de que el token ya no es válido.
 * En los demás casos se muestra el error en la pantalla sin expulsar al usuario.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginRequest = req.url.endsWith('/auth/login');
      // Con estado 0 no hubo respuesta del servidor: el "mensaje" sería del navegador (en inglés).
      const serverMessage = error.status !== 0 && typeof error.error?.message === 'string'
        ? error.error.message.trim()
        : '';

      if (error.status === 401 && !isLoginRequest) {
        const sessionInvalid = !authService.isAuthenticated() || req.url.endsWith('/perfil');
        if (sessionInvalid) {
          authService.logout();
          void router.navigate(['/login'], { queryParams: { sesion: 'expirada' } });
          return throwError(() => new Error('Tu sesión expiró. Inicia sesión nuevamente.'));
        }
      }

      return throwError(() => new Error(serverMessage || defaultMessage(error.status)));
    }),
  );
};

function defaultMessage(status: number): string {
  switch (status) {
    case 0: return 'No se pudo conectar con el servidor.';
    case 400: return 'La solicitud contiene datos no válidos.';
    case 401: return 'No autorizado. Verifica tus credenciales.';
    case 403: return 'No tienes permisos para realizar esta acción.';
    case 404: return 'El recurso solicitado no existe.';
    case 409: return 'El registro entra en conflicto con otro existente.';
    default: return status >= 500 ? 'Error interno del servidor.' : 'Ocurrió un error inesperado.';
  }
}
