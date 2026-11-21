namespace TapePora.Aplicacion.Interfaces;

/// <summary>Abstracción para hashear y verificar claves sin acoplar la aplicación a una librería concreta.</summary>
public interface IServicioClaves
{
    string Hash(string clave);
    bool Verificar(string clave, string hash);
}
