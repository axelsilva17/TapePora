using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.Usuarios.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

/// <summary>Mapeo mínimo de <see cref="Usuario"/>. Pendiente de completar columnas e índices.</summary>
public class ConfiguracionUsuario : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> mapeo)
    {
        mapeo.ToTable("Usuarios");
        mapeo.HasKey(usuario => usuario.Id);
    }
}
