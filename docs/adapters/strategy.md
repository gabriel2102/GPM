# Estrategia de adaptadores

Cada supermercado implementa una interfaz común para:

- buscar productos
- normalizar resultados
- verificar salud básica del adaptador

El dominio no conoce HTML, JSON ni detalles específicos del retailer. Solo consume resultados normalizados.
