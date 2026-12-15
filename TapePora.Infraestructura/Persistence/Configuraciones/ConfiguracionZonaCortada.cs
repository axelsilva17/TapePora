using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TapePora.Dominio.Modulos.ZonasCortadas.Entities;

namespace TapePora.Infraestructura.Persistence.Configuraciones;

public class ConfiguracionZonaCortada : IEntityTypeConfiguration<ZonaCortada>
{
    public void Configure(EntityTypeBuilder<ZonaCortada> mapeo)
    {
        mapeo.ToTable("ZonasCortadas");
        mapeo.HasKey(zona => zona.Id);

        // en C# la clave se llama "Id", pero en el script la columna es "id_zonas_cortadas"
        mapeo.Property(zona => zona.Id).HasColumnName("id_zonas_cortadas");

        mapeo.Property(zona => zona.Descripcion)
            .HasColumnName("Descripcion")
            .IsRequired()
            .HasMaxLength(500);

        mapeo.Property(zona => zona.Direccion)
            .HasColumnName("Direccion")
            .HasMaxLength(300);

        // el script exige coordenadas NOT NULL y con CHECK de rango
        mapeo.Property(zona => zona.Lat)
            .HasColumnName("Lat")
            .IsRequired();

        mapeo.Property(zona => zona.Lng)
            .HasColumnName("Lng")
            .IsRequired();

        // el script guarda el estado como texto con un CHECK de Vigente/Levantado
        mapeo.Property(zona => zona.Estado)
            .HasColumnName("Estado")
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        // geometría de la cuadra: la calle y los puntos ([lat, lng]) en una sola columna JSON.
        // Son NULL en las zonas viejas hasta que el relleno las resuelve
        mapeo.Property(zona => zona.NombreCalle)
            .HasColumnName("NombreCalle")
            .HasMaxLength(300);

        mapeo.Property(zona => zona.Puntos)
            .HasColumnName("Puntos")
            .HasConversion<ConvertidorPuntos>()
            .Metadata.SetValueComparer(ComparadorPuntos);

        mapeo.Property(zona => zona.IdUsuarios)
            .HasColumnName("id_usuarios")
            .IsRequired();

        mapeo.Property(zona => zona.IdUsuariosLevantadoPor)
            .HasColumnName("id_usuarios_levantado_por");

        mapeo.Property(zona => zona.LevantadoEn)
            .HasColumnName("LevantadoEn");

        mapeo.Property(zona => zona.CreatedAt)
            .HasColumnName("CreatedAt")
            .IsRequired();

        // los mismos índices que declara el script para ZonasCortadas
        mapeo.HasIndex(zona => zona.Estado);
        mapeo.HasIndex(zona => zona.CreatedAt).IsDescending();
        mapeo.HasIndex(zona => zona.IdUsuarios);
        mapeo.HasIndex(zona => zona.IdUsuariosLevantadoPor);
    }

    // EF compara los valores para saber si la columna cambió. Con una lista, comparar por
    // referencia siempre diría "cambió": comparo punto por punto.
    private static readonly ValueComparer<List<double[]>?> ComparadorPuntos = new(
        (izquierda, derecha) => MismosPuntos(izquierda, derecha),
        puntos => puntos == null ? 0 : puntos.Aggregate(0, (hash, punto) => HashCode.Combine(hash, punto[0], punto[1])),
        puntos => puntos == null ? null : puntos.Select(punto => new[] { punto[0], punto[1] }).ToList());

    private static bool MismosPuntos(List<double[]>? izquierda, List<double[]>? derecha)
    {
        if (ReferenceEquals(izquierda, derecha))
            return true;

        if (izquierda is null || derecha is null || izquierda.Count != derecha.Count)
            return false;

        for (var i = 0; i < izquierda.Count; i++)
        {
            if (izquierda[i].Length != derecha[i].Length)
                return false;

            if (!izquierda[i].SequenceEqual(derecha[i]))
                return false;
        }

        return true;
    }
}
