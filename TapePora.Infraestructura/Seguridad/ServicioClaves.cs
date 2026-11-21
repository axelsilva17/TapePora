using TapePora.Aplicacion.Interfaces;

namespace TapePora.Infraestructura.Seguridad;

/// <summary>Hash de claves con BCrypt.</summary>
public class ServicioClaves : IServicioClaves
{
    public string Hash(string clave) => BCrypt.Net.BCrypt.HashPassword(clave);

    public bool Verificar(string clave, string hash)
    {
        if (string.IsNullOrWhiteSpace(hash))
            return false;

        return BCrypt.Net.BCrypt.Verify(clave, hash);
    }
}
