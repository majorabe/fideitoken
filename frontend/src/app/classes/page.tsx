/**
 * @title Investment Classes
 * @dev View available investment classes
 */

"use client";

export default function ClassesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-poppins font-bold mb-2">Clases de Inversión</h1>
        <p className="text-primary-500 mb-8">
          Consulta de esta cartera. Registrar una clase nueva es una acción de administrador.
        </p>

        <div className="card-clean text-center py-12">
          <p className="text-primary-600 font-semibold mb-2">🚧 En construcción</p>
          <p className="text-primary-500">
            Las clases de inversión disponibles aparecerán aquí próximamente
          </p>
        </div>
      </div>
    </div>
  );
}
