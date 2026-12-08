using Microsoft.EntityFrameworkCore;
using TapePora.API.Extensions;
using TapePora.Aplicacion.Interfaces;
using TapePora.Infraestructura;

var builder = WebApplication.CreateBuilder(args);

var origenPermitidoUi = builder.Configuration["Cors:OrigenPermitidoUI"] ?? "http://localhost:3000";

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AgregarServiciosAplicacion();
builder.Services.AgregarAutenticacionJwt(builder.Configuration);
builder.Services.AgregarInfraestructura(builder.Configuration);

builder.Services.AddCors(opciones =>
{
    opciones.AddPolicy("OrigenUI", politica =>
        politica.WithOrigins(origenPermitidoUi)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials());
});

var app = builder.Build();

app.UseMiddleware<TapePora.API.Middleware.ManejadorErroresMiddleware>();

using (var ambito = app.Services.CreateScope())
{
    // Migraciones al iniciar: APAGADO por defecto (en local se usa 'dotnet ef database update').
    // Se activa con Database__AplicarMigracionesAlIniciar=true, necesario en hosting compartido
    // donde la base no es alcanzable desde fuera (ej. MonsterASP: el SQL solo responde desde el servidor).
    if (string.Equals(builder.Configuration["Database:AplicarMigracionesAlIniciar"], "true", StringComparison.OrdinalIgnoreCase))
    {
        var contexto = ambito.ServiceProvider.GetRequiredService<TapePora.Infraestructura.Persistence.AppDbContext>();
        await contexto.Database.MigrateAsync();
    }

    var semilla = ambito.ServiceProvider.GetRequiredService<IServicioSemilla>();
    await semilla.SembrarAsync();
}

app.UseSwagger();
app.UseSwaggerUI();

// deja ver desde el navegador los archivos de la carpeta wwwroot (ej: las fotos de los reportes).
// Una foto guardada en wwwroot/fotos/abc.jpg se ve en http://localhost:5000/fotos/abc.jpg
app.UseStaticFiles();

app.UseCors("OrigenUI");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
