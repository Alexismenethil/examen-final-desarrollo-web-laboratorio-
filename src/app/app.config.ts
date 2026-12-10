import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors, type HttpInterceptorFn } from '@angular/common/http';
import { routes } from './app.routes';
const roleInterceptor: HttpInterceptorFn = (req, next) => next(req.clone({setHeaders:{'x-role':localStorage.getItem('farmavista-role')==='operador'?'operador':'supervisor'}}));

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([roleInterceptor]))
  ]
};
