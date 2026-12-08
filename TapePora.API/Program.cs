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
