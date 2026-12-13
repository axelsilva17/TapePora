namespace TapePora.Aplicacion.Interfaces;

public interface IServicioClaves
{
    string Hash(string clave);
    bool Verificar(string clave, string hash);
}
