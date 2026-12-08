# Configuración del despliegue (sin secretos).
# Los secretos se leen de user-secrets, se piden por consola o se generan al vuelo.

$Config = @{
    ResourceGroup    = "rg-tapepora"
    Location         = "brazilsouth"          # menor latencia desde Argentina
    BaseName         = "tapepora-api"
    DbName           = "TapePoraDb"
    SqlAdmin         = "tapeporaadmin"
    SqlServerPrefix  = "tapepora-sql"
    AppServicePlan   = "plan-tapepora-free"
    CorsOrigin       = ""                      # poner https://<tu-app>.vercel.app despues de crear el front
    VercelRootDir    = "TapePora.UI"
}
