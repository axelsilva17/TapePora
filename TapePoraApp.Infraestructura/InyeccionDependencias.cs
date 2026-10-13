using Microsoft.Extensions.DependencyInjection;

namespace TapePoraApp.Infraestructura;

public static class InyeccionDependencias
{
    public static IServiceCollection AgregarInfraestructura(this IServiceCollection servicios)
    {
        // Pendiente: registrar repositorios (memoria o EF) y proveedores de IA.
        return servicios;
    }
}
