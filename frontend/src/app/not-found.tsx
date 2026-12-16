/**
 * @title Custom 404 Page
 * @dev Not Found error page
 */

"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center">
          {/* Error Code */}
          <div className="mb-6">
            <span className="text-8xl font-poppins font-bold bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">
              404
            </span>
          </div>

          {/* Error Message */}
          <h1 className="text-4xl font-poppins font-bold mb-4 text-foreground">
            Página No Encontrada
          </h1>
          <p className="text-primary-500 text-lg mb-8">
            Lo sentimos, la página que buscas no existe o ha sido movida.
          </p>

          {/* Information Box */}
          <div className="card-clean bg-primary-50 mb-8">
            <p className="text-primary-700 mb-4">
              Esto podría ocurrir si:
            </p>
            <ul className="space-y-2 text-left text-sm text-primary-600 max-w-md mx-auto">
              <li>• La URL está escrita incorrectamente</li>
              <li>• No tienes permisos para acceder a esta sección</li>
              <li>• La página fue trasladada o eliminada</li>
              <li>• Tu sesión ha expirado</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/"
              className="px-6 py-3 rounded-custom bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors"
            >
              Volver al Inicio
            </Link>
            <button
              onClick={() => window.history.back()}
              className="px-6 py-3 rounded-custom bg-secondary text-primary-700 font-semibold hover:bg-primary-100 transition-colors"
            >
              Ir Atrás
            </button>
          </div>

          {/* Help Text */}
          <p className="text-primary-400 text-sm mt-8">
            Si crees que esto es un error, por favor contacta al soporte
          </p>
        </div>
      </div>
    </div>
  );
}
